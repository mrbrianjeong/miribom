import type { Rng } from "./rng";

/** 벚꽃길 날기 (Flappy style). The world is 100 units tall and `W` units wide, whatever the screen shape. */
export const WORLD_H = 100;
export const PIPE_W = 11;
export const BIRD_R = 3.6;
export const BIRD_X_RATIO = 0.28;
const GRAVITY = 175;
const FLAP_VY = -56;
const SPEED = 30;
const PIPE_SPACING = 54;

export type Pipe = { x: number; gapY: number; passed: boolean };
export type FlappyState = {
  y: number;
  vy: number;
  pipes: Pipe[];
  score: number;
  nextPipeIn: number;
  done: "win" | "lose" | null;
};

/** Pipes to pass. Fewer after failed tries. */
export function flappyTarget(failed: number): number {
  return Math.max(3, 5 - Math.floor(failed / 2));
}

/** Gap height in units. Wider after failed tries. */
export function flappyGap(failed: number): number {
  return Math.min(42, 31 + failed * 2);
}

export function initFlappy(): FlappyState {
  return { y: 50, vy: 0, pipes: [], score: 0, nextPipeIn: 18, done: null };
}

export function flap(s: FlappyState): FlappyState {
  return s.done ? s : { ...s, vy: FLAP_VY };
}

export function stepFlappy(s: FlappyState, dt: number, W: number, failed: number, rng: Rng): FlappyState {
  if (s.done) return s;
  const gap = flappyGap(failed);
  const birdX = W * BIRD_X_RATIO;
  const vy = s.vy + GRAVITY * dt;
  const y = s.y + vy * dt;
  let nextPipeIn = s.nextPipeIn - SPEED * dt;
  let pipes = s.pipes.map((p) => ({ ...p, x: p.x - SPEED * dt }));
  if (nextPipeIn <= 0) {
    const margin = gap / 2 + 12;
    pipes.push({ x: W + PIPE_W, gapY: margin + rng() * (WORLD_H - 2 * margin), passed: false });
    nextPipeIn = PIPE_SPACING;
  }
  pipes = pipes.filter((p) => p.x > -PIPE_W - 2);
  let score = s.score;
  let done: FlappyState["done"] = null;
  for (const p of pipes) {
    if (!p.passed && p.x + PIPE_W < birdX - BIRD_R) {
      p.passed = true;
      score += 1;
    }
    const overlapsX = birdX + BIRD_R > p.x && birdX - BIRD_R < p.x + PIPE_W;
    if (overlapsX && (y - BIRD_R < p.gapY - gap / 2 || y + BIRD_R > p.gapY + gap / 2)) done = "lose";
  }
  if (y - BIRD_R < 0 || y + BIRD_R > WORLD_H) done = "lose";
  if (!done && score >= flappyTarget(failed)) done = "win";
  return { y, vy, pipes, score, nextPipeIn, done };
}
