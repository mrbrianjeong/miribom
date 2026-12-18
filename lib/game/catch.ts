import type { Rng } from "./rng";

/** 별 받기 (catch the falling gems, dodge the dark clouds). 100 units tall, `W` wide. */
export const CATCH_H = 100;
export const BASKET_W = 17;
/** The basket rides on the player's head; the feet stand at the bottom edge. */
export const BASKET_Y = 68;
export const JUMP_V = 72;
export const JUMP_G = 230;
export const MOVE_SPEED = 80;
export const FOLLOW_SPEED = 170;

export type Item = { id: number; x: number; y: number; vy: number; kind: "gem" | "cloud"; gem: number };
export type CatchState = {
  x: number;
  items: Item[];
  score: number;
  lives: number;
  /** Height of the jump above the ground, in units. The basket rises with it. */
  lift: number;
  liftV: number;
  spawnIn: number;
  nextId: number;
  /** Increments on each catch, for a sparkle in the view. */
  lastCatch: { kind: "gem" | "cloud"; x: number; at: number } | null;
  t: number;
  done: "win" | "lose" | null;
};
export type CatchInput = { targetX: number | null; dir: -1 | 0 | 1; jump?: boolean };

export function catchTarget(failed: number): number {
  return Math.max(7, 10 - Math.floor(failed / 1));
}

export function initCatch(W: number): CatchState {
  return { x: W / 2, items: [], score: 0, lives: 3, lift: 0, liftV: 0, spawnIn: 0.5, nextId: 1, lastCatch: null, t: 0, done: null };
}

export function stepCatch(s: CatchState, dt: number, W: number, input: CatchInput, failed: number, rng: Rng): CatchState {
  if (s.done) return s;
  const half = BASKET_W / 2;
  let x = s.x;
  if (input.dir !== 0) x += input.dir * MOVE_SPEED * dt;
  else if (input.targetX !== null) {
    const d = input.targetX - x;
    const step = FOLLOW_SPEED * dt;
    x += Math.abs(d) <= step ? d : Math.sign(d) * step;
  }
  x = Math.max(half, Math.min(W - half, x));

  // Jump: hop to meet items higher up, but you cannot change course in the air only by tapping again.
  let liftV = s.liftV;
  let lift = s.lift;
  if (input.jump && lift === 0 && liftV === 0) liftV = JUMP_V;
  if (liftV !== 0 || lift > 0) {
    liftV -= JUMP_G * dt;
    lift += liftV * dt;
    if (lift <= 0) {
      lift = 0;
      liftV = 0;
    }
  }
  const basketY = BASKET_Y - lift;

  let items = s.items;
  let spawnIn = s.spawnIn - dt;
  let nextId = s.nextId;
  if (spawnIn <= 0) {
    const cloudP = Math.max(0.15, 0.3 - failed * 0.04);
    items = [
      ...items,
      {
        id: nextId,
        x: 6 + rng() * (W - 12),
        y: -4,
        vy: Math.min(46, 26 + s.score * 1.6),
        kind: rng() < cloudP ? "cloud" : "gem",
        gem: Math.floor(rng() * 5),
      },
    ];
    nextId += 1;
    spawnIn = Math.max(0.45, 0.8 - s.score * 0.025);
  }
  let score = s.score;
  let lives = s.lives;
  let lastCatch = s.lastCatch;
  const t = s.t + dt;
  const kept: Item[] = [];
  for (const it of items) {
    const y = it.y + it.vy * dt;
    const inBasket = y >= basketY - 5 && y <= basketY + 5 && Math.abs(it.x - x) <= half + 2;
    if (inBasket) {
      if (it.kind === "gem") score += 1;
      else lives -= 1;
      lastCatch = { kind: it.kind, x: it.x, at: t };
    } else if (y < CATCH_H + 6) kept.push({ ...it, y });
  }
  const done = score >= catchTarget(failed) ? "win" : lives <= 0 ? "lose" : null;
  return { x, items: kept, score, lives, lift, liftV, spawnIn, nextId, lastCatch, t, done };
}
