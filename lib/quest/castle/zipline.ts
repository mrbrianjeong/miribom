import type { Rng } from "@/lib/game/rng";
import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy, lerp, timeStretch } from "./common";

/** T1 집라인 활강. 줄 위 3개 레인을 옮겨 다니며 장애물을 피해 끝까지 간다. */
export type ZKind = "bird" | "flag" | "gem";
export type ZObstacle = { id: number; t: number; lane: number; kind: ZKind };

export const ZIP_LANES = 3;
/** 레인 하나를 옮기는 데 걸리는 시간(초). */
export const ZIP_LANE_SECONDS = 0.2;
const HIT_WINDOW = 0.12;
const INVULN = 1;

export type ZipCfg = {
  duration: number;
  hearts: number;
  /** 새가 지나가기 전에 위치를 미리 보여 주는 시간(초). */
  warn: number;
  obstacles: ZObstacle[];
};

export function zipConfig(rng: Rng, failures: number, difficulty: MissionDifficulty, reducedMotion: boolean): ZipCfg {
  const stretch = timeStretch(reducedMotion);
  const easy = isEasy(difficulty);
  const duration = 40 * stretch;
  const extra = 0.1 * clamp(failures, 0, 3);
  const obstacles: ZObstacle[] = [];
  let t = 2.5 * stretch;
  let id = 0;
  while (t < duration - 1.5) {
    const progress = t / duration;
    const gap = (lerp(1.4, 0.9, progress) + extra) * stretch;
    const roll = rng();
    if (roll < 0.25) {
      obstacles.push({ id: id++, t, lane: Math.floor(rng() * ZIP_LANES), kind: "gem" });
    } else {
      const kind: ZKind = rng() < 0.6 ? "bird" : "flag";
      const first = Math.floor(rng() * ZIP_LANES);
      obstacles.push({ id: id++, t, lane: first, kind });
      // 가끔 두 레인을 막되 반드시 한 레인은 비워 둔다.
      if (progress > 0.3 && rng() < 0.3) {
        const second = (first + 1 + Math.floor(rng() * 2)) % ZIP_LANES;
        obstacles.push({ id: id++, t, lane: second, kind });
      }
    }
    t += gap;
  }
  return { duration, hearts: easy ? 5 : 3, warn: (easy ? 0.8 * 1.5 : 0.8) * stretch, obstacles };
}

export type ZipState = {
  t: number;
  lane: number;
  /** 화면상 위치(레인 번호, 소수). */
  x: number;
  hearts: number;
  invuln: number;
  gems: number;
  resolved: number[];
  hits: number;
  status: "playing" | "won" | "lost";
};

export function initZip(cfg: ZipCfg): ZipState {
  return { t: 0, lane: 1, x: 1, hearts: cfg.hearts, invuln: 0, gems: 0, resolved: [], hits: 0, status: "playing" };
}

export function moveLane(s: ZipState, dir: -1 | 1): ZipState {
  return { ...s, lane: clamp(s.lane + dir, 0, ZIP_LANES - 1) };
}

export function setLane(s: ZipState, lane: number): ZipState {
  return { ...s, lane: clamp(Math.round(lane), 0, ZIP_LANES - 1) };
}

export function stepZip(s: ZipState, dt: number, cfg: ZipCfg): ZipState {
  if (s.status !== "playing") return s;
  const t = s.t + dt;
  const travel = dt / ZIP_LANE_SECONDS;
  const x = s.x < s.lane ? Math.min(s.lane, s.x + travel) : Math.max(s.lane, s.x - travel);
  let { hearts, gems, hits } = s;
  let invuln = Math.max(0, s.invuln - dt);
  const resolved = [...s.resolved];
  for (const o of cfg.obstacles) {
    if (resolved.includes(o.id) || Math.abs(o.t - t) > HIT_WINDOW) continue;
    const close = Math.abs(x - o.lane) < 0.55;
    if (!close) continue;
    resolved.push(o.id);
    if (o.kind === "gem") gems += 1;
    else if (invuln <= 0) {
      hearts -= 1;
      hits += 1;
      invuln = INVULN;
    }
  }
  const status = hearts <= 0 ? "lost" : t >= cfg.duration ? "won" : "playing";
  return { ...s, t, x, hearts, invuln, gems, resolved, hits, status };
}
