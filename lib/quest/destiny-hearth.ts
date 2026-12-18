// 집 미션(집으로, 벽난로 불씨)의 순수 규칙. 화면 없이 단위 테스트할 수 있도록 분리했다.

import type { MissionDifficulty } from "./types";

/** 벽난로 불씨: 제한 시간(ms). */
export const HEARTH_DURATION_MS = 14000;
/** 불꽃이 초당 줄어드는 양(0~1). */
export const HEARTH_DECAY_PER_SEC = 0.1;

/** 한 번 불어 넣을 때 오르는 양. 실패가 쌓이거나 쉬운 모드면 조금 더 오른다. */
export function hearthTapGain(failures: number, difficulty: MissionDifficulty): number {
  const help = Math.min(Math.max(0, failures) + (difficulty === "easy" ? 2 : 0), 6);
  return 0.075 + 0.02 * help;
}

/** 시간이 흐른 만큼 불꽃을 줄인다. 아주 꺼지지는 않아서 한두 번 쉬어도 다시 살릴 수 있다. */
export function hearthDecay(level: number, dtMs: number): number {
  return Math.max(0, level - (HEARTH_DECAY_PER_SEC * dtMs) / 1000);
}

/** 불을 한 번 불어 넣는다. 1을 넘지 않는다. */
export function hearthBlow(level: number, gain: number): number {
  return Math.min(1, level + gain);
}

/** 집으로: 문 앞에서 세 걸음. 실패가 없는 연출 미션이다. */
export const HOMECOMING_STEPS = [
  { action: "문을 두드려요", narration: "똑똑. 집 안에서 발소리가 가까워져요." },
  { action: "문을 열어요", narration: "솜이가 문을 활짝 열고 반겨 줘요." },
  { action: "집으로 들어가요", narration: "따뜻한 불빛 속으로 한 걸음, 집에 도착했어요." },
] as const;

/** 지금 걸음 다음으로 가면 끝나는지. */
export function isLastHomecomingStep(step: number): boolean {
  return step >= HOMECOMING_STEPS.length - 1;
}
