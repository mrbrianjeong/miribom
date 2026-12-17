// Test fixtures shared by the premium reading tests.
import { buildDummyResult } from "@/components/fortune/dummy-result";
import type { FortuneResult } from "@/components/fortune/types";

import { buildReadingFacts } from "./facts";

export const SECRET_NAME = "비밀이름홍길동";

export function dummyResultWithName(): FortuneResult {
  const result = buildDummyResult({ subject: "acquaintance" });
  return { ...result, subject: { type: "acquaintance", name: SECRET_NAME } };
}

export function dummyFacts() {
  const facts = buildReadingFacts(dummyResultWithName());
  if (!facts) throw new Error("dummy result must have sentences");
  return facts;
}

/** A model answer that restyles the dummy facts without adding anything. */
export function validAnswer(): string {
  const facts = dummyFacts();
  const sections = facts.sections.map((id) => {
    const source =
      id === "annual"
        ? [facts.annual.summary ?? "", ...facts.annual.findings.map((f) => f.text)]
        : id === "months"
          ? facts.months.map((m) => m.text)
          : id === "zodiac"
            ? [facts.zodiac.text ?? ""]
            : facts.themes.filter((t) => t.section === id).flatMap((t) => t.sentences);
    const lines =
      id === "intro"
        ? ["안녕하세요, 지금부터 올해 운세를 읽어 드릴게요."]
        : id === "outro"
          ? ["여기까지 들어 주셔서 고마워요. 재미로 가볍게 봐 주세요."]
          : id === "natal"
            ? ["사주의 기둥들을 차례로 살펴봤어요. 올해 흐름을 읽는 바탕이에요."]
            : source.filter(Boolean).slice(0, 3).map((t) => (t.length > 120 ? t.slice(0, 118) + "요" : t));
    return { id, lines: lines.length > 0 ? lines : ["이 부분은 가볍게 넘어갈게요."] };
  });
  return JSON.stringify({ sections });
}
