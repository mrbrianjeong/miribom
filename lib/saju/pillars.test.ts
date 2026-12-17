import { describe, expect, it } from "vitest";

import { calculateSaju } from "./index";
import type { BirthInput, SajuReport } from "./types";

// 기대 네 기둥은 한국천문연구원 24기 입기 시각 표(data/kasi), KASI 일진(getLunCalInfo lunIljin),
// 연간·일간 기준 월주·시주 조견 규칙으로 손으로 구했고, lunar-javascript(6tail) 만세력 출력과도 대조했다.
const TODAY = { today: { year: 2026, month: 12, day: 17 } };

function solar(year: number, month: number, day: number, hour: number | null, minute = 0, extra: Partial<BirthInput> = {}): BirthInput {
  return {
    calendar: "solar",
    year,
    month,
    day,
    time: hour === null ? null : { hour, minute },
    gender: "여",
    birthplace: null,
    ...extra,
  };
}

function report(input: BirthInput, options = TODAY): SajuReport {
  const r = calculateSaju(input, options);
  if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`);
  return r.value;
}

function fourPillars(input: BirthInput, options = TODAY): string {
  const p = report(input, options).natal.pillars;
  return [p.year.ganZhi, p.month.ganZhi, p.day.ganZhi, p.hour?.ganZhi ?? "--"].join(" ");
}

describe("경계 사례 네 기둥", () => {
  it("입춘(2027-02-04 10:46) 1분 전에는 丙午년 辛丑월, 1분 후에는 丁未년 壬寅월이다", () => {
    // 2027년 출생은 "오늘" 상한을 2027년 말로 옮겨서 계산한다.
    const in2027 = { today: { year: 2027, month: 12, day: 31 } };
    expect(fourPillars(solar(2027, 2, 4, 10, 45), in2027)).toBe("丙午 辛丑 甲寅 己巳");
    expect(fourPillars(solar(2027, 2, 4, 10, 47), in2027)).toBe("丁未 壬寅 甲寅 己巳");
  });

  it("입춘(1988-02-04 23:43) 1분 전후로 연주·월주가 바뀌고, 보정 후 23시대라 시주는 다음 날 자시다", () => {
    expect(fourPillars(solar(1988, 2, 4, 23, 42))).toBe("丁卯 癸丑 己丑 丙子");
    expect(fourPillars(solar(1988, 2, 4, 23, 44))).toBe("戊辰 甲寅 己丑 丙子");
  });

  it("경칩(1990-03-06 05:19) 1분 전에는 戊寅월, 1분 후에는 己卯월이다", () => {
    expect(fourPillars(solar(1990, 3, 6, 5, 18))).toBe("庚午 戊寅 庚午 戊寅");
    expect(fourPillars(solar(1990, 3, 6, 5, 20))).toBe("庚午 己卯 庚午 戊寅");
  });

  it("UTC+8:30 시기(1958-01-10 13:20 서울)는 경도 보정이 -2분이라 13:18 未시다", () => {
    const r = report(solar(1958, 1, 10, 13, 20));
    expect(r.birth.standardOffsetMinutes).toBe(510);
    expect(r.birth.longitudeCorrectionMinutes).toBe(-2);
    expect(r.birth.correctedTime).toMatchObject({ hour: 13, minute: 18 });
    expect(fourPillars(solar(1958, 1, 10, 13, 20))).toBe("丁酉 癸丑 丁亥 丁未");
  });

  it("서머타임(1988-07-01 00:10)은 표준시 6/30 23:10, 보정 후 22:38이라 일주가 6/30 丙辰이고 亥시다", () => {
    const r = report(solar(1988, 7, 1, 0, 10));
    expect(r.birth.dstCorrectionMinutes).toBe(-60);
    expect(r.birth.correctedTime).toMatchObject({ year: 1988, month: 6, day: 30, hour: 22, minute: 38 });
    expect(fourPillars(solar(1988, 7, 1, 0, 10))).toBe("戊辰 戊午 丙辰 己亥");
  });

  it("보정 후 23–24시(2000-03-10 23:50 → 23:18)는 일주가 당일 丁卯이고 시주는 다음 날 자시 壬子다", () => {
    const r = report(solar(2000, 3, 10, 23, 50));
    expect(r.birth.ziHour).toBe("야자시");
    expect(fourPillars(solar(2000, 3, 10, 23, 50))).toBe("庚辰 己卯 丁卯 壬子");
  });

  it("법정시 자정 직후라도 보정 후 전날 23시대(2000-03-11 00:20 → 3/10 23:48)면 전날 일주다", () => {
    expect(fourPillars(solar(2000, 3, 11, 0, 20))).toBe("庚辰 己卯 丁卯 壬子");
  });

  it("보정 후 0–1시(2000-03-11 01:20 → 00:48)는 당일 일주 戊辰와 당일 자시 壬子다", () => {
    const r = report(solar(2000, 3, 11, 1, 20));
    expect(r.birth.ziHour).toBe("자시");
    expect(fourPillars(solar(2000, 3, 11, 1, 20))).toBe("庚辰 己卯 戊辰 壬子");
  });

  it("경도 보정으로 시주가 바뀐다: 서울 13:20은 12:48 午시(甲午)다", () => {
    const r = report(solar(1995, 5, 10, 13, 20));
    expect(r.birth.longitudeCorrectionMinutes).toBe(-32);
    expect(r.birth.correctedTime).toMatchObject({ hour: 12, minute: 48 });
    expect(fourPillars(solar(1995, 5, 10, 13, 20))).toBe("乙亥 辛巳 辛丑 甲午");
  });

  it("같은 13:28이라도 서울은 12:56 午시, 부산은 13:04 未시다", () => {
    expect(fourPillars(solar(1995, 5, 10, 13, 28, { birthplace: "서울" }))).toBe("乙亥 辛巳 辛丑 甲午");
    expect(fourPillars(solar(1995, 5, 10, 13, 28, { birthplace: "부산" }))).toBe("乙亥 辛巳 辛丑 乙未");
  });

  it("음력 윤달 생일(2017 윤5월 15일)은 양력 2017-07-08 丙申일로 계산한다", () => {
    const input: BirthInput = { ...solar(2017, 5, 15, null), calendar: "lunar", isLeapMonth: true };
    const r = report(input);
    expect(r.birth.solarDate).toEqual({ year: 2017, month: 7, day: 8 });
    expect(r.natal.pillars.day.ganZhi).toBe("丙申");
  });

  it("한·중 음력이 어긋나는 2027년 음력 1월 1일은 한국 기준 양력 2027-02-07(丁巳일)이다", () => {
    const input: BirthInput = { ...solar(2027, 1, 1, null), calendar: "lunar" };
    const r = calculateSaju(input, { today: { year: 2027, month: 12, day: 31 } });
    expect(r.ok && r.value.birth.solarDate).toEqual({ year: 2027, month: 2, day: 7 });
    expect(r.ok && r.value.natal.pillars.day.ganZhi).toBe("丁巳");
  });

  it("2017년 음력 6월 1일은 한국 기준 양력 2017-07-23이고, 중국에만 있는 윤6월은 받지 않는다", () => {
    const r = report({ ...solar(2017, 6, 1, null), calendar: "lunar" });
    expect(r.birth.solarDate).toEqual({ year: 2017, month: 7, day: 23 });
    const leap6 = calculateSaju({ ...solar(2017, 6, 1, null), calendar: "lunar", isLeapMonth: true }, TODAY);
    expect(leap6).toMatchObject({ ok: false, error: { code: "leap_month_absent" } });
  });
});

describe("시간 모름", () => {
  it("시주 없이 세 기둥으로 계산하고 안내를 붙인다", () => {
    const r = report(solar(1995, 5, 10, null));
    expect(r.natal.pillars.hour).toBeNull();
    expect(fourPillars(solar(1995, 5, 10, null))).toBe("乙亥 辛巳 辛丑 --");
    expect(r.notices.map((n) => n.code)).toContain("hour_unknown");
  });
});
