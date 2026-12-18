import { describe, expect, test } from "vitest";

import { getCharacter } from "./characters";
import { dummyFacts, validAnswer } from "./test-helpers";
import { validateReading } from "./validate";

const facts = dummyFacts();
const character = getCharacter("somi");

function withLine(answer: string, extra: string): string {
  const data = JSON.parse(answer);
  const target = data.sections.find((s: { id: string }) => s.id === "annual");
  target.lines.push(extra);
  return JSON.stringify(data);
}

describe("낭독 응답 검증", () => {
  test("사실을 말투만 바꿔 읽은 응답은 통과한다", () => {
    const result = validateReading(validAnswer(), facts, character);
    expect(result).toMatchObject({ ok: true });
  });

  test("코드 블록으로 감싼 JSON도 읽는다", () => {
    expect(validateReading("```json\n" + validAnswer() + "\n```", facts, character).ok).toBe(true);
  });

  test("JSON이 아니면 거부한다", () => {
    expect(validateReading("안녕하세요", facts, character)).toEqual({ ok: false, failure: "not_json" });
  });

  test("원문에 없는 숫자(점수, 등급, 날짜)를 거부한다", () => {
    for (const line of ["올해 재물운은 87점이에요, 아주 좋아요.", "이 해의 등급은 3등급이에요 참고하세요.", "9월 15일이 가장 좋은 날이에요."]) {
      expect(validateReading(withLine(validAnswer(), line), facts, character)).toEqual({ ok: false, failure: "new_number" });
    }
  });

  test("원문에 있는 숫자는 허용한다", () => {
    expect(validateReading(withLine(validAnswer(), "2027년은 정미년이에요, 천천히 읽어요."), facts, character).ok).toBe(true);
  });

  test("원문에 없는 간지(한자와 한글)를 거부한다", () => {
    expect(validateReading(withLine(validAnswer(), "올해는 癸亥의 기운도 함께 있어요."), facts, character)).toEqual({
      ok: false,
      failure: "new_ganzhi",
    });
    expect(validateReading(withLine(validAnswer(), "올해는 龍의 기운도 함께 있어요, 멋져요."), facts, character)).toEqual({
      ok: false,
      failure: "new_hanja",
    });
    expect(validateReading(withLine(validAnswer(), "무술년의 기운이 같이 보여요, 편하게 들어요."), facts, character)).toEqual({
      ok: false,
      failure: "new_ganzhi",
    });
  });

  test("'갑자기' 같은 일반 낱말은 간지로 보지 않는다", () => {
    expect(validateReading(withLine(validAnswer(), "갑자기 좋은 일이 생길 수도 있어요, 가볍게 기대해요."), facts, character).ok).toBe(true);
  });

  test("금칙어(단정, 불행 고지, 금융·의료·법률 권유)를 거부한다", () => {
    for (const line of [
      "올해는 반드시 좋은 일이 생겨요, 믿어 보세요.",
      "이혼수가 있으니 조심하세요, 정말이에요.",
      "주식에 투자하세요, 올해는 기회예요.",
      "병원에서 진단을 받아 보세요, 건강을 위해서요.",
      "소송이 생길 수 있어요, 서류를 챙겨 두세요.",
    ]) {
      const result = validateReading(withLine(validAnswer(), line), facts, character);
      expect(result.ok, line).toBe(false);
    }
  });

  test("캐릭터가 쓰지 않는 표현을 거부한다", () => {
    expect(validateReading(withLine(validAnswer(), "와 대박 올해 흐름이 정말 좋아 보여요."), facts, character)).toEqual({
      ok: false,
      failure: "character_forbidden",
    });
  });

  test("길이가 이상한 응답을 거부한다", () => {
    expect(validateReading(withLine(validAnswer(), "네"), facts, character)).toEqual({ ok: false, failure: "line_length" });
    expect(validateReading(withLine(validAnswer(), "가".repeat(200)), facts, character)).toEqual({ ok: false, failure: "line_length" });
    const tiny = JSON.stringify({ sections: [{ id: "annual", lines: ["올해는 천천히 가요, 괜찮아요."] }] });
    expect(validateReading(tiny, facts, character).ok).toBe(false);
  });

  test("알 수 없는 섹션이나 순서 뒤바뀜을 거부한다", () => {
    const data = JSON.parse(validAnswer());
    expect(validateReading(JSON.stringify({ sections: [{ id: "luck", lines: ["올해 이야기를 해 볼게요."] }] }), facts, character).ok).toBe(false);
    data.sections.reverse();
    expect(validateReading(JSON.stringify(data), facts, character)).toEqual({ ok: false, failure: "bad_sections" });
  });
});
