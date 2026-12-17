import { describe, expect, it } from "vitest";

import type { FortuneInput } from "@/components/fortune/types";
import { calculateSaju } from "@/lib/saju";

import { PENDING_TEXT, toBirthInput, toFortuneResult } from "./engine-adapter";

const base: FortuneInput = {
  subject: "self",
  name: "김미리",
  calendar: "solar",
  birthDate: "1995-08-17",
  isLeapMonth: false,
  birthTime: "13:20",
  gender: "여",
  birthRegion: "서울특별시",
};

function run(input: FortuneInput, allowAiReviewed = true) {
  const result = calculateSaju(toBirthInput(input), { allowAiReviewed, today: { year: 2026, month: 12, day: 17 } });
  if (!result.ok) throw new Error(result.error.message);
  return toFortuneResult(result.value, { type: input.subject, name: input.name });
}

describe("toBirthInput", () => {
  it("maps the screen region name to the engine province", () => {
    expect(toBirthInput(base)).toEqual({
      calendar: "solar",
      year: 1995,
      month: 8,
      day: 17,
      isLeapMonth: false,
      time: { hour: 13, minute: 20 },
      gender: "여",
      birthplace: "서울",
    });
    expect(toBirthInput({ ...base, birthRegion: "제주특별자치도", birthTime: null })).toMatchObject({
      time: null,
      birthplace: "제주",
    });
  });
});

describe("toFortuneResult", () => {
  it("orders pillars 시 → 일 → 월 → 연 and shows the Seoul longitude correction", () => {
    const result = run(base);
    expect(result.natal.pillars.map((p) => p.position)).toEqual(["시", "일", "월", "연"]);
    expect(result.correction.longitudeMinutes).toBe(-32);
    expect(result.correction.correctedDateTime).toBe("1995-08-17 12:48");
    expect(result.annual.ganZhi).toBe("丁未");
    expect(result.months).toHaveLength(12);
    expect(result.months[0].label).toBe("寅월");
  });

  it("drops the hour pillar and defaults the region when unknown", () => {
    const result = run({ ...base, birthTime: null, birthRegion: null });
    expect(result.natal.hourKnown).toBe(false);
    expect(result.natal.pillars).toHaveLength(3);
    expect(result.correction.regionDefaulted).toBe(true);
    expect(result.correction.inputDateTime).toBeNull();
  });

  it("fills every theme with at least one paragraph", () => {
    const withText = run(base);
    expect(withText.themes).toHaveLength(5);
    for (const t of withText.themes) expect(t.paragraphs[0]).not.toBe(PENDING_TEXT);

    // No approved fragments yet: every slot falls back to the pending notice instead of disappearing.
    const approvedOnly = run(base, false);
    for (const t of approvedOnly.themes) expect(t.paragraphs).toEqual([PENDING_TEXT]);
    expect(approvedOnly.zodiac.text).toBe(PENDING_TEXT);
  });
});
