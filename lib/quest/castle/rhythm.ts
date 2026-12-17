import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy } from "./common";

/** M05 리듬 붓질(5F). 박자에 맞춰 누르는 붓질을 연속으로 성공하면 벽화가 완성된다. */
export type RhythmCfg = {
  need: number;
  lives: number;
  /** 박자 앞뒤로 인정하는 시간(초). */
  window: number;
  period0: number;
  periodMin: number;
  shrink: number;
};

export function rhythmConfig(failures: number, difficulty: MissionDifficulty): RhythmCfg {
  const easy = isEasy(difficulty);
  const slow = 1 + 0.07 * clamp(failures, 0, 5);
  return {
    need: 8,
    lives: 3,
    window: easy ? 0.28 : 0.18,
    period0: 1.1 * slow * (easy ? 1.15 : 1),
    periodMin: 0.8 * slow * (easy ? 1.15 : 1),
    shrink: 0.03,
  };
}

export type RhythmState = {
  t: number;
  beat: number;
  nextBeat: number;
  period: number;
  handled: boolean;
  lastPress: number;
  streak: number;
  misses: number;
  judged?: { kind: "hit" | "miss"; at: number };
  status: "playing" | "won" | "lost";
};

export function initRhythm(cfg: RhythmCfg): RhythmState {
  return {
    t: 0,
    beat: 0,
    nextBeat: 1.5,
    period: cfg.period0,
    handled: false,
    lastPress: -1,
    streak: 0,
    misses: 0,
    status: "playing",
  };
}

function miss(s: RhythmState, cfg: RhythmCfg): RhythmState {
  const misses = s.misses + 1;
  return { ...s, streak: 0, misses, judged: { kind: "miss", at: s.t }, status: misses >= cfg.lives ? "lost" : s.status };
}

export function pressRhythm(s: RhythmState, cfg: RhythmCfg): RhythmState {
  if (s.status !== "playing" || s.t - s.lastPress < 0.1) return s;
  const pressed = { ...s, lastPress: s.t };
  const off = Math.abs(s.t - s.nextBeat);
  if (!s.handled && off <= cfg.window) {
    const streak = s.streak + 1;
    return {
      ...pressed,
      handled: true,
      streak,
      judged: { kind: "hit", at: s.t },
      status: streak >= cfg.need ? "won" : "playing",
    };
  }
  return miss(pressed, cfg);
}

export function stepRhythm(s: RhythmState, dt: number, cfg: RhythmCfg): RhythmState {
  if (s.status !== "playing") return s;
  let next: RhythmState = { ...s, t: s.t + dt };
  if (next.t > next.nextBeat + cfg.window) {
    if (!next.handled) next = miss(next, cfg);
    const period = Math.max(cfg.periodMin, next.period - cfg.shrink);
    next = { ...next, beat: next.beat + 1, handled: false, period, nextBeat: next.nextBeat + period };
  }
  return next;
}
