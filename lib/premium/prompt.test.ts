import { describe, expect, test } from "vitest";

import { getCharacter } from "./characters";
import { buildReadingFacts } from "./facts";
import { buildMessages } from "./prompt";
import { SECRET_NAME, dummyFacts, dummyResultWithName } from "./test-helpers";

describe("프롬프트 조립", () => {
  const result = dummyResultWithName();
  const messages = buildMessages(dummyFacts(), getCharacter("may"));
  const all = messages.map((m) => m.content).join("\n");

  test("이름, 생년월일, 출생 시각, 출생지는 프롬프트에 들어가지 않는다", () => {
    const { correction } = result;
    const forbidden = [
      SECRET_NAME,
      correction.solarDate,
      correction.inputDateTime,
      correction.correctedDateTime,
      correction.regionLabel,
      correction.standardTime,
    ].filter((v): v is string => Boolean(v));
    expect(forbidden.length).toBeGreaterThan(3);
    for (const value of forbidden) expect(all).not.toContain(value);
    expect(all).not.toMatch(/birthDate|birthTime|birthRegion|"name"|출생지|생년월일:/);
  });

  test("듣는 사람은 고정 호칭 '당신'이다", () => {
    expect(dummyFacts().listener).toBe("당신");
    expect(messages[1].content).toContain('"listener":"당신"');
  });

  test("사용자 메시지는 사실 JSON만 담고, 시스템 프롬프트에 필수 제약이 있다", () => {
    const system = messages[0].content;
    for (const rule of ["새 사실, 점수, 등급, 날짜, 숫자", "해요체", "20~30대", "재미로 보는 운세", "의료, 투자, 법률", "단정하지", "특정 실존 인물의 발언인 것처럼 쓰지 않습니다"]) {
      expect(system).toContain(rule);
    }
    expect(messages[1].role).toBe("user");
    expect(JSON.parse(messages[1].content.split("사실(JSON):\n")[1])).toEqual(JSON.parse(JSON.stringify(dummyFacts())));
  });

  test("캐릭터 문체 카드(예시 대사 5개, 어미, 금지 표현)가 들어간다", () => {
    const card = getCharacter("may");
    expect(card.examples).toHaveLength(5);
    for (const line of card.examples) expect(messages[0].content).toContain(line);
    expect(messages[0].content).toContain(card.endings.join(", "));
  });

  test("검수된 문장이 하나도 없으면 사실이 만들어지지 않는다(LLM을 부르지 않는다)", () => {
    const empty = {
      ...result,
      annual: { ...result.annual, summary: "이 풀이는 검수를 마친 뒤에 보여 드릴게요.", findings: [] },
      themes: result.themes.map((t) => ({ ...t, paragraphs: ["이 풀이는 검수를 마친 뒤에 보여 드릴게요."] })),
      months: result.months.map((m) => ({ ...m, text: "이 풀이는 검수를 마친 뒤에 보여 드릴게요." })),
      zodiac: { ...result.zodiac, text: "이 풀이는 검수를 마친 뒤에 보여 드릴게요." },
    };
    expect(buildReadingFacts(empty)).toBeNull();
  });

  test("검수 전 문구는 사실에서 빠진다", () => {
    const partial = {
      ...result,
      months: result.months.map((m) => ({ ...m, text: "이 풀이는 검수를 마친 뒤에 보여 드릴게요." })),
    };
    const facts = buildReadingFacts(partial);
    expect(facts?.months).toEqual([]);
    expect(facts?.sections).not.toContain("months");
    expect(JSON.stringify(facts)).not.toContain("검수를 마친 뒤에");
  });
});
