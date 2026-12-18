import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy } from "./common";

/** M06B 먼 렌즈(6F 선택): 하늘에서 천천히 떠도는 먼 별을 렌즈 가운데에 두고 초점을 맞춘다. 좌표는 0..1. */
export type LensCfg = { radius: number; focusSeconds: number; timeLimit: number; drift: number; lensSpeed: number };

export function lensConfig(failures: number, difficulty: MissionDifficulty): LensCfg {
  const easy = isEasy(difficulty);
  return {
    radius: 0.1 + 0.015 * clamp(failures, 0, 5) + (easy ? 0.04 : 0),
    focusSeconds: easy ? 1.2 : 1.8,
    timeLimit: 50,
    drift: easy ? 0.6 : 1,
    lensSpeed: 0.5,
  };
}

export type LensState = { t: number; x: number; y: number; focus: number; status: "playing" | "won" | "lost" };

export function initLens(): LensState {
  return { t: 0, x: 0.5, y: 0.5, focus: 0, status: "playing" };
}

/** 별의 위치. 느린 리사주 곡선이라 항상 같은 길을 돈다. */
export function starAt(t: number, drift: number): { x: number; y: number } {
  return { x: 0.5 + 0.32 * Math.sin(0.35 * drift * t + 0.8), y: 0.45 + 0.26 * Math.sin(0.53 * drift * t) };
}

export function stepLens(s: LensState, input: { dx: number; dy: number; focusing: boolean }, dt: number, cfg: LensCfg): LensState {
  if (s.status !== "playing") return s;
  const t = s.t + dt;
  const x = clamp(s.x + input.dx * cfg.lensSpeed * dt, 0, 1);
  const y = clamp(s.y + input.dy * cfg.lensSpeed * dt, 0, 1);
  const star = starAt(t, cfg.drift);
  const on = Math.hypot(star.x - x, star.y - y) <= cfg.radius;
  const focus = clamp(s.focus + (input.focusing && on ? dt / cfg.focusSeconds : -dt / (cfg.focusSeconds * 1.5)), 0, 1);
  return { t, x, y, focus, status: focus >= 1 ? "won" : t >= cfg.timeLimit ? "lost" : "playing" };
}
