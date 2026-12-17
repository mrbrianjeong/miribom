// 출생 시각 보정: 법정시 → (표준시 연혁·서머타임) UTC → (경도) 지방평균태양시 → 자시 처리.
// docs/decisions/saju-calculation.md. 균시차 보정은 하지 않는다.

import { DEFAULT_PROVINCE, localMeanTimeOffsetMinutes, PROVINCE_LONGITUDE, type Province } from "./birthplace";
import { fromWallMinutes, resolveKoreanLegalTime } from "./calendar/legal-time";
import type { BirthCorrection, CalendarDate } from "./types";

export type BirthCorrectionOutcome = { ok: true; value: BirthCorrection } | { ok: false; reason: "nonexistent_time" };

export function correctBirth(params: {
  solarDate: CalendarDate;
  lunarInput: BirthCorrection["lunarInput"];
  time: { hour: number; minute: number } | null;
  birthplace: Province | null;
}): BirthCorrectionOutcome {
  const { solarDate, lunarInput, time } = params;
  const birthplace = params.birthplace ?? DEFAULT_PROVINCE;
  const longitude = PROVINCE_LONGITUDE[birthplace];
  const lmtOffset = localMeanTimeOffsetMinutes(longitude);

  // 시간을 모르면 연주·월주·대운은 법정시 정오로 계산한다.
  const legal = resolveKoreanLegalTime({ ...solarDate, hour: time?.hour ?? 12, minute: time?.minute ?? 0 });
  if (legal.kind === "nonexistent") return { ok: false, reason: "nonexistent_time" };

  const corrected = time ? fromWallMinutes(legal.utcMinutes + lmtOffset) : null;
  const ziHour = corrected === null ? null : corrected.hour === 23 ? "야자시" : corrected.hour === 0 ? "자시" : null;

  return {
    ok: true,
    value: {
      solarDate,
      lunarInput,
      timeKnown: time !== null,
      legalTime: time,
      standardOffsetMinutes: legal.standardOffsetMinutes,
      dstCorrectionMinutes: legal.dst ? legal.standardOffsetMinutes - legal.offsetMinutes : 0,
      ambiguousTimeResolvedEarlier: time !== null && legal.ambiguous,
      birthplace,
      birthplaceDefaulted: params.birthplace === null,
      longitude,
      longitudeCorrectionMinutes: lmtOffset - legal.standardOffsetMinutes,
      correctedTime: corrected,
      ziHour,
      instantUtcMinutes: legal.utcMinutes,
    },
  };
}
