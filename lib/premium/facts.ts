// Turns an engine result into the only input the LLM may see: already-computed facts and
// sentences. Pure and I/O-free.
//
// Privacy: no name, birth date, birth time or birthplace goes in (docs/decisions/fortune-subject-data.md).
// Only the day/year/month/hour pillars' characters, which the reading is about, are included.

import { PENDING_TEXT } from "@/components/fortune/pending-text";
import type { FortuneResult, Theme } from "@/components/fortune/types";
import { BRANCH_INFO, STEM_INFO } from "@/lib/saju/knowledge/core";

/** Reading sections in narration order. */
export const SECTION_IDS = [
  "intro",
  "natal",
  "annual",
  "love",
  "career",
  "wealth",
  "relations",
  "growth",
  "months",
  "zodiac",
  "outro",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export const SECTION_LABEL: Record<SectionId, string> = {
  intro: "시작하며",
  natal: "사주 원국",
  annual: "2027년 흐름",
  love: "연애",
  career: "커리어",
  wealth: "재물",
  relations: "관계",
  growth: "자기계발",
  months: "열두 달",
  zodiac: "띠와 삼재",
  outro: "마무리",
};

const THEME_SECTION: Record<Theme, SectionId> = {
  연애: "love",
  커리어: "career",
  재물: "wealth",
  관계: "relations",
  자기계발: "growth",
};

export type ReadingFacts = {
  /** Fixed wording, never the subject's name. */
  listener: "당신";
  year: number;
  natal: {
    /** 연·월·일·시 order. The hour pillar is omitted when the birth time is unknown. */
    pillars: { position: string; ganZhi: string; stemTenGod: string; branchTenGod: string }[];
    elementCounts: Record<string, number>;
    relations: { label: string; basis: string }[];
    shinsal: { label: string; basis: string }[];
  };
  luck: { direction: string; currentPillar: string | null };
  annual: {
    ganZhi: string;
    stemTenGod: string;
    branchTenGod: string;
    summary: string | null;
    findings: { text: string; basis: string }[];
  };
  themes: { section: SectionId; theme: Theme; sentences: string[]; basis: string[] }[];
  months: { ganZhi: string; label: string; startsOn: string; text: string }[];
  zodiac: { animal: string; samjae: string | null; text: string | null };
  /** Sections the model may write. Sections without any engine sentence are left out. */
  sections: SectionId[];
};

const hangulOf = (ganZhi: string): string => {
  const stem = STEM_INFO[ganZhi[0] as keyof typeof STEM_INFO]?.hangul ?? "";
  const branch = BRANCH_INFO[ganZhi[1] as keyof typeof BRANCH_INFO]?.hangul ?? "";
  return `${ganZhi}(${stem}${branch})`;
};

const real = (text: string | null | undefined): string | null =>
  text && text.trim() && text !== PENDING_TEXT ? text.trim() : null;

/**
 * Facts for one result, or null when no reviewed sentence exists to narrate (the caller must not
 * call the LLM then). Which sentences exist follows the engine's own review gate.
 */
export function buildReadingFacts(result: FortuneResult): ReadingFacts | null {
  const { natal, luck, annual, themes, months, zodiac } = result;

  const summary = real(annual.summary);
  const findings = annual.findings
    .map((f) => ({ text: real(f.text), basis: f.basis }))
    .filter((f): f is { text: string; basis: string } => f.text !== null);

  const themeFacts = themes
    .map((t) => ({
      section: THEME_SECTION[t.theme],
      theme: t.theme,
      sentences: t.paragraphs.map(real).filter((p): p is string => p !== null),
      basis: t.basis,
    }))
    .filter((t) => t.sentences.length > 0);

  const monthFacts = months
    .map((m) => ({ ganZhi: hangulOf(m.ganZhi), label: m.label, startsOn: m.startsAt.slice(0, 10), text: real(m.text) }))
    .filter((m): m is typeof m & { text: string } => m.text !== null);

  const zodiacText = real(zodiac.text);

  const sections: SectionId[] = [];
  if (summary || findings.length > 0) sections.push("annual");
  for (const id of ["love", "career", "wealth", "relations", "growth"] as const) {
    if (themeFacts.some((t) => t.section === id)) sections.push(id);
  }
  if (monthFacts.length > 0) sections.push("months");
  if (zodiacText) sections.push("zodiac");
  if (sections.length === 0) return null;

  // natal restates the chart (no engine sentences of its own), so it is offered only next to real sentences.
  const allowed = new Set<SectionId>(["intro", "natal", "outro", ...sections]);

  return {
    listener: "당신",
    year: annual.year,
    natal: {
      pillars: [...natal.pillars]
        .sort((a, b) => "연월일시".indexOf(a.position) - "연월일시".indexOf(b.position))
        .map((p) => ({
          position: p.position,
          ganZhi: hangulOf(`${p.stem.char}${p.branch.char}`),
          stemTenGod: p.stem.tenGod,
          branchTenGod: p.branch.tenGod,
        })),
      elementCounts: natal.elementCounts,
      relations: natal.relations,
      shinsal: natal.shinsal,
    },
    luck: {
      direction: luck.direction,
      currentPillar: luck.currentIndex === null ? null : hangulOf(luck.pillars[luck.currentIndex].ganZhi),
    },
    annual: {
      ganZhi: hangulOf(annual.ganZhi),
      stemTenGod: annual.stemTenGod,
      branchTenGod: annual.branchTenGod,
      summary,
      findings,
    },
    themes: themeFacts,
    months: monthFacts,
    zodiac: { animal: zodiac.animal, samjae: zodiac.samjae, text: zodiacText },
    sections: SECTION_IDS.filter((id) => allowed.has(id)),
  };
}

/** Text of the facts used to check model output: any digit or character not in here is "new". */
export function factsCorpus(facts: ReadingFacts): string {
  return JSON.stringify(facts);
}
