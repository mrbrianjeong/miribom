import type { Rng } from "@/lib/game/rng";
import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy, timeStretch } from "./common";

/** T3 풍선 하강. 바람을 불어 넣어 높이를 지키며 지붕, 새, 굴뚝을 피해 광장에 내린다. a는 0(지면)..1(하늘). */
export type BKind = "roof" | "bird" | "chimney";
export type BObstacle = { id: number; t: number; lo: number; hi: number; kind: BKind };

export type BalloonCfg = {
  duration: number;
  obstacles: BObstacle[];
  windAmp: number;
  /** 연타 한 번에 오르는 속도. */
  pulse: number;
  /** 누르고 있는 동안의 상승 가속(쉬운 모드는 누르고 있기만 한다). */
  holdAccel: number;
  holdMode: boolean;
};

export const BALLOON_COUNT = 3;
export const BALLOON_HIT_WINDOW = 0.28;
const SINK = -0.12;
const RELAX = 2.5;
const INVULN = 1.2;
const MIN_OBSTACLES = 6;

export function balloonConfig(
  rng: Rng,
  failures: number,
  difficulty: MissionDifficulty,
  reducedMotion: boolean,
  holdMode = false,
): BalloonCfg {
  const easy = isEasy(difficulty);
  const stretch = timeStretch(reducedMotion);
  const duration = 42 * stretch;
  const count = Math.max(MIN_OBSTACLES, 12 - Math.floor(failures));
  const start = 4 * stretch;
  const spacing = (duration - 8 * stretch) / count;
  const obstacles: BObstacle[] = [];
  for (let i = 0; i < count; i += 1) {
    const roll = rng();
    const t = start + spacing * i;
    if (roll < 0.4) {
      obstacles.push({ id: i, t, lo: 0, hi: 0.3 + rng() * 0.2, kind: "roof" });
    } else if (roll < 0.75) {
      const c = 0.45 + rng() * 0.35;
      obstacles.push({ id: i, t, lo: c - 0.1, hi: c + 0.1, kind: "bird" });
    } else {
      obstacles.push({ id: i, t, lo: 0, hi: 0.22, kind: "chimney" });
    }
  }
  return {
    duration,
    obstacles,
    windAmp: easy ? 0.25 : 0.45,
    pulse: 0.12,
    holdAccel: 0.6,
    holdMode: easy || holdMode,
  };
}

export type BalloonState = {
  t: number;
  a: number;
  va: number;
  /** 좌우 흔들림 -1..1. 절댓값이 1에 닿으면 풍선 줄이 엉킨다. */
  sway: number;
  balloons: number;
  invuln: number;
  hits: number;
  resolved: number[];
  status: "playing" | "won" | "lost";
};

export function initBalloon(): BalloonState {
  return { t: 0, a: 0.8, va: SINK, sway: 0, balloons: BALLOON_COUNT, invuln: 0, hits: 0, resolved: [], status: "playing" };
}

/** 바람을 한 번 불어 넣는다(연타 방식). */
export function pulseBalloon(s: BalloonState, cfg: BalloonCfg): BalloonState {
  if (s.status !== "playing") return s;
  return { ...s, va: Math.min(0.5, s.va + cfg.pulse) };
}

export function windAt(t: number, amp: number): number {
  return amp * (Math.sin(0.8 * t + 0.6) + 0.4 * Math.sin(2.1 * t + 1.9));
}

function pop(s: BalloonState, sway = s.sway): BalloonState {
  const balloons = s.balloons - 1;
  return { ...s, sway, balloons, hits: s.hits + 1, invuln: INVULN, status: balloons <= 0 ? "lost" : s.status };
}

export function stepBalloon(
  s: BalloonState,
  input: { lift: boolean; dir: -1 | 0 | 1 },
  dt: number,
  cfg: BalloonCfg,
): BalloonState {
  if (s.status !== "playing") return s;
  const t = s.t + dt;
  let va = s.va + (SINK - s.va) * Math.min(1, RELAX * dt);
  if (input.lift) va += cfg.holdAccel * dt;
  va = clamp(va, -0.3, 0.5);
  const a = clamp(s.a + va * dt, 0, 1);
  let sway = (s.sway + (windAt(t, cfg.windAmp) + input.dir * 1.2) * dt) * (1 - 0.3 * dt);
  let next: BalloonState = { ...s, t, a, va: a <= 0 && va < 0 ? 0 : va, sway, invuln: Math.max(0, s.invuln - dt) };
  if (Math.abs(sway) >= 1) {
    sway = 0;
    next = next.invuln > 0 ? { ...next, sway } : pop(next, sway);
  }
  const resolved = [...next.resolved];
  for (const o of cfg.obstacles) {
    if (resolved.includes(o.id) || Math.abs(o.t - t) > BALLOON_HIT_WINDOW) continue;
    if (a >= o.lo && a <= o.hi) {
      resolved.push(o.id);
      if (next.invuln <= 0) next = pop(next);
    }
  }
  next = { ...next, resolved };
  if (next.status === "playing" && t >= cfg.duration && a <= 0.12) next = { ...next, status: "won" };
  return next;
}
