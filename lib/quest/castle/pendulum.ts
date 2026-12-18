import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy, timeStretch } from "./common";

/** M05B 거꾸로 비계(5F 선택): 거꾸로 매달린 붓이 흔들린다. 좌우로 균형을 잡아 정해진 시간 동안 떨어뜨리지 않는다. */
export type PendulumCfg = { duration: number; wind: number; push: number; unstable: number };

export function pendulumConfig(failures: number, difficulty: MissionDifficulty, reducedMotion: boolean): PendulumCfg {
  const easy = isEasy(difficulty);
  return {
    duration: 12 * timeStretch(reducedMotion),
    wind: (easy ? 0.35 : 0.6) * (1 - 0.08 * clamp(failures, 0, 5)),
    push: 3,
    unstable: easy ? 0.6 : 0.9,
  };
}

export type PendulumState = { t: number; angle: number; omega: number; status: "playing" | "won" | "lost" };

export function initPendulum(): PendulumState {
  return { t: 0, angle: 0.1, omega: 0, status: "playing" };
}

export function windOf(t: number, amp: number): number {
  return amp * (Math.sin(1.3 * t + 0.4) + 0.6 * Math.sin(3.1 * t + 1.1));
}

/** control은 -1(왼쪽으로 받치기)..1(오른쪽으로 받치기). angle이 ±1을 넘으면 붓이 떨어진다. */
export function stepPendulum(s: PendulumState, control: number, dt: number, cfg: PendulumCfg): PendulumState {
  if (s.status !== "playing") return s;
  const t = s.t + dt;
  const u = clamp(control, -1, 1);
  let omega = s.omega + (cfg.unstable * s.angle + windOf(t, cfg.wind) - cfg.push * u) * dt;
  omega *= 1 - 0.8 * dt;
  const angle = s.angle + omega * dt;
  if (Math.abs(angle) >= 1) return { t, angle: clamp(angle, -1, 1), omega, status: "lost" };
  return { t, angle, omega, status: t >= cfg.duration ? "won" : "playing" };
}
