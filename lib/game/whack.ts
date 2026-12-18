import type { Rng } from "./rng";

/** 두더지 잡기: tap the sheep when it pops up, leave the dark clouds alone. */
export const HOLES = 9;
export const WHACK_SECONDS = 25;

export type HoleKind = "none" | "sheep" | "cloud" | "hit" | "oops";
export type Hole = { kind: HoleKind; until: number };
export type WhackState = {
  holes: Hole[];
  score: number;
  t: number;
  spawnIn: number;
  done: "win" | "lose" | null;
};

export function whackTarget(failed: number): number {
  return Math.max(8, 12 - failed * 2);
}

export function initWhack(): WhackState {
  return { holes: Array.from({ length: HOLES }, () => ({ kind: "none" as HoleKind, until: 0 })), score: 0, t: 0, spawnIn: 0.4, done: null };
}

export function timeLeft(s: WhackState): number {
  return Math.max(0, WHACK_SECONDS - s.t);
}

export function stepWhack(s: WhackState, dt: number, failed: number, rng: Rng): WhackState {
  if (s.done) return s;
  const t = s.t + dt;
  const holes = s.holes.map((h) => (h.kind !== "none" && t >= h.until ? { kind: "none" as HoleKind, until: 0 } : h));
  let spawnIn = s.spawnIn - dt;
  if (spawnIn <= 0) {
    const free = holes.map((h, i) => (h.kind === "none" ? i : -1)).filter((i) => i >= 0);
    if (free.length > 0) {
      const i = free[Math.min(free.length - 1, Math.floor(rng() * free.length))];
      const up = Math.max(0.65, 1.05 - s.score * 0.03 + failed * 0.08);
      holes[i] = { kind: rng() < 0.2 ? "cloud" : "sheep", until: t + up };
    }
    spawnIn = Math.max(0.35, 0.7 - s.score * 0.02);
  }
  const done = s.score >= whackTarget(failed) ? "win" : t >= WHACK_SECONDS ? "lose" : null;
  return { ...s, t, holes, spawnIn, done };
}

/** Tap on hole `i`. */
export function whackHit(s: WhackState, i: number): WhackState {
  if (s.done) return s;
  const h = s.holes[i];
  if (h.kind !== "sheep" && h.kind !== "cloud") return s;
  const holes = s.holes.slice();
  if (h.kind === "sheep") {
    holes[i] = { kind: "hit", until: s.t + 0.3 };
    return { ...s, holes, score: s.score + 1 };
  }
  holes[i] = { kind: "oops", until: s.t + 0.4 };
  return { ...s, holes, score: Math.max(0, s.score - 1) };
}
