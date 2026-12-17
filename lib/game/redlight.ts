import { type Rng } from "./rng";

/** 무궁화 꽃이 피었습니다: hold to run while it is green, let go the moment it turns red. */
export type Light = "green" | "chant" | "red";

export type RedLightState = {
  /** Distance covered, 0..1. */
  pos: number;
  light: Light;
  /** Seconds left in the current light. */
  timer: number;
  /** Seconds the player moved while red (a short grace is allowed for the release). */
  redMoved: number;
  done: "win" | "lose" | null;
};

export const RUN_SPEED = 0.16; // distance per second while holding
export const RED_GRACE = 0.35;

function greenSeconds(rng: Rng, failedTries: number): number {
  return 1.6 + rng() * 1.4 + Math.min(1, failedTries * 0.2);
}

export function startRedLight(rng: Rng, failedTries: number): RedLightState {
  return { pos: 0, light: "green", timer: greenSeconds(rng, failedTries), redMoved: 0, done: null };
}

/** Red lasts about a second; before it, a short "chant" warns the light is about to turn. */
export function stepRedLight(s: RedLightState, dt: number, holding: boolean, rng: Rng, failedTries: number): RedLightState {
  if (s.done) return s;
  let { pos, light, timer, redMoved } = s;
  if (holding && light !== "red") pos = Math.min(1, pos + RUN_SPEED * dt);
  if (holding && light === "red") redMoved += dt;
  timer -= dt;
  if (timer <= 0) {
    if (light === "green") {
      light = "chant";
      timer = 0.7;
    } else if (light === "chant") {
      light = "red";
      timer = 0.9 + rng() * 0.6;
      redMoved = 0;
    } else {
      light = "green";
      timer = greenSeconds(rng, failedTries);
    }
  }
  const done = redMoved > RED_GRACE ? "lose" : pos >= 1 ? "win" : null;
  return { pos, light, timer, redMoved, done };
}
