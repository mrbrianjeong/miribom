// 출생지(국내 17개 시·도)와 경도. 경도 보정의 기준점은 각 시·도청 소재지다.
// 출생지를 고르지 않거나 해외 출생이면 서울 기준으로 보정한다(spec "Assumptions").

export const PROVINCES = [
  "서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종",
  "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주",
] as const;
export type Province = (typeof PROVINCES)[number];

/** 시·도청 소재지 경도(동경, 도). */
export const PROVINCE_LONGITUDE: Record<Province, number> = {
  서울: 126.978, // 서울시청
  부산: 129.075, // 부산시청
  대구: 128.601, // 대구시청
  인천: 126.705, // 인천시청
  광주: 126.852, // 광주시청
  대전: 127.385, // 대전시청
  울산: 129.311, // 울산시청
  세종: 127.289, // 세종시청
  경기: 127.009, // 수원 경기도청
  강원: 127.73, // 춘천 강원도청
  충북: 127.491, // 청주 충북도청
  충남: 126.673, // 홍성 충남도청
  전북: 127.108, // 전주 전북도청
  전남: 126.463, // 무안 전남도청
  경북: 128.729, // 안동 경북도청
  경남: 128.692, // 창원 경남도청
  제주: 126.498, // 제주도청
};

export const DEFAULT_PROVINCE: Province = "서울";

/** 경도에 해당하는 지방평균태양시의 UTC 오프셋(분, 정수로 반올림). 서울은 508분(약 UTC+8:28). */
export function localMeanTimeOffsetMinutes(longitude: number): number {
  return Math.round(longitude * 4);
}
