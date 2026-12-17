// 한국 음력 ↔ 양력 변환. 한국천문연구원 음양력 정보로 만든 음력 달 표만 쓴다.
// 중국 역법 기준 음력은 쓰지 않는다(docs/decisions/saju-calculation.md).

import type { CalendarDate } from "../types";
import { LUNAR_MONTHS } from "./data/lunar-months";

type LunarMonth = { year: number; month: number; leap: boolean; startJd: number; days: number };

const MONTHS: LunarMonth[] = LUNAR_MONTHS.map((entry) => {
  const [ym, jd, days] = entry.split("|");
  const leap = ym.endsWith("L");
  const [year, month] = ym.replace("L", "").split("-").map(Number);
  return { year, month, leap, startJd: Number(jd), days: Number(days) };
});

const JD_UNIX_EPOCH = 2440588;

function jdToDate(jd: number): CalendarDate {
  const d = new Date((jd - JD_UNIX_EPOCH) * 86_400_000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function dateToJd(date: CalendarDate): number {
  return Math.round(Date.UTC(date.year, date.month - 1, date.day) / 86_400_000) + JD_UNIX_EPOCH;
}

export type LunarDate = { year: number; month: number; day: number; isLeapMonth: boolean };

export type LunarToSolarResult =
  | { ok: true; date: CalendarDate }
  | { ok: false; reason: "out_of_table" | "leap_month_absent" | "invalid_lunar_day"; message: string };

export function lunarToSolar(lunar: LunarDate): LunarToSolarResult {
  const sameMonth = MONTHS.filter((m) => m.year === lunar.year && m.month === lunar.month);
  if (sameMonth.length === 0) {
    return { ok: false, reason: "out_of_table", message: "음력 변환 표 범위 밖의 날짜입니다." };
  }
  const target = sameMonth.find((m) => m.leap === lunar.isLeapMonth);
  if (!target) {
    return { ok: false, reason: "leap_month_absent", message: `${lunar.year}년에는 음력 윤${lunar.month}월이 없습니다.` };
  }
  if (!Number.isInteger(lunar.day) || lunar.day < 1 || lunar.day > target.days) {
    return {
      ok: false,
      reason: "invalid_lunar_day",
      message: `${lunar.year}년 음력 ${lunar.isLeapMonth ? "윤" : ""}${lunar.month}월은 ${target.days}일까지 있습니다.`,
    };
  }
  return { ok: true, date: jdToDate(target.startJd + lunar.day - 1) };
}

/** 양력 → 한국 음력. 표 범위 밖이면 null. */
export function solarToLunar(date: CalendarDate): LunarDate | null {
  const jd = dateToJd(date);
  for (let i = MONTHS.length - 1; i >= 0; i--) {
    const m = MONTHS[i];
    if (m.startJd <= jd) {
      if (jd >= m.startJd + m.days) return null;
      return { year: m.year, month: m.month, day: jd - m.startJd + 1, isLeapMonth: m.leap };
    }
  }
  return null;
}
