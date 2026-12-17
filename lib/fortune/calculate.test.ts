import { describe, expect, it } from "vitest";

import type { FortuneInput } from "@/components/fortune/types";

import { calculateFortune } from "./calculate";
import { PENDING_TEXT } from "./engine-adapter";

const inputs: FortuneInput[] = [
  {
    subject: "self",
    name: "김미리",
    calendar: "solar",
    birthDate: "1990-05-15",
    isLeapMonth: false,
    birthTime: "14:30",
    gender: "여",
    birthRegion: "서울특별시",
  },
  {
    subject: "acquaintance",
    name: "박봄",
    calendar: "solar",
    birthDate: "1977-12-07",
    isLeapMonth: false,
    birthTime: null,
    gender: "남",
    birthRegion: null,
  },
  {
    subject: "self",
    name: "이음력",
    calendar: "lunar",
    birthDate: "1988-03-10",
    isLeapMonth: false,
    birthTime: "09:00",
    gender: "여",
    birthRegion: "부산광역시",
  },
];

describe("calculateFortune 일반 풀이는 항상 나온다", () => {
  it.each(inputs)("$name: 모든 테마, 월운, 띠에 풀이 문장이 있고 빈 자리가 없다", (input) => {
    const calculation = calculateFortune(input);
    if (!calculation.ok) throw new Error(calculation.error);
    const { themes, months, zodiac, annual } = calculation.result;
    expect(themes).toHaveLength(5);
    for (const t of themes) expect(t.paragraphs[0]).not.toBe(PENDING_TEXT);
    expect(months).toHaveLength(12);
    for (const m of months) expect(m.text).not.toBe(PENDING_TEXT);
    expect(zodiac.text).not.toBe(PENDING_TEXT);
    expect(annual.summary).not.toBe(PENDING_TEXT);
  });
});
