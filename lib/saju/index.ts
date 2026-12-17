// 규칙 기반 신년 운세 엔진의 진입점. 화면은 calculateSaju와 이 파일이 내보내는 타입만 쓰면 된다.
// 같은 입력(과 같은 options)은 항상 같은 결과를 낸다. 실행 중 외부 호출이나 LLM 호출이 없다.

import { correctBirth } from "./birth";
import { PROVINCES, type Province } from "./birthplace";
import { lunarToSolar } from "./calendar/lunar";
import { LUNAR_SOURCE } from "./calendar/data/lunar-months";
import { SOLAR_TERMS_SOURCE } from "./calendar/data/solar-terms";
import { fourPillars, natalChart } from "./chart";
import { computeAnnual, computeDaeun, computeMonthly, computeZodiac, minutesToNearestJeol } from "./luck";
import { assembleReading } from "./reading";
import type { BirthInput, CalendarDate, SajuInputError, SajuNotice, SajuOptions, SajuResult } from "./types";

export * from "./types";
export { PROVINCES, type Province } from "./birthplace";
export { THEMES, type Gender, type Theme } from "./knowledge/themes";
export { lunarToSolar, solarToLunar, type LunarDate } from "./calendar/lunar";

export const MIN_BIRTH_DATE: CalendarDate = { year: 1920, month: 1, day: 1 };

/** 절입 시각과 출생 순간의 차이가 이 값(분) 이하면 경계 불확실 안내를 붙인다. */
export const JEOL_BOUNDARY_TOLERANCE_MINUTES = 1;

export const FOR_FUN_NOTICE = "재미로 보는 운세예요. 결과를 사실이나 결정의 근거로 받아들이지 말아 주세요.";

export const DATA_SOURCE = `역법 데이터: ${SOLAR_TERMS_SOURCE}; ${LUNAR_SOURCE}`;

function koreaToday(): CalendarDate {
  const now = new Date(Date.now() + 9 * 3600_000);
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, day: now.getUTCDate() };
}

function key(d: CalendarDate): number {
  return d.year * 10_000 + d.month * 100 + d.day;
}

function isValidSolarDate(d: CalendarDate): boolean {
  if (![d.year, d.month, d.day].every(Number.isInteger)) return false;
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day));
  return t.getUTCFullYear() === d.year && t.getUTCMonth() === d.month - 1 && t.getUTCDate() === d.day;
}

function fail(code: SajuInputError["code"], message: string): SajuResult {
  return { ok: false, error: { code, message } };
}

/** 출생 정보로 원국, 대운, 2027 세운, 12개월 월운, 띠·삼재, 테마별 풀이를 계산한다. */
export function calculateSaju(input: BirthInput, options: SajuOptions = {}): SajuResult {
  const today = options.today ?? koreaToday();

  if (input.birthplace !== null && !PROVINCES.includes(input.birthplace as Province)) {
    return fail("invalid_date", "출생지는 국내 17개 시·도 중에서 골라 주세요.");
  }
  if (input.time !== null) {
    const { hour, minute } = input.time;
    if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      return fail("invalid_time", "태어난 시간은 0시 0분부터 23시 59분 사이로 입력해 주세요.");
    }
  }

  let solarDate: CalendarDate;
  let lunarInput: { year: number; month: number; day: number; isLeapMonth: boolean } | null = null;
  if (input.calendar === "lunar") {
    lunarInput = { year: input.year, month: input.month, day: input.day, isLeapMonth: input.isLeapMonth ?? false };
    if (![input.year, input.month, input.day].every(Number.isInteger) || input.month < 1 || input.month > 12) {
      return fail("invalid_date", "음력 날짜를 다시 확인해 주세요.");
    }
    const converted = lunarToSolar(lunarInput);
    if (!converted.ok) {
      if (converted.reason === "out_of_table") return fail("out_of_range", "1920년 1월 1일부터 오늘까지의 생일만 계산할 수 있어요.");
      return fail(converted.reason, converted.message);
    }
    solarDate = converted.date;
  } else {
    solarDate = { year: input.year, month: input.month, day: input.day };
    if (!isValidSolarDate(solarDate)) return fail("invalid_date", "존재하지 않는 날짜예요. 생년월일을 다시 확인해 주세요.");
  }
  if (key(solarDate) < key(MIN_BIRTH_DATE) || key(solarDate) > key(today)) {
    return fail("out_of_range", "1920년 1월 1일부터 오늘까지의 생일만 계산할 수 있어요.");
  }

  const corrected = correctBirth({ solarDate, lunarInput, time: input.time, birthplace: input.birthplace });
  if (!corrected.ok) {
    return fail(
      "nonexistent_time",
      "서머타임이나 표준시 변경으로 시계가 건너뛴 시각이라 실제로는 없던 시각이에요. 태어난 시간을 다시 확인해 주세요.",
    );
  }
  const birth = corrected.value;

  const pillars = fourPillars(birth);
  const natal = natalChart(pillars);
  const daeun = computeDaeun(birth, pillars, input.gender);
  const annual = computeAnnual(pillars);
  const zodiac = computeZodiac(pillars);
  const { reading, monthly } = assembleReading(
    { natal, annual, monthly: computeMonthly(pillars), zodiac, gender: input.gender },
    { allowAiReviewed: options.allowAiReviewed },
  );

  const notices: SajuNotice[] = [];
  if (!birth.timeKnown) {
    notices.push({ code: "hour_unknown", message: "태어난 시간을 몰라 시주 없이 세 기둥으로 계산했어요." });
  }
  if (birth.birthplaceDefaulted) {
    notices.push({ code: "birthplace_default", message: "출생지 미입력, 서울 기준으로 경도를 보정했어요." });
  }
  if (birth.ambiguousTimeResolvedEarlier) {
    notices.push({
      code: "ambiguous_time",
      message: "서머타임이 끝나며 같은 시각이 두 번 있었던 날이라, 앞선 시각(서머타임 적용)으로 계산했어요.",
    });
  }
  const nearest = minutesToNearestJeol(birth.instantUtcMinutes);
  if (birth.timeKnown && nearest.minutes <= JEOL_BOUNDARY_TOLERANCE_MINUTES) {
    notices.push({
      code: "jeol_boundary",
      message: `${nearest.name} 절입 시각과 1분 이내로 가까워, 연주·월주가 달라질 수 있어요.`,
    });
  } else if (!birth.timeKnown && nearest.minutes < 12 * 60) {
    notices.push({
      code: "jeol_boundary",
      message: `태어난 날에 ${nearest.name} 절입이 있어, 태어난 시간에 따라 월주가 달라질 수 있어요.`,
    });
  }
  if (natal.monthJeol.start.estimated || daeun.basisJeol.estimated) {
    notices.push({
      code: "estimated_jeol",
      message: "1919년 대설 시각은 공공 데이터 범위 밖이라 추정값으로 대운수를 계산했어요.",
    });
  }
  notices.push({ code: "for_fun", message: FOR_FUN_NOTICE });

  return { ok: true, value: { birth, natal, daeun, annual, monthly, zodiac, reading, notices, dataSource: DATA_SOURCE } };
}
