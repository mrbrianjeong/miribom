import type { Rng } from "@/lib/game/rng";
import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy } from "./common";

/** M03 저울 맞추기(3F). 금화를 쌓는 동안 게이지가 오르고, 놓은 높이가 표시 구간 안이면 성공. */
export const SCALE_NEED_HITS = 3;
const BASE_WIDTHS = [0.2, 0.14, 0.1];

export type ScaleCfg = { widths: number[]; fillSeconds: number };

export function scaleConfig(failures: number, difficulty: MissionDifficulty): ScaleCfg {
  const extra = 0.02 * clamp(failures, 0, 5);
  return {
    widths: BASE_WIDTHS.map((w) => w + extra),
    fillSeconds: isEasy(difficulty) ? 2.8 : 1.8,
  };
}

export type ScaleState = {
  hits: number;
  /** 이번 판에서 구간 밖에 놓은 횟수. 늘어날 때마다 실패 1회로 센다. */
  misses: number;
  level: number;
  phase: "idle" | "filling" | "result";
  zone: { lo: number; hi: number };
  lastResult?: "hit" | "miss";
  status: "playing" | "won";
};

export function newZone(rng: Rng, width: number): { lo: number; hi: number } {
  const lo = 0.35 + rng() * (0.95 - width - 0.35);
  return { lo, hi: lo + width };
}

export function initScale(rng: Rng, cfg: ScaleCfg): ScaleState {
  return { hits: 0, misses: 0, level: 0, phase: "idle", zone: newZone(rng, cfg.widths[0]), status: "playing" };
}

export function startFill(s: ScaleState): ScaleState {
  if (s.phase !== "idle" || s.status !== "playing") return s;
  return { ...s, phase: "filling", level: 0 };
}

function judge(s: ScaleState, level: number): ScaleState {
  const ok = level >= s.zone.lo && level <= s.zone.hi;
  const hits = s.hits + (ok ? 1 : 0);
  return {
    ...s,
    level,
    hits,
    misses: s.misses + (ok ? 0 : 1),
    phase: "result",
    lastResult: ok ? "hit" : "miss",
    status: hits >= SCALE_NEED_HITS ? "won" : "playing",
  };
}

export function releaseFill(s: ScaleState): ScaleState {
  return s.phase === "filling" ? judge(s, s.level) : s;
}

export function stepScale(s: ScaleState, dt: number, cfg: ScaleCfg): ScaleState {
  if (s.phase !== "filling") return s;
  const level = s.level + dt / cfg.fillSeconds;
  // 끝까지 차면 저절로 놓아 넘친 것으로 본다.
  return level >= 1 ? judge(s, 1) : { ...s, level };
}

/** 결과를 보여 준 뒤 다음 시도를 준비한다. 구간 폭은 성공한 횟수에 맞춰 좁아진다. */
export function nextScaleAttempt(s: ScaleState, rng: Rng, cfg: ScaleCfg): ScaleState {
  if (s.phase !== "result" || s.status !== "playing") return s;
  const width = cfg.widths[Math.min(s.hits, cfg.widths.length - 1)];
  return { ...s, level: 0, phase: "idle", zone: newZone(rng, width) };
}

/** 쉬운 모드의 소리·진동 신호: 목표 구간 바로 아래(0.1)부터 구간 안까지. */
export function nearZone(s: ScaleState): boolean {
  return s.phase === "filling" && s.level >= s.zone.lo - 0.1 && s.level <= s.zone.hi;
}
