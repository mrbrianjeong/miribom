import { describe, expect, it } from "vitest";

import { dayPillarOf } from "../chart";
import { KASI_ILJIN_SAMPLES } from "./data/kasi-iljin-samples";
import { solarToLunar } from "./lunar";
import { JEOLS } from "./solar-terms";

describe("KASI 기준 데이터", () => {
  it("일주 산술이 1919–2030년 매 음력 초하루의 KASI 일진과 모두 같다", () => {
    const mismatches = KASI_ILJIN_SAMPLES.filter(([date, iljin]) => {
      const [y, m, d] = date.split("-").map(Number);
      return dayPillarOf(y, m, d).ganZhi !== iljin;
    });
    expect(KASI_ILJIN_SAMPLES.length).toBeGreaterThan(1300);
    expect(mismatches).toEqual([]);
  });

  it("절입 표는 1920–2100년 매년 12절이고, KASI '24시 0분' 표기는 다음 날 0시로 정규화되어 있다", () => {
    const kasi = JEOLS.filter((j) => !j.estimated);
    expect(kasi).toHaveLength(181 * 12);
    expect(kasi.every((j) => /T([01]\d|2[0-3]):[0-5]\d$/.test(j.kst))).toBe(true);
    for (let i = 1; i < JEOLS.length; i++) expect(JEOLS[i].utcMinutes).toBeGreaterThan(JEOLS[i - 1].utcMinutes);
  });

  it("양력 → 한국 음력: 1997년 설은 2/8, 2017-06-24는 윤5월 1일이다", () => {
    expect(solarToLunar({ year: 1997, month: 2, day: 8 })).toEqual({ year: 1997, month: 1, day: 1, isLeapMonth: false });
    expect(solarToLunar({ year: 2017, month: 6, day: 24 })).toEqual({ year: 2017, month: 5, day: 1, isLeapMonth: true });
  });
});
