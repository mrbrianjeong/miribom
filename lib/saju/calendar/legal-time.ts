// 한국 법정시(당시 시계 시각)를 UTC로 바꾼다. 표준시 연혁과 서머타임을 반영한다.
// 연혁은 IANA Asia/Seoul에서 뽑아 커밋한 정적 표(data/korea-timezone.ts)를 쓴다.

import { KOREA_INITIAL_OFFSET, KOREA_OFFSET_TRANSITIONS } from "./data/korea-timezone";

export type LocalDateTime = { year: number; month: number; day: number; hour: number; minute: number };

export type LegalTimeResolution =
  | {
      kind: "ok";
      /** 출생 순간(UTC 기준 epoch 분). */
      utcMinutes: number;
      /** 당시 법정시의 UTC 오프셋(분). 서머타임 포함. */
      offsetMinutes: number;
      /** 당시 표준시의 UTC 오프셋(분). 서머타임 제외. */
      standardOffsetMinutes: number;
      dst: boolean;
      /** 서머타임 종료 등으로 같은 시계 시각이 두 번 있었고, 앞선 시각으로 계산했다. */
      ambiguous: boolean;
    }
  | { kind: "nonexistent" };

const TRANSITIONS = KOREA_OFFSET_TRANSITIONS.map(([iso, offset]) => ({ at: Date.parse(iso) / 60_000, offset }));
const OFFSETS = [...new Set([KOREA_INITIAL_OFFSET, ...TRANSITIONS.map((t) => t.offset)])];

// 표준시 변경: 1954-03-21 00:00 UTC+9 → UTC+8:30, 1961-08-10 00:00 UTC+8:30 → UTC+9.
const STANDARD_830_FROM = Date.parse("1954-03-20T15:00Z") / 60_000;
const STANDARD_900_FROM = Date.parse("1961-08-09T15:30Z") / 60_000;

/** UTC 순간에 적용되던 법정시 오프셋(분). */
export function koreanOffsetAt(utcMinutes: number): number {
  let offset = KOREA_INITIAL_OFFSET;
  for (const t of TRANSITIONS) {
    if (t.at > utcMinutes) break;
    offset = t.offset;
  }
  return offset;
}

/** UTC 순간에 적용되던 표준시 오프셋(분). 서머타임을 뺀 값이다. */
export function koreanStandardOffsetAt(utcMinutes: number): number {
  return utcMinutes >= STANDARD_830_FROM && utcMinutes < STANDARD_900_FROM ? 510 : 540;
}

/** 벽시계 시각을 UTC처럼 읽은 epoch 분. 날짜 산술용. */
export function wallMinutes(local: LocalDateTime): number {
  return Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute) / 60_000;
}

export function fromWallMinutes(minutes: number): LocalDateTime {
  const d = new Date(minutes * 60_000);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

export function resolveKoreanLegalTime(local: LocalDateTime): LegalTimeResolution {
  const wall = wallMinutes(local);
  const candidates = OFFSETS.map((offset) => wall - offset).filter((utc) => koreanOffsetAt(utc) === wall - utc);
  if (candidates.length === 0) return { kind: "nonexistent" };
  const utcMinutes = Math.min(...candidates);
  const offsetMinutes = wall - utcMinutes;
  const standardOffsetMinutes = koreanStandardOffsetAt(utcMinutes);
  return {
    kind: "ok",
    utcMinutes,
    offsetMinutes,
    standardOffsetMinutes,
    dst: offsetMinutes !== standardOffsetMinutes,
    ambiguous: candidates.length > 1,
  };
}
