// Server-side check of the model's output. Anything that is not clearly "the given facts in
// another voice" is rejected, and the caller then tries the next model or reports a failure.

import { FORBIDDEN_PATTERNS } from "@/lib/saju/content";
import { BRANCH_INFO, STEM_INFO } from "@/lib/saju/knowledge/core";

import type { StyleCard } from "./characters";
import { type ReadingFacts, SECTION_IDS, type SectionId, factsCorpus } from "./facts";
import { LINE_MAX_CHARS, LINE_MIN_CHARS, MAX_LINES_PER_SECTION } from "./prompt";

export type ReadingSection = { id: SectionId; lines: string[] };

export type ValidationFailure =
  | "not_json"
  | "bad_shape"
  | "bad_sections"
  | "line_length"
  | "total_length"
  | "new_number"
  | "new_hanja"
  | "new_ganzhi"
  | "forbidden"
  | "character_forbidden";

export type ValidationResult = { ok: true; sections: ReadingSection[] } | { ok: false; failure: ValidationFailure };

/** Medical, legal and money-handling words the engine's own list does not cover. */
const EXTRA_FORBIDDEN: RegExp[] = [/진단|처방|소송|변호사|고소|합의금/, /보험 ?(가입|해약)|적금|펀드|비트코인|선물 ?거래/];

const HANGUL_GANZHI = [
  ...Object.values(STEM_INFO).flatMap((s) => Object.values(BRANCH_INFO).map((b) => `${s.hangul}${b.hangul}`)),
];
/** "갑자기" must not count as 甲子: a hangul 간지 counts only when it starts a word and is followed by 년/월/일/시/주. */
const HANGUL_GANZHI_PATTERN = new RegExp(`(?<![가-힣])(${HANGUL_GANZHI.join("|")})(?=[년월일시주])`, "g");

const normalizeDigits = (token: string) => String(Number(token));

function numbersIn(text: string): string[] {
  return (text.match(/\d+/g) ?? []).map(normalizeDigits);
}

function stripFence(raw: string): string {
  const fenced = raw.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenced ? fenced[1] : raw.trim();
}

function parse(raw: string): unknown {
  const text = stripFence(raw);
  try {
    return JSON.parse(text);
  } catch {
    // Some models add a sentence around the object; take the outermost braces once.
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("no json");
    return JSON.parse(text.slice(start, end + 1));
  }
}

export function validateReading(
  raw: string,
  facts: ReadingFacts,
  character: StyleCard,
  /** The prepared reading reads all twelve months, so its check allows more lines per section. */
  options: { maxLinesPerSection?: number } = {},
): ValidationResult {
  const maxLines = options.maxLinesPerSection ?? MAX_LINES_PER_SECTION;
  let data: unknown;
  try {
    data = parse(raw);
  } catch {
    return { ok: false, failure: "not_json" };
  }

  const list = (data as { sections?: unknown } | null)?.sections;
  if (!Array.isArray(list) || list.length === 0) return { ok: false, failure: "bad_shape" };

  const sections: ReadingSection[] = [];
  for (const item of list) {
    const id = (item as { id?: unknown } | null)?.id;
    const lines = (item as { lines?: unknown } | null)?.lines;
    if (typeof id !== "string" || !(SECTION_IDS as readonly string[]).includes(id)) return { ok: false, failure: "bad_sections" };
    if (!Array.isArray(lines) || lines.length === 0 || lines.some((l) => typeof l !== "string")) {
      return { ok: false, failure: "bad_shape" };
    }
    sections.push({ id: id as SectionId, lines: (lines as string[]).map((l) => l.trim()) });
  }

  // Allowed ids only, in narration order, no duplicates; every content section must be present.
  const order = (id: SectionId) => SECTION_IDS.indexOf(id);
  const ids = sections.map((s) => s.id);
  const increasing = ids.every((id, i) => i === 0 || order(ids[i - 1]) < order(id));
  const allowed = ids.every((id) => facts.sections.includes(id));
  const optional: SectionId[] = ["intro", "natal", "outro"];
  const complete = facts.sections.filter((id) => !optional.includes(id)).every((id) => ids.includes(id));
  if (!increasing || !allowed || !complete) return { ok: false, failure: "bad_sections" };

  for (const { lines } of sections) {
    if (lines.length > maxLines) return { ok: false, failure: "line_length" };
    if (lines.some((l) => l.length < LINE_MIN_CHARS || l.length > LINE_MAX_CHARS)) return { ok: false, failure: "line_length" };
  }

  const sourceChars = Math.max(1, factsSentenceChars(facts));
  const outputChars = sections.reduce((sum, s) => sum + s.lines.join("").length, 0);
  if (outputChars < Math.min(200, sourceChars * 0.5) || outputChars > Math.max(600, sourceChars * 2.5)) {
    return { ok: false, failure: "total_length" };
  }

  const output = sections.flatMap((s) => s.lines).join("\n");
  const corpus = factsCorpus(facts);

  const knownNumbers = new Set(numbersIn(corpus));
  if (numbersIn(output).some((n) => !knownNumbers.has(n))) return { ok: false, failure: "new_number" };

  // Scores, grades, rankings and amounts are never in the facts, whatever digits they use.
  if (/\d\s*(점|등급|%|퍼센트|위|배|원)|점수|등급|순위/.test(output)) return { ok: false, failure: "new_number" };

  // A "M월 D일" may only be a date the facts contain (a month's start day).
  const knownDates = new Set(
    facts.months.map((m) => `${Number(m.startsOn.slice(5, 7))}-${Number(m.startsOn.slice(8, 10))}`),
  );
  for (const m of output.matchAll(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/g)) {
    if (!knownDates.has(`${Number(m[1])}-${Number(m[2])}`)) return { ok: false, failure: "new_number" };
  }

  const knownHanja = new Set(corpus.match(/\p{Script=Han}/gu) ?? []);
  if ((output.match(/\p{Script=Han}/gu) ?? []).some((c) => !knownHanja.has(c))) return { ok: false, failure: "new_hanja" };

  // Single characters may all exist in the facts while the pair does not (癸 and 亥 are known, 癸亥 is not).
  const hanjaPair = new RegExp(`[${Object.keys(STEM_INFO).join("")}][${Object.keys(BRANCH_INFO).join("")}]`, "gu");
  if ((output.match(hanjaPair) ?? []).some((pair) => !corpus.includes(pair))) return { ok: false, failure: "new_ganzhi" };

  const knownGanzhi = new Set(corpus.match(HANGUL_GANZHI_PATTERN) ?? []);
  // The corpus writes 간지 as 丁未(정미), so read the hangul inside the parentheses as known too.
  for (const m of corpus.matchAll(/\(([가-힣]{2})\)/g)) knownGanzhi.add(m[1]);
  if ([...output.matchAll(HANGUL_GANZHI_PATTERN)].some((m) => !knownGanzhi.has(m[1]))) {
    return { ok: false, failure: "new_ganzhi" };
  }

  if (FORBIDDEN_PATTERNS.some(({ pattern }) => pattern.test(output)) || EXTRA_FORBIDDEN.some((p) => p.test(output))) {
    return { ok: false, failure: "forbidden" };
  }
  if (character.forbidden.some((word) => output.includes(word.replace(/^~/, "")))) {
    return { ok: false, failure: "character_forbidden" };
  }

  return { ok: true, sections };
}

/** Characters of the engine sentences the output is a restyling of. */
function factsSentenceChars(facts: ReadingFacts): number {
  const sentences = [
    facts.annual.summary ?? "",
    ...facts.annual.findings.map((f) => f.text),
    ...facts.themes.flatMap((t) => t.sentences),
    ...facts.months.map((m) => m.text),
    facts.zodiac.text ?? "",
  ];
  return sentences.join("").length;
}
