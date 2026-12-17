import type { Rng } from "@/lib/game/rng";
import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy, timeStretch } from "./common";

/** M03B 금고 열기(3F 선택): 도는 바늘이 표시된 호 안에 있을 때 눌러 다이얼 3칸을 맞춘다. 위치는 한 바퀴를 0..1로 본다. */
export const VAULT_TUMBLERS = 3;

export type VaultCfg = { turnsPerSecond: number; width: number; lives: number };

export function vaultConfig(failures: number, difficulty: MissionDifficulty, reducedMotion: boolean): VaultCfg {
  const easy = isEasy(difficulty);
  return {
    turnsPerSecond: (easy ? 0.22 : 0.32) / timeStretch(reducedMotion),
    width: 0.12 + 0.02 * clamp(failures, 0, 4) + (easy ? 0.05 : 0),
    lives: easy ? 5 : 4,
  };
}

export type VaultState = {
  opened: number;
  misses: number;
  needle: number;
  dir: 1 | -1;
  /** 이번 칸의 목표 호 가운데(0..1). */
  target: number;
  status: "playing" | "won" | "lost";
  last?: "hit" | "miss";
};

export function initVault(rng: Rng): VaultState {
  return { opened: 0, misses: 0, needle: 0, dir: 1, target: 0.25 + rng() * 0.5, status: "playing" };
}

/** 두 위치 사이의 거리(원 위, 0..0.5). */
export function arcDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 1;
  return Math.min(d, 1 - d);
}

export function stepVault(s: VaultState, dt: number, cfg: VaultCfg): VaultState {
  if (s.status !== "playing") return s;
  const needle = (((s.needle + s.dir * cfg.turnsPerSecond * dt) % 1) + 1) % 1;
  return { ...s, needle };
}

export function pressVault(s: VaultState, rng: Rng, cfg: VaultCfg): VaultState {
  if (s.status !== "playing") return s;
  const hit = arcDistance(s.needle, s.target) <= cfg.width / 2;
  if (hit) {
    const opened = s.opened + 1;
    return { ...s, opened, last: "hit", dir: s.dir === 1 ? -1 : 1, target: rng(), status: opened >= VAULT_TUMBLERS ? "won" : "playing" };
  }
  const misses = s.misses + 1;
  return { ...s, misses, last: "miss", status: misses >= cfg.lives ? "lost" : "playing" };
}
