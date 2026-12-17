// 원국: 네 기둥(시간 모름이면 세 기둥), 오행·음양, 십성, 지장간, 십이운성, 합충형파해, 신살.

import { jeolMonthAt, type Jeol } from "./calendar/solar-terms";
import {
  BRANCH_INFO,
  BRANCHES,
  ELEMENTS,
  lifeStageOf,
  SIXTY_GANZHI,
  STEM_INFO,
  STEMS,
  tenGodOf,
  tenGodOfBranch,
  type Branch,
  type GanZhi,
  type Stem,
} from "./knowledge/core";
import {
  branchRelations,
  DIRECTIONAL_COMBINATIONS,
  SIX_COMBINATIONS,
  STEM_COMBINATIONS,
  stemRelations,
  THREE_HARMONIES,
} from "./knowledge/relations";
import { BY_DAY_STEM, BY_GANZHI, gongmangOf, PAIR_SHINSAL, triadShinsalBranch } from "./knowledge/shinsal";
import type { BirthCorrection, JeolInfo, NatalChart, NatalRelation, PillarDetail, PillarKey, ShinsalHit } from "./types";

export type Pillar = { stem: Stem; branch: Branch; ganZhi: GanZhi };

export function pillarOf(index: number): Pillar {
  const i = ((index % 60) + 60) % 60;
  const ganZhi = SIXTY_GANZHI[i];
  return { stem: STEMS[i % 10], branch: BRANCHES[i % 12], ganZhi };
}

export function pillarIndex(p: { stem: Stem; branch: Branch }): number {
  return SIXTY_GANZHI.indexOf(`${p.stem}${p.branch}`);
}

/** 그레고리력 날짜의 율리우스적일(정오 기준 정수). */
export function julianDayNumber(year: number, month: number, day: number): number {
  return Math.round(Date.UTC(year, month - 1, day) / 86_400_000) + 2440588;
}

/** 일진: 율리우스적일 산술. 1920-01-01(JD 2422325)이 戊午라는 KASI 일진과 맞는다. */
export function dayPillarOf(year: number, month: number, day: number): Pillar {
  return pillarOf(julianDayNumber(year, month, day) + 49);
}

/** 연주: 입춘 기준 사주 연도. */
export function yearPillarOf(sajuYear: number): Pillar {
  return pillarOf(sajuYear - 4);
}

/** 월주: 절이 연 달의 지지와 연간으로 정한다(갑기년 丙寅월 시작). */
export function monthPillarOf(yearStem: Stem, monthBranch: Branch): Pillar {
  const offset = (BRANCHES.indexOf(monthBranch) - 2 + 12) % 12; // 寅 = 0
  const stemIndex = ((STEMS.indexOf(yearStem) % 5) * 2 + 2 + offset) % 10;
  return { stem: STEMS[stemIndex], branch: monthBranch, ganZhi: `${STEMS[stemIndex]}${monthBranch}` };
}

/** 시주: 보정 후 시각. 23시대(야자시)는 다음 날 일간으로 자시 천간을 정한다. */
export function hourPillarOf(dayStem: Stem, hour: number, minute: number): Pillar {
  const branchIndex = Math.floor(((hour * 60 + minute + 60) % 1440) / 120);
  const baseStem = hour === 23 ? (STEMS.indexOf(dayStem) + 1) % 10 : STEMS.indexOf(dayStem);
  const stemIndex = ((baseStem % 5) * 2 + branchIndex) % 10;
  return { stem: STEMS[stemIndex], branch: BRANCHES[branchIndex], ganZhi: `${STEMS[stemIndex]}${BRANCHES[branchIndex]}` };
}

export function jeolInfo(j: Jeol): JeolInfo {
  return { name: j.name, kst: j.kst, estimated: j.estimated };
}

export type FourPillars = { year: Pillar; month: Pillar; day: Pillar; hour: Pillar | null; monthJeol: { start: Jeol; end: Jeol } };

export function fourPillars(birth: BirthCorrection): FourPillars {
  const monthJeol = jeolMonthAt(birth.instantUtcMinutes);
  const year = yearPillarOf(monthJeol.start.sajuYear);
  const month = monthPillarOf(year.stem, monthJeol.start.monthBranch);
  // 야자시: 23–24시 출생도 일주는 당일이다. 시간 모름이면 양력 출생일 그대로.
  const date = birth.correctedTime ?? { ...birth.solarDate, hour: 12, minute: 0 };
  const day = dayPillarOf(date.year, date.month, date.day);
  const hour = birth.correctedTime ? hourPillarOf(day.stem, birth.correctedTime.hour, birth.correctedTime.minute) : null;
  return { year, month, day, hour, monthJeol };
}

function detail(position: PillarKey, p: Pillar, dayStem: Stem): PillarDetail {
  const stem = STEM_INFO[p.stem];
  const branch = BRANCH_INFO[p.branch];
  return {
    position,
    ganZhi: p.ganZhi,
    stem: p.stem,
    branch: p.branch,
    stemElement: stem.element,
    branchElement: branch.element,
    stemYinYang: stem.yinYang,
    branchYinYang: branch.yinYang,
    stemTenGod: position === "일" ? "일간" : tenGodOf(dayStem, p.stem),
    branchTenGod: tenGodOfBranch(dayStem, p.branch),
    hiddenStems: branch.hiddenStems.map((h) => ({ ...h, tenGod: tenGodOf(dayStem, h.stem) })),
    lifeStage: lifeStageOf(dayStem, p.branch),
  };
}


function pairs<T>(items: T[]): [T, T][] {
  const out: [T, T][] = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) out.push([items[i], items[j]]);
  return out;
}

function natalRelations(entries: { position: PillarKey; pillar: Pillar }[], monthBranch: Branch): NatalRelation[] {
  const monthElement = BRANCH_INFO[monthBranch].element;
  const found: NatalRelation[] = [];
  for (const [a, b] of pairs(entries)) {
    for (const kind of stemRelations(a.pillar.stem, b.pillar.stem)) {
      const combo = STEM_COMBINATIONS.find((c) => c.pair.includes(a.pillar.stem) && c.pair.includes(b.pillar.stem));
      const transformed = kind === "천간합" && combo ? combo.element === monthElement : null;
      found.push({
        kind,
        positions: [a.position, b.position],
        chars: [a.pillar.stem, b.pillar.stem],
        transformed,
        element: kind === "천간합" && combo ? combo.element : null,
        evidence: `${a.position}간 ${a.pillar.stem}와 ${b.position}간 ${b.pillar.stem}의 ${kind}${
          transformed === null ? "" : transformed ? `(월령을 얻어 ${combo!.element}로 화함)` : "(화하지 않고 묶임)"
        }`,
      });
    }
    for (const kind of branchRelations(a.pillar.branch, b.pillar.branch)) {
      const combo = SIX_COMBINATIONS.find((c) => c.pair.includes(a.pillar.branch) && c.pair.includes(b.pillar.branch));
      const transformed = kind === "육합" && combo ? combo.element === monthElement : null;
      found.push({
        kind,
        positions: [a.position, b.position],
        chars: [a.pillar.branch, b.pillar.branch],
        transformed,
        element: kind === "육합" && combo ? combo.element : null,
        evidence: `${a.position}지 ${a.pillar.branch}와 ${b.position}지 ${b.pillar.branch}의 ${
          kind === "삼합" ? "삼합(반합)" : kind
        }${transformed === null ? "" : transformed ? `(월령을 얻어 ${combo!.element}로 화함)` : "(화하지 않고 묶임)"}`,
      });
    }
  }
  // 세 글자가 모두 있는 삼합·방합.
  for (const group of [
    ...THREE_HARMONIES.map((t) => ({ kind: "삼합" as const, branches: t.branches, element: t.element })),
    ...DIRECTIONAL_COMBINATIONS.map((d) => ({ kind: "방합" as const, branches: d.branches, element: d.element })),
  ]) {
    const members = group.branches.map((br) => entries.find((e) => e.pillar.branch === br));
    if (members.every(Boolean)) {
      const present = members as { position: PillarKey; pillar: Pillar }[];
      found.push({
        kind: group.kind,
        positions: present.map((m) => m.position),
        chars: [...group.branches],
        transformed: null,
        element: group.element,
        evidence: `${present.map((m) => `${m.position}지 ${m.pillar.branch}`).join("·")}의 ${group.kind}(${group.element})`,
      });
    }
  }
  return found;
}

function natalShinsal(entries: { position: PillarKey; pillar: Pillar }[]): ShinsalHit[] {
  const hits: ShinsalHit[] = [];
  const byPos = (p: PillarKey) => entries.find((e) => e.position === p)!;
  const day = byPos("일").pillar;

  for (const kind of ["천을귀인", "문창귀인", "홍염", "양인"] as const) {
    const targets = BY_DAY_STEM[kind][day.stem] ?? [];
    const positions = entries.filter((e) => targets.includes(e.pillar.branch)).map((e) => e.position);
    if (positions.length > 0) {
      hits.push({
        shinsal: kind,
        positions,
        basis: "일간",
        evidence: `일간 ${day.stem} 기준 ${positions.map((p) => `${p}지 ${byPos(p).pillar.branch}`).join("·")}`,
      });
    }
  }

  for (const kind of ["도화", "역마", "화개"] as const) {
    for (const basis of ["일지", "연지"] as const) {
      const basisPos: PillarKey = basis === "일지" ? "일" : "연";
      const basisBranch = byPos(basisPos).pillar.branch;
      const target = triadShinsalBranch(kind, basisBranch);
      const positions = entries.filter((e) => e.position !== basisPos && e.pillar.branch === target).map((e) => e.position);
      if (positions.length > 0) {
        hits.push({
          shinsal: kind,
          positions,
          basis,
          evidence: `${basis} ${basisBranch} 기준 ${positions.map((p) => `${p}지 ${target}`).join("·")}`,
        });
      }
    }
  }

  const baekho = entries.filter((e) => BY_GANZHI.백호.includes(e.pillar.ganZhi)).map((e) => e.position);
  if (baekho.length > 0) {
    hits.push({ shinsal: "백호", positions: baekho, basis: "간지", evidence: baekho.map((p) => `${p}주 ${byPos(p).pillar.ganZhi}`).join("·") });
  }
  // 괴강은 일주로 본다.
  if (BY_GANZHI.괴강.includes(day.ganZhi)) {
    hits.push({ shinsal: "괴강", positions: ["일"], basis: "간지", evidence: `일주 ${day.ganZhi}` });
  }

  for (const basis of ["일주", "연주"] as const) {
    const basisPos: PillarKey = basis === "일주" ? "일" : "연";
    const basisPillar = byPos(basisPos).pillar;
    const empty = gongmangOf(basisPillar.ganZhi);
    const positions = entries.filter((e) => e.position !== basisPos && empty.includes(e.pillar.branch)).map((e) => e.position);
    if (positions.length > 0) {
      hits.push({
        shinsal: "공망",
        positions,
        basis,
        evidence: `${basis} ${basisPillar.ganZhi} 기준 공망 ${empty.join("")} → ${positions.map((p) => `${p}지 ${byPos(p).pillar.branch}`).join("·")}`,
      });
    }
  }

  for (const kind of ["원진", "귀문"] as const) {
    for (const [a, b] of pairs(entries)) {
      if (PAIR_SHINSAL[kind].some(([x, y]) => (x === a.pillar.branch && y === b.pillar.branch) || (x === b.pillar.branch && y === a.pillar.branch))) {
        hits.push({
          shinsal: kind,
          positions: [a.position, b.position],
          basis: "지지쌍",
          evidence: `${a.position}지 ${a.pillar.branch}와 ${b.position}지 ${b.pillar.branch}`,
        });
      }
    }
  }
  return hits;
}

export function natalChart(p: FourPillars): NatalChart {
  const entries: { position: PillarKey; pillar: Pillar }[] = [
    { position: "연", pillar: p.year },
    { position: "월", pillar: p.month },
    { position: "일", pillar: p.day },
    ...(p.hour ? [{ position: "시" as const, pillar: p.hour }] : []),
  ];
  const elements = Object.fromEntries(ELEMENTS.map((e) => [e, 0])) as NatalChart["elements"];
  const yinYang: NatalChart["yinYang"] = { 양: 0, 음: 0 };
  for (const { pillar } of entries) {
    elements[STEM_INFO[pillar.stem].element] += 1;
    elements[BRANCH_INFO[pillar.branch].element] += 1;
    yinYang[STEM_INFO[pillar.stem].yinYang] += 1;
    yinYang[BRANCH_INFO[pillar.branch].yinYang] += 1;
  }
  return {
    pillars: {
      year: detail("연", p.year, p.day.stem),
      month: detail("월", p.month, p.day.stem),
      day: detail("일", p.day, p.day.stem),
      hour: p.hour ? detail("시", p.hour, p.day.stem) : null,
    },
    elements,
    yinYang,
    relations: natalRelations(entries, p.month.branch),
    shinsal: natalShinsal(entries),
    monthJeol: { start: jeolInfo(p.monthJeol.start), end: jeolInfo(p.monthJeol.end) },
  };
}
