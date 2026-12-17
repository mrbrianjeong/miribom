import type { MissionDifficulty } from "@/lib/quest/types";

/** 쉬운 모드는 처음부터 2번 실패한 것과 같은 난이도에서 시작한다(시나리오 §3.1). */
export const EASY_BONUS_FAILS = 2;
/** 움직임 줄이기를 켜면 시간 압박이 큰 미션의 시간을 이만큼 늘린다. */
export const REDUCED_TIME_SCALE = 1.5;

export function isEasy(difficulty: MissionDifficulty): boolean {
  return difficulty === "easy";
}

/** 실패 횟수에 쉬운 모드 보정을 더한 값. 미션마다 이 값으로 난이도를 낮춘다. */
export function effectiveFails(failures: number, difficulty: MissionDifficulty): number {
  return Math.max(0, Math.floor(failures)) + (isEasy(difficulty) ? EASY_BONUS_FAILS : 0);
}

export function timeStretch(reducedMotion: boolean): number {
  return reducedMotion ? REDUCED_TIME_SCALE : 1;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export type { Rng } from "@/lib/game/rng";

export type Dir4 = "left" | "right" | "up" | "down";

/** 점 목록에서 from 기준 dir 방향으로 가장 가까운 점의 번호. 그쪽에 점이 없으면 from 그대로. */
export function nearestInDirection(points: readonly { x: number; y: number }[], from: number, dir: Dir4): number {
  const o = points[from];
  let best = from;
  let bestScore = Infinity;
  points.forEach((p, i) => {
    if (i === from) return;
    const dx = p.x - o.x;
    const dy = p.y - o.y;
    const along = dir === "left" ? -dx : dir === "right" ? dx : dir === "up" ? -dy : dy;
    const across = dir === "left" || dir === "right" ? dy : dx;
    if (along <= 0.01) return;
    const score = Math.hypot(along, across * 2);
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}
