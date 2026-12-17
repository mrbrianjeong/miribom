// 12절(節) 절입 시각 표 조회. 연주는 입춘, 월주는 12절로 바꾼다(docs/decisions/saju-calculation.md).

import { BRANCHES, type Branch } from "../knowledge/core";
import { JEOL_KST } from "./data/solar-terms";

export const JEOL_NAMES = ["입춘", "경칩", "청명", "입하", "망종", "소서", "입추", "백로", "한로", "입동", "대설", "소한"] as const;
export type JeolName = (typeof JEOL_NAMES)[number];

export type Jeol = {
  name: JeolName;
  /** 절입 순간(UTC epoch 분). */
  utcMinutes: number;
  /** KASI 표기 그대로의 KST(UTC+9 고정) 시각. 예: "2027-02-04T10:46" */
  kst: string;
  /** 이 절이 여는 달의 지지. 입춘 → 寅 … 소한 → 丑. */
  monthBranch: Branch;
  /** 이 절이 속한 사주 연도(입춘 기준). 소한은 전년도에 속한다. */
  sajuYear: number;
  /** KASI 표 밖이라 추정한 값인지. */
  estimated: boolean;
};

const KST_OFFSET = 540;

function toJeol(kst: string, term: number, estimated: boolean): Jeol {
  const index = (term - 1) / 2; // 0 = 입춘 … 11 = 소한
  const calendarYear = Number(kst.slice(0, 4));
  return {
    name: JEOL_NAMES[index],
    utcMinutes: Date.parse(`${kst}Z`) / 60_000 - KST_OFFSET,
    kst,
    monthBranch: BRANCHES[(index + 2) % 12],
    sajuYear: index === 11 ? calendarYear - 1 : calendarYear,
    estimated,
  };
}

// 1919년 대설은 KASI 표(1920–2100) 밖이다. 1920년 대설(1920-12-07 18:30)에서 평균 회귀년
// 365.2422일을 빼서 추정한다. 1920-01-01–01-06 출생자의 역행 대운수 계산에만 쓰이고,
// 이 구간의 연주·월주(己未년 丙子월)는 이 값과 무관하게 정해진다.
const ESTIMATED_1919_DAESEOL = (() => {
  const minutes = Date.parse("1920-12-07T18:30Z") / 60_000 - Math.round(365.2422 * 24 * 60);
  return new Date(minutes * 60_000).toISOString().slice(0, 16);
})();

export const JEOLS: readonly Jeol[] = [
  toJeol(ESTIMATED_1919_DAESEOL, 21, true),
  ...JEOL_KST.map((entry) => {
    const [kst, term] = entry.split("|");
    return toJeol(kst, Number(term), false);
  }),
];

/** 순간 이전(같은 분 포함)의 마지막 절의 인덱스. 표 범위 밖이면 오류. */
export function jeolIndexAt(utcMinutes: number): number {
  let lo = 0;
  let hi = JEOLS.length - 1;
  if (utcMinutes < JEOLS[0].utcMinutes || utcMinutes >= JEOLS[hi].utcMinutes) {
    throw new RangeError("절입 시각 표 범위 밖의 시각입니다");
  }
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (JEOLS[mid].utcMinutes <= utcMinutes) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** 순간이 속한 절기 달: 그 달을 연 절과 다음 절. */
export function jeolMonthAt(utcMinutes: number): { start: Jeol; end: Jeol } {
  const i = jeolIndexAt(utcMinutes);
  return { start: JEOLS[i], end: JEOLS[i + 1] };
}

/** 특정 사주 연도의 입춘부터 12개 절. */
export function jeolsOfSajuYear(year: number): Jeol[] {
  const start = JEOLS.findIndex((j) => j.name === "입춘" && j.sajuYear === year);
  if (start < 0) throw new RangeError(`${year}년 입춘이 표에 없습니다`);
  return JEOLS.slice(start, start + 13) as Jeol[];
}
