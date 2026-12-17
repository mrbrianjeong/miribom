import { describe, expect, test } from "vitest";

import { type FortuneInputDraft, validateFortuneInput } from "./validate-input";

const TODAY = "2026-12-17";

const base: FortuneInputDraft = {
  subject: "self",
  name: "김미리",
  calendar: "solar",
  birthDate: "1995-08-17",
  isLeapMonth: false,
  birthTime: "13:20",
  birthTimeUnknown: false,
  gender: "여",
  birthRegion: "",
};

describe("validateFortuneInput", () => {
  test("올바른 입력은 출생지 미입력을 null(서울 기준)로 바꿔 통과시킨다", () => {
    const result = validateFortuneInput(base, TODAY);
    expect(result).toEqual({
      ok: true,
      input: {
        subject: "self",
        name: "김미리",
        calendar: "solar",
        birthDate: "1995-08-17",
        isLeapMonth: false,
        birthTime: "13:20",
        gender: "여",
        birthRegion: null,
      },
    });
  });

  test("시간 '모름'이면 birthTime은 null이 된다", () => {
    const result = validateFortuneInput({ ...base, birthTime: "", birthTimeUnknown: true }, TODAY);
    expect(result.ok && result.input.birthTime).toBeNull();
  });

  test("1920-01-01 이전과 오늘 이후 날짜는 이유와 함께 막는다", () => {
    const early = validateFortuneInput({ ...base, birthDate: "1919-12-31" }, TODAY);
    const future = validateFortuneInput({ ...base, birthDate: "2026-12-18" }, TODAY);
    expect(early).toEqual({ ok: false, errors: { birthDate: expect.stringContaining("1920") } });
    expect(future).toEqual({ ok: false, errors: { birthDate: expect.stringContaining("오늘 이후") } });
    expect(validateFortuneInput({ ...base, birthDate: "1920-01-01" }, TODAY).ok).toBe(true);
    expect(validateFortuneInput({ ...base, birthDate: TODAY }, TODAY).ok).toBe(true);
  });

  test("양력에 없는 날짜(2월 30일)는 막는다", () => {
    const result = validateFortuneInput({ ...base, birthDate: "1995-02-30" }, TODAY);
    expect(result).toEqual({ ok: false, errors: { birthDate: expect.stringContaining("존재하지 않는") } });
  });

  test("음력은 30일까지 받고, 실제 존재 여부는 주입한 역법 점검에 맡긴다", () => {
    const lunar = { ...base, calendar: "lunar" as const, birthDate: "2017-06-30", isLeapMonth: true };
    expect(validateFortuneInput(lunar, TODAY).ok).toBe(true);

    const rejected = validateFortuneInput(lunar, TODAY, {
      lunarDate: () => "2017년 윤6월에는 30일이 없어요.",
    });
    expect(rejected).toEqual({ ok: false, errors: { birthDate: "2017년 윤6월에는 30일이 없어요." } });
  });

  test("양력 입력에서는 윤달 체크가 결과에 남지 않는다", () => {
    const result = validateFortuneInput({ ...base, isLeapMonth: true }, TODAY);
    expect(result.ok && result.input.isLeapMonth).toBe(false);
  });

  test("서머타임 공백 시각은 주입한 점검의 안내로 막는다", () => {
    const result = validateFortuneInput({ ...base, birthDate: "1987-05-10", birthTime: "02:30" }, TODAY, {
      wallClockTime: () => "서머타임 전환으로 없던 시각이에요. 시각을 다시 확인해 주세요.",
    });
    expect(result).toEqual({ ok: false, errors: { birthTime: expect.stringContaining("서머타임") } });
  });

  test("이름·시간·성별이 비면 각각 오류를 낸다", () => {
    const result = validateFortuneInput({ ...base, name: "  ", birthTime: "", gender: "" }, TODAY);
    expect(result.ok).toBe(false);
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(["birthTime", "gender", "name"]);
  });
});
