import { afterEach, describe, expect, it, vi } from "vitest";

import type { FortuneInput } from "@/components/fortune/types";

import { calculateFortune } from "./calculate";
import { PENDING_TEXT } from "./engine-adapter";

const input: FortuneInput = {
  subject: "self",
  name: "김미리",
  calendar: "solar",
  birthDate: "1990-05-15",
  isLeapMonth: false,
  birthTime: "14:30",
  gender: "여",
  birthRegion: "서울특별시",
};

afterEach(() => vi.unstubAllEnvs());

describe("calculateFortune 일반 풀이 노출", () => {
  it("기본 설정에서는 모든 테마와 월운, 띠에 풀이 문장이 나온다", () => {
    const calculation = calculateFortune(input);
    if (!calculation.ok) throw new Error(calculation.error);
    const { themes, months, zodiac } = calculation.result;
    expect(themes).toHaveLength(5);
    for (const t of themes) expect(t.paragraphs[0]).not.toBe(PENDING_TEXT);
    for (const m of months) expect(m.text).not.toBe(PENDING_TEXT);
    expect(zodiac.text).not.toBe(PENDING_TEXT);
  });

  it("SAJU_REQUIRE_APPROVED=true이면 승인된 문장만 쓰므로 자리가 비어 안내 문구가 나온다", () => {
    vi.stubEnv("SAJU_REQUIRE_APPROVED", "true");
    const calculation = calculateFortune(input);
    if (!calculation.ok) throw new Error(calculation.error);
    for (const t of calculation.result.themes) expect(t.paragraphs).toEqual([PENDING_TEXT]);
  });
});
