// 사주 결과 → 타로 펼침. 순수 함수이고, 같은 결과는 언제나 같은 카드와 문장을 낸다.
// 카드는 엔진이 이미 계산한 사실(일간 오행, 오행 개수, 대운·세운·월운의 십성, 띠)에서 고르고,
// 문장은 그 사실을 풀어 쓴 원본이다. 단정하지 않고 가능성으로 쓴다.

import type { FortuneResult } from "@/components/fortune/types";
import { BRANCH_INFO, controls, ELEMENTS, generates, STEM_INFO, type Element, type Stem, type TenGod } from "@/lib/saju/knowledge/core";

import { CARDS_BY_ELEMENT, guardianOf, tarotCard } from "./tarot";
import { TAROT_IDS, type SpreadSlot, type TarotId } from "./types";

/** 십성마다 어울리는 카드 3장(근거는 docs의 카드 연결 규칙). 22장이 모두 한 번 이상 들어 있다. */
export const TEN_GOD_CARDS: Record<TenGod, readonly [TarotId, TarotId, TarotId]> = {
  비견: ["chariot", "strength", "lovers"],
  겁재: ["justice", "devil", "hanged"],
  식신: ["empress", "temperance", "sun"],
  상관: ["magician", "fool", "star"],
  편재: ["wheel", "sun", "world"],
  정재: ["emperor", "world", "empress"],
  편관: ["tower", "death", "chariot"],
  정관: ["hierophant", "justice", "judgement"],
  편인: ["high-priestess", "moon", "hanged"],
  정인: ["hermit", "star", "temperance"],
};

/** 카드를 몇 장 모아야 어느 층이 열리는지. 일반 풀이는 0장이어도 항상 열려 있다. */
export const DESTINY_UNLOCK = { trio: 3, journey: 8, altar: TAROT_IDS.length } as const;
export type DestinyLayerId = keyof typeof DESTINY_UNLOCK;

export function isLayerOpen(layer: DestinyLayerId, collected: number): boolean {
  return collected >= DESTINY_UNLOCK[layer];
}

export type DestinyLayers = {
  /** 일간 오행에 어울리는 수호 카드. */
  guardian: TarotId;
  /** 지난 흐름, 지금, 다가오는 흐름 3장. */
  trio: SpreadSlot[];
  /** 입춘달부터 열두 달 12장. */
  journey: SpreadSlot[];
  /** 운명의 제단 10장. */
  altar: SpreadSlot[];
};

// ---------------------------------------------------------------------------
// 작은 도구
// ---------------------------------------------------------------------------

/** FNV-1a. 문자열에서 같은 값을 항상 만든다. */
function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

function hasBatchim(word: string): boolean {
  const c = word.charCodeAt(word.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
}

/** 후보 중에서 seed로 시작 위치를 돌려 아직 안 쓴 첫 카드를 고른다. 모두 썼으면 시작 위치의 카드를 쓴다. */
function pick(pool: readonly TarotId[], seed: number, used: ReadonlySet<TarotId>): TarotId {
  const start = seed % pool.length;
  for (let i = 0; i < pool.length; i++) {
    const card = pool[(start + i) % pool.length];
    if (!used.has(card)) return card;
  }
  return pool[start];
}

/** "비견이에요" / "겁재예요". */
function yeyo(word: string): string {
  return `${word}${hasBatchim(word) ? "이에요" : "예요"}`;
}

function slot(card: TarotId, position: string, fact: string): SpreadSlot {
  return { card, position, text: `${fact} ${tarotCard(card).line}` };
}

function monthNumber(startsAt: string, fallback: number): number {
  const m = Number(startsAt.slice(5, 7));
  return Number.isInteger(m) && m >= 1 && m <= 12 ? m : fallback;
}

/** 가장 자주 나온 십성. 같으면 먼저 나온 쪽이다. */
function modeOf(values: TenGod[]): TenGod {
  const counts = new Map<TenGod, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best = values[0];
  for (const v of values) if ((counts.get(v) ?? 0) > (counts.get(best) ?? 0)) best = v;
  return best;
}

type Facts = {
  seed: number;
  dayStem: Stem;
  dayElement: Element;
  counts: Record<Element, number>;
  strongest: Element;
  weakest: Element;
};

function factsOf(result: FortuneResult): Facts {
  const day = result.natal.pillars.find((p) => p.position === "일") ?? result.natal.pillars[0];
  const dayStem = day.stem.char;
  const counts = result.natal.elementCounts;
  let strongest: Element = ELEMENTS[0];
  let weakest: Element = ELEMENTS[0];
  for (const e of ELEMENTS) {
    if (counts[e] > counts[strongest]) strongest = e;
    if (counts[e] < counts[weakest]) weakest = e;
  }
  const seed = seedOf(
    [result.natal.pillars.map((p) => `${p.stem.char}${p.branch.char}`).join(""), result.annual.year, result.annual.ganZhi, ELEMENTS.map((e) => counts[e]).join("")].join("|"),
  );
  return { seed, dayStem, dayElement: STEM_INFO[dayStem].element, counts, strongest, weakest };
}

// ---------------------------------------------------------------------------
// 층 만들기
// ---------------------------------------------------------------------------

function buildTrio(result: FortuneResult, f: Facts): SpreadSlot[] {
  const used = new Set<TarotId>();
  const { luck, annual, months } = result;

  const current = luck.currentIndex === null ? null : luck.pillars[luck.currentIndex];
  const prev = luck.currentIndex === null ? null : (luck.pillars[luck.currentIndex - 1] ?? null);

  // 지난 흐름: 바로 앞 대운. 없으면 태어난 달 기둥의 천간.
  let pastGod: TenGod;
  let pastFact: string;
  if (prev) {
    pastGod = prev.stemTenGod;
    pastFact = `${prev.startAge}세부터 이어진 ${prev.ganZhi} 대운은 ${pastGod}의 결이었어요.`;
  } else {
    const month = result.natal.pillars.find((p) => p.position === "월");
    pastGod = (month && month.stem.tenGod !== "일간" ? month.stem.tenGod : annual.stemTenGod) as TenGod;
    pastFact = `태어난 달의 천간이 ${pastGod}의 결이라, 어린 시절의 바탕이 되었을 수 있어요.`;
  }
  const past = pick(TEN_GOD_CARDS[pastGod], f.seed, used);
  used.add(past);

  // 지금: 올해 세운 천간.
  const now = pick(TEN_GOD_CARDS[annual.stemTenGod], f.seed >>> 3, used);
  used.add(now);
  const nowFact = current
    ? `${annual.year}년 세운 천간은 ${annual.stemTenGod}${hasBatchim(annual.stemTenGod) ? "이고" : "고"}, ${current.ganZhi} 대운 안에 있어요.`
    : `${annual.year}년 세운 천간은 ${yeyo(annual.stemTenGod)}.`;

  // 다가오는 흐름: 하반기 월운에서 가장 자주 닿는 십성.
  const late = months.slice(6).map((m) => m.tenGod);
  const lateGod = modeOf(late.length ? late : [annual.branchTenGod]);
  const next = pick(TEN_GOD_CARDS[lateGod], f.seed >>> 6, used);

  return [
    slot(past, "지난 흐름", pastFact),
    slot(now, "지금", nowFact),
    slot(next, "다가오는 흐름", `하반기 달들에는 ${lateGod}의 결이 자주 닿아요.`),
  ];
}

function buildJourney(result: FortuneResult, f: Facts): SpreadSlot[] {
  const used = new Set<TarotId>();
  const out: SpreadSlot[] = [];
  result.months.forEach((m, i) => {
    const card = pick(TEN_GOD_CARDS[m.tenGod], f.seed + i * 7 + seedOf(m.ganZhi), used);
    used.add(card);
    const n = monthNumber(m.startsAt, ((i + 1) % 12) + 1);
    out.push({
      card,
      position: `${n}월`,
      text: `${m.ganZhi}월에는 ${m.tenGod}의 결이 닿아요. ${tarotCard(card).line} ${m.text}`,
    });
  });
  return out;
}

function buildAltar(result: FortuneResult, f: Facts): SpreadSlot[] {
  const used = new Set<TarotId>();
  const { luck, annual, months, zodiac } = result;
  const take = (pool: readonly TarotId[], salt: number): TarotId => {
    const c = pick(pool, f.seed >>> (salt % 11), used);
    used.add(c);
    return c;
  };

  // 1. 바탕: 일간 수호 카드는 반드시 이 자리에 놓는다.
  const guardian = guardianOf(f.dayStem);
  used.add(guardian);
  const hangul = STEM_INFO[f.dayStem].hangul;

  const current = luck.currentIndex === null ? null : luck.pillars[luck.currentIndex];
  const prev = luck.currentIndex === null ? null : (luck.pillars[luck.currentIndex - 1] ?? null);

  const strongCard = take(CARDS_BY_ELEMENT[f.strongest], 1);
  const weakCard = take(CARDS_BY_ELEMENT[f.weakest], 2);

  const prevGod = prev ? prev.stemTenGod : annual.branchTenGod;
  const prevCard = take(TEN_GOD_CARDS[prevGod], 3);
  const curGod = current ? current.stemTenGod : (luck.pillars[0]?.stemTenGod ?? annual.stemTenGod);
  const curCard = take(TEN_GOD_CARDS[curGod], 4);

  const skyCard = take(TEN_GOD_CARDS[annual.stemTenGod], 5);
  const earthCard = take(TEN_GOD_CARDS[annual.branchTenGod], 6);

  const zodiacElement = BRANCH_INFO[zodiac.branch].element;
  const zodiacCard = take(CARDS_BY_ELEMENT[zodiacElement], 7);

  const modeGod = modeOf(months.map((m) => m.tenGod));
  const modeCard = take(TEN_GOD_CARDS[modeGod], 8);

  const lastMonth = months[months.length - 1];
  const lastGod = lastMonth ? lastMonth.tenGod : annual.branchTenGod;
  const lastN = lastMonth ? monthNumber(lastMonth.startsAt, 1) : 1;
  const lastCard = take(TEN_GOD_CARDS[lastGod], 9);

  const weakCount = f.counts[f.weakest];
  const weakFact =
    weakCount === 0
      ? `원국에 ${f.weakest}의 기운이 보이지 않아요. 이 카드를 곁에 두면 그 결을 채우는 데 도움이 될 수 있어요.`
      : `원국에서 ${f.weakest}의 기운이 ${weakCount}개로 가장 적어요. 이 카드를 곁에 두면 그 결을 채우는 데 도움이 될 수 있어요.`;

  const zodiacFact = zodiac.samjae
    ? `${zodiac.animal}띠의 ${zodiacElement} 기운이 곁에 있어요. 올해는 ${zodiac.samjae} 해라서 한 박자 천천히 걸어 보면 좋을 수 있어요.`
    : `${zodiac.animal}띠의 ${zodiacElement} 기운이 곁에서 함께해요.`;

  return [
    slot(guardian, "나의 바탕", `내 일간은 ${hangul}(${f.dayStem})이고 ${f.dayElement}의 기운이에요.`),
    slot(strongCard, "가장 많은 기운", `원국에서 ${f.strongest}의 기운이 ${f.counts[f.strongest]}개로 가장 많아요.`),
    slot(weakCard, "북돋울 기운", weakFact),
    slot(prevCard, "지나온 10년", prev ? `${prev.startAge}세부터의 ${prev.ganZhi} 대운은 ${prevGod}의 결이었어요.` : `아직 대운 이전의 바탕에는 ${prevGod}의 결이 닿아 있어요.`),
    slot(curCard, "지금의 10년", current ? `지금은 ${current.ganZhi} 대운이고 ${curGod}의 결이 닿아요.` : `곧 열릴 ${curGod}의 대운 결이 가까워요.`),
    slot(skyCard, "올해의 하늘", `${annual.year}년 세운 천간은 ${yeyo(annual.stemTenGod)}.`),
    slot(earthCard, "올해의 땅", `${annual.year}년 세운 지지는 ${yeyo(annual.branchTenGod)}.`),
    slot(zodiacCard, "띠의 기운", zodiacFact),
    slot(modeCard, "자주 닿는 결", `열두 달 중 ${modeGod}의 결이 가장 자주 닿아요.`),
    slot(lastCard, "한 해의 마무리", `${lastN}월에는 ${lastGod}의 결이 닿아요. 한 해를 닫는 자리예요.`),
  ];
}

/** 모든 층을 한 번에 만든다. UI는 이쪽을 쓴다. */
export function buildDestinyLayers(result: FortuneResult): DestinyLayers {
  const f = factsOf(result);
  return {
    guardian: guardianOf(f.dayStem),
    trio: buildTrio(result, f),
    journey: buildJourney(result, f),
    altar: buildAltar(result, f),
  };
}

/** 계약 함수. trio(3) → journey(12) → altar(10) 순서로 펼친 25칸을 돌려준다. */
export function buildDestinySpread(result: FortuneResult): SpreadSlot[] {
  const l = buildDestinyLayers(result);
  return [...l.trio, ...l.journey, ...l.altar];
}

/** 펼침 배열에서 층을 다시 잘라 낸다(25칸 기준). 12달이 아닌 결과에는 쓰지 말고 buildDestinyLayers를 쓴다. */
export function splitSpread(spread: SpreadSlot[]): Pick<DestinyLayers, "trio" | "journey" | "altar"> {
  return { trio: spread.slice(0, 3), journey: spread.slice(3, 15), altar: spread.slice(15, 25) };
}

/** 받침 유무에 따라 조사를 붙인다. */
function josa(word: string, withBatchim: string, without: string): string {
  return `${word}${hasBatchim(word) ? withBatchim : without}`;
}

/** 카드의 오행이 내 일간 오행과 어떤 관계인지 한 문장으로 알려 준다(도감·수호 카드 상세용). */
export function elementBondLine(card: TarotId, dayElement: Element): string {
  const e = tarotCard(card).element;
  if (e === dayElement) return `내 일간과 같은 ${e}의 카드예요. 바탕의 힘을 북돋우는 카드로 곁에 둘 수 있어요.`;
  if (generates(e, dayElement)) return `${e}의 카드예요. ${josa(e, "이", "가")} ${josa(dayElement, "을", "를")} 살려 주는 관계라 힘을 보태 줄 수 있어요.`;
  if (generates(dayElement, e)) return `${e}의 카드예요. 내 ${dayElement}의 기운이 ${josa(e, "으로", "로")} 흘러가는 관계라 표현을 도울 수 있어요.`;
  if (controls(dayElement, e)) return `${e}의 카드예요. 내 ${dayElement}의 기운이 ${josa(e, "을", "를")} 다듬는 관계라 균형을 잡는 데 쓸 수 있어요.`;
  return `${e}의 카드예요. ${josa(e, "이", "가")} ${josa(dayElement, "을", "를")} 눌러 주는 관계라 속도를 조절하는 데 쓸 수 있어요.`;
}
