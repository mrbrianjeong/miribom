import { describe, expect, test } from "vitest";

import { listCharacters } from "./characters";
import { buildPreparedReading } from "./prepared";
import { dummyFacts } from "./test-helpers";
import { validateReading } from "./validate";

const facts = dummyFacts();

describe("준비된 낭독", () => {
  test("캐릭터마다 낭독 틀을 하나씩 갖고 있다", () => {
    for (const c of listCharacters()) {
      const sections = buildPreparedReading(facts, c.id);
      expect(sections[0]).toMatchObject({ id: "intro" });
      expect(sections[sections.length - 1]).toMatchObject({ id: "outro" });
      // 같은 캐릭터의 인사가 다른 캐릭터와 겹치지 않는다.
      const others = listCharacters().filter((o) => o.id !== c.id).map((o) => buildPreparedReading(facts, o.id)[0].lines[0]);
      expect(others).not.toContain(sections[0].lines[0]);
    }
  });

  test("엔진이 만든 문장을 그대로 읽고 새 풀이 문장을 만들지 않는다", () => {
    const text = buildPreparedReading(facts, "may").flatMap((s) => s.lines).join(" ");
    const norm = (t: string) => t.replace(/\s+/g, " ");
    expect(norm(text)).toContain(norm(facts.annual.summary!));
    for (const t of facts.themes) for (const sentence of t.sentences) expect(norm(text)).toContain(norm(sentence));
    for (const m of facts.months) expect(norm(text)).toContain(norm(m.text));
    expect(norm(text)).toContain(norm(facts.zodiac.text!));
  });

  test("AI 낭독과 같은 검사(숫자·간지·금칙어·길이)를 통과한다", () => {
    for (const c of listCharacters()) {
      const sections = buildPreparedReading(facts, c.id);
      const result = validateReading(JSON.stringify({ sections }), facts, c, { maxLinesPerSection: 20 });
      expect(result, c.id).toMatchObject({ ok: true });
    }
  });

  test("풀이가 없는 섹션은 만들지 않는다", () => {
    const partial = { ...facts, sections: facts.sections.filter((id) => id !== "months" && id !== "zodiac"), months: [] };
    const ids = buildPreparedReading(partial, "woni").map((s) => s.id);
    expect(ids).not.toContain("months");
    expect(ids).not.toContain("zodiac");
    expect(ids).toContain("annual");
  });

  test("모르는 캐릭터 id는 기본 틀로 읽는다", () => {
    expect(buildPreparedReading(facts, "nope")[0].lines[0]).toBe(buildPreparedReading(facts, "somi")[0].lines[0]);
  });
});
