import type { Rng } from "@/lib/game/rng";
import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy, timeStretch } from "./common";

/** M04 얼음 춤(4F). 누르는 동안 걷고, 샹들리에가 켜진(freeze) 동안은 멈춰야 한다. */
export type FreezePhase = "go" | "warn" | "freeze";

export type FreezeCfg = {
  /** 1초에 걷는 거리(0..1). */
  speed: number;
  warnSeconds: number;
  goMin: number;
  goMax: number;
  freezeMin: number;
  freezeMax: number;
  /** 불빛이 켜진 뒤 이 시간까지는 움직임을 봐준다. */
  grace: number;
};

export function freezeConfig(failures: number, difficulty: MissionDifficulty, reducedMotion: boolean): FreezeCfg {
  const warn = (0.8 + 0.2 * clamp(failures, 0, 5)) * (isEasy(difficulty) ? 2 : 1) * timeStretch(reducedMotion);
  return { speed: 0.11, warnSeconds: warn, goMin: 1.2, goMax: 2.8, freezeMin: 0.9, freezeMax: 1.6, grace: 0.15 };
}

export type FreezeState = {
  pos: number;
  phase: FreezePhase;
  left: number;
  /** 불빛이 켜진 뒤 연속으로 누른 시간. */
  moving: number;
  /** 들킨 횟수. 늘어날 때마다 실패 1회로 센다. */
  caught: number;
  status: "playing" | "won";
};

function between(rng: Rng, lo: number, hi: number): number {
  return lo + rng() * (hi - lo);
}

export function initFreeze(rng: Rng, cfg: FreezeCfg): FreezeState {
  return { pos: 0, phase: "go", left: between(rng, cfg.goMin, cfg.goMax), moving: 0, caught: 0, status: "playing" };
}

export function stepFreeze(s: FreezeState, holding: boolean, dt: number, rng: Rng, cfg: FreezeCfg): FreezeState {
  if (s.status !== "playing") return s;
  let { phase, left, moving, caught } = s;
  let pos = s.pos;
  if (phase !== "freeze" && holding) pos = Math.min(1, pos + cfg.speed * dt);
  if (phase === "freeze") moving = holding ? moving + dt : 0;
  left -= dt;
  if (left <= 0) {
    if (phase === "go") {
      phase = "warn";
      left = cfg.warnSeconds;
    } else if (phase === "warn") {
      phase = "freeze";
      left = between(rng, cfg.freezeMin, cfg.freezeMax);
      moving = 0;
    } else {
      phase = "go";
      left = between(rng, cfg.goMin, cfg.goMax);
      moving = 0;
    }
  }
  if (phase === "freeze" && moving > cfg.grace) {
    // 들키면 걸어온 길의 절반으로 돌아간다.
    caught += 1;
    pos *= 0.5;
    phase = "go";
    left = between(rng, cfg.goMin, cfg.goMax);
    moving = 0;
  }
  return { pos, phase, left, moving, caught, status: pos >= 1 ? "won" : "playing" };
}
