// Prepared reading: used when the AI reading cannot be made (no key, rate limit, invalid output).
//
// It is not generated. Each character has hand-written framing lines (greeting, a lead-in per
// section, closing) in the style card's voice, and the engine's own reviewed sentences are read
// out word for word between them. So it carries exactly the same fortune content as the free result
// and adds no claim of its own: the framing lines below are greetings and transitions only, with no
// numbers, no fortune claims and no forbidden expressions (a test runs the output through the same
// checks as an AI reading).
//
// Nothing here may state anything about a real person or imitate one; the speakers are the village
// guide characters (lib/premium/characters.ts).

import type { ReadingFacts, SectionId } from "./facts";
import type { ReadingSection } from "./validate";

type Frame = {
  intro: string[];
  /** Short lead-in before each section's engine sentences. */
  lead: Partial<Record<Exclude<SectionId, "intro" | "outro" | "natal">, string>> & { natal: string };
  outro: string[];
};

const FRAMES: Record<string, Frame> = {
  somi: {
    intro: ["메에~ 안녕하세요! 솜이가 올해 이야기를 읽어 드릴게요.", "천천히, 포근한 마음으로 들어 줘요."],
    lead: {
      natal: "먼저 사주의 네 기둥을 살펴봐요.",
      annual: "자, 올해 전체 흐름부터 들려줄게요.",
      love: "이번에는 연애 이야기예요, 메에~",
      career: "다음은 커리어 이야기예요.",
      wealth: "이어서 재물 이야기를 해 볼게요.",
      relations: "사람 사이 이야기도 빠질 수 없죠.",
      growth: "나를 키우는 이야기도 있어요.",
      months: "이제 열두 달을 하나씩 짚어 볼게요.",
      zodiac: "마지막으로 띠 이야기예요.",
    },
    outro: ["여기까지 들어 줘서 고마워요, 메에~", "가볍게 즐기는 운세라는 것, 잊지 말아요."],
  },
  woni: {
    intro: ["어서 와요, 원이예요. 올해의 기록을 천천히 펼쳐 드릴게요.", "따뜻한 마음으로 들어 주세요."],
    lead: {
      natal: "첫 장에는 사주의 네 기둥이 적혀 있어요.",
      annual: "다음 장은 올해 전체의 흐름이에요.",
      love: "이 장은 연애에 관한 기록이에요.",
      career: "이 장에는 커리어 이야기가 있어요.",
      wealth: "재물에 관한 장을 펼쳐 볼게요.",
      relations: "사람 사이에 관한 장이에요.",
      growth: "나를 키우는 이야기가 적힌 장이에요.",
      months: "이어서 열두 달의 기록을 읽어 드릴게요.",
      zodiac: "마지막 장은 띠 이야기예요.",
    },
    outro: ["여기까지가 올해의 기록이에요. 들어 주셔서 고마워요.", "재미로 가볍게 봐 주세요."],
  },
  liv: {
    intro: ["안녕하세요, 리브예요. 올해 풀이를 차분하게 읽어 드릴게요.", "중요한 것부터 짚어 볼까요?"],
    lead: {
      natal: "먼저 사주의 네 기둥부터 정리해 드릴게요.",
      annual: "다음은 올해 전체 흐름이에요.",
      love: "연애 항목을 읽어 드릴게요.",
      career: "커리어 항목이에요.",
      wealth: "재물 항목을 짚어 볼게요.",
      relations: "관계 항목이에요.",
      growth: "자기계발 항목을 읽어 드릴게요.",
      months: "이어서 열두 달을 순서대로 정리할게요.",
      zodiac: "마지막은 띠 항목이에요.",
    },
    outro: ["여기까지가 올해의 정리예요.", "재미로 보는 운세라는 점만 기억해 주세요."],
  },
  may: {
    intro: ["안녕하세요, 메이예요! 차 한잔하면서 올해 이야기를 들려 드릴게요.", "편하게 들어 주세요."],
    lead: {
      natal: "먼저 사주의 네 기둥 이야기부터 할게요.",
      annual: "올해 전체 흐름은 이렇대요.",
      love: "자, 기다리던 연애 이야기예요!",
      career: "일 이야기도 들려 드릴게요.",
      wealth: "재물 이야기도 빠질 수 없죠.",
      relations: "사람 사이 이야기예요.",
      growth: "나를 키우는 이야기도 있어요.",
      months: "열두 달을 차근차근 같이 봐요.",
      zodiac: "마지막은 띠 이야기예요.",
    },
    outro: ["끝까지 들어 줘서 고마워요, 파이팅이에요!", "가볍게 즐기는 운세니까 마음 편히 가져가세요."],
  },
  minami: {
    intro: ["안녕하세요, 미나미예요! 올해 계획을 같이 세워 봐요.", "먼저 한 해 전체를 둘러볼게요."],
    lead: {
      natal: "먼저 사주의 네 기둥을 같이 봐요.",
      annual: "올해 전체 흐름을 먼저 짚어 볼게요!",
      love: "연애 이야기를 살펴봐요.",
      career: "커리어 이야기예요.",
      wealth: "재물 이야기를 같이 봐요.",
      relations: "관계 이야기를 살펴볼까요?",
      growth: "자기계발 이야기예요.",
      months: "이제 달마다 하나씩 살펴봐요!",
      zodiac: "마지막으로 띠 이야기를 볼까요?",
    },
    outro: ["끝까지 같이 봐 줘서 고마워요!", "재미로 보는 운세니까 가볍게 참고해 주세요."],
  },
  zena: {
    intro: ["안녕하세요, 제나예요. 나만의 색을 찾는 마음으로 올해 이야기를 들어 봐요.", "하나씩 같이 볼까요?"],
    lead: {
      natal: "먼저 사주의 네 기둥이라는 밑그림을 볼게요.",
      annual: "올해 전체 흐름은 이런 그림이에요.",
      love: "연애에는 이런 색이 보여요.",
      career: "커리어에는 이런 색이 깔려 있어요.",
      wealth: "재물 쪽 그림을 볼까요?",
      relations: "관계의 색은 이래요.",
      growth: "자기계발 쪽도 가볍게 그려 봐요.",
      months: "이제 열두 달의 색을 하나씩 칠해 봐요.",
      zodiac: "마지막으로 띠 이야기를 더해 볼게요.",
    },
    outro: ["작품이 완성됐어요. 끝까지 들어 줘서 고마워요.", "재미로 보는 운세니까 가볍게 즐겨 주세요."],
  },
};

const FALLBACK_FRAME = FRAMES.somi;

const ORDINAL = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째", "여덟째", "아홉째", "열째", "열한째", "열두째"];

/** Splits text into spoken lines of at most two sentences and about 110 characters. */
function toLines(text: string): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const lines: string[] = [];
  for (const sentence of sentences) {
    const last = lines[lines.length - 1];
    if (last && last.length + sentence.length < 110 && last.split(/(?<=[.!?])\s/).length < 2) {
      lines[lines.length - 1] = `${last} ${sentence}`;
    } else {
      lines.push(sentence);
    }
  }
  return lines;
}

const POSITION_LABEL: Record<string, string> = { 연: "연주", 월: "월주", 일: "일주", 시: "시주" };

/**
 * A reading made only from hand-written framing and the engine's own sentences.
 * Returns the same section shape as an AI reading.
 */
export function buildPreparedReading(facts: ReadingFacts, characterId: string): ReadingSection[] {
  const frame = FRAMES[characterId] ?? FALLBACK_FRAME;
  const sections: ReadingSection[] = [];
  const has = (id: SectionId) => facts.sections.includes(id);

  sections.push({ id: "intro", lines: frame.intro });

  if (has("natal")) {
    const pillars = facts.natal.pillars.map((p) => `${POSITION_LABEL[p.position] ?? p.position} ${p.ganZhi}`).join(", ");
    sections.push({ id: "natal", lines: [frame.lead.natal, `사주의 기둥은 ${pillars}이에요.`] });
  }

  if (has("annual")) {
    const sentences = [facts.annual.summary, ...facts.annual.findings.map((f) => f.text)].filter((t): t is string => Boolean(t));
    sections.push({ id: "annual", lines: [frame.lead.annual ?? "", ...sentences.flatMap(toLines)] });
  }

  for (const id of ["love", "career", "wealth", "relations", "growth"] as const) {
    if (!has(id)) continue;
    const sentences = facts.themes.filter((t) => t.section === id).flatMap((t) => t.sentences);
    sections.push({ id, lines: [frame.lead[id] ?? "", ...sentences.flatMap(toLines)] });
  }

  if (has("months")) {
    const lines = facts.months.flatMap((m, i) => {
      const [first, ...rest] = toLines(m.text);
      return [`${ORDINAL[i] ?? `${i + 1}번째`} 달이에요. ${first}`, ...rest];
    });
    sections.push({ id: "months", lines: [frame.lead.months ?? "", ...lines] });
  }

  if (has("zodiac")) {
    const head = `${facts.zodiac.animal}띠예요.`;
    sections.push({ id: "zodiac", lines: [frame.lead.zodiac ?? "", head, ...toLines(facts.zodiac.text ?? "")] });
  }

  sections.push({ id: "outro", lines: frame.outro });
  return sections.map((s) => ({ ...s, lines: s.lines.filter(Boolean) }));
}
