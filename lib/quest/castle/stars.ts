import { nearestInDirection, type Dir4 } from "./common";

/** M06 별자리 잇기(6F). 별 12개를 1월부터 12월까지 차례로 잇는다. 위치는 항상 같다(0..1 비율). */
export type Star = { x: number; y: number };

export const STARS: readonly Star[] = [
  { x: 0.1, y: 0.62 },
  { x: 0.2, y: 0.4 },
  { x: 0.33, y: 0.27 },
  { x: 0.46, y: 0.4 },
  { x: 0.4, y: 0.6 },
  { x: 0.52, y: 0.74 },
  { x: 0.66, y: 0.6 },
  { x: 0.78, y: 0.42 },
  { x: 0.9, y: 0.28 },
  { x: 0.88, y: 0.55 },
  { x: 0.76, y: 0.78 },
  { x: 0.6, y: 0.2 },
];

export const MONTH_LABELS = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"] as const;

export type StarsState = {
  /** 이미 이은 별 개수. 다음에 눌러야 할 별은 connected번(0부터)이다. */
  connected: number;
  wrong: number;
  /** 마지막으로 틀리게 누른 별. 깜빡임용. */
  flash?: number;
  /** 마지막으로 입력한 시각(초). 힌트 타이머용. */
  lastInputAt: number;
  status: "playing" | "won";
};

export function initStars(): StarsState {
  return { connected: 0, wrong: 0, lastInputAt: 0, status: "playing" };
}

export function pickStar(s: StarsState, index: number, now: number): StarsState {
  if (s.status !== "playing" || index < 0 || index >= STARS.length) return s;
  if (index === s.connected) {
    const connected = s.connected + 1;
    return { ...s, connected, flash: undefined, lastInputAt: now, status: connected >= STARS.length ? "won" : "playing" };
  }
  // 이미 이은 별을 다시 눌러도 벌은 없다.
  if (index < s.connected) return { ...s, lastInputAt: now };
  return { ...s, wrong: s.wrong + 1, flash: index, lastInputAt: now };
}

/** 마지막 입력 후 12초가 지나거나 두 번 틀리면 미나미가 다음 별을 반짝여 준다. */
export function starHint(s: StarsState, now: number): number | null {
  if (s.status !== "playing") return null;
  return now - s.lastInputAt >= 12 || s.wrong >= 2 ? s.connected : null;
}

/** 방향키로 가장 가까운 별로 커서를 옮긴다. 그 방향에 별이 없으면 그대로. */
export function nearestStar(from: number, dir: Dir4): number {
  return nearestInDirection(STARS, from, dir);
}

/** 번호를 얼마나 보여 줄지: 쉬운 모드는 전부, 기본은 1~3월과 이미 이은 별. */
export function labelVisible(index: number, connected: number, easy: boolean): boolean {
  return easy || index < 3 || index < connected;
}
