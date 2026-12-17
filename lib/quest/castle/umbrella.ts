import type { Rng } from "@/lib/game/rng";
import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy } from "./common";

/** T2 우산 낙하. 누르는 동안 우산이 펼쳐지고, 기류를 타며 착지 표식에 내려온다. y는 0(옥상)..1(지면). */
export type UZone = { y0: number; y1: number; kind: "updraft" | "turbulence"; x: number; w: number };

export type UmbrellaCfg = {
  zones: UZone[];
  targetX: number;
  halfW: number;
  maxLandSpeed: number;
  /** 쉬운 모드: 지면 가까이에서 저절로 펼쳐진다. */
  autoBrake: boolean;
};

export const UMBRELLA_SPEED = { open: 0.024, closed: 0.07, updraft: 0.008, turbulence: 0.03 };

export function umbrellaConfig(rng: Rng, failures: number, difficulty: MissionDifficulty): UmbrellaCfg {
  const easy = isEasy(difficulty);
  const count = easy ? 4 : 5 + (failures > 0 ? 0 : 1);
  const top = 0.08;
  const bottom = 0.78;
  const slot = (bottom - top) / count;
  const zones: UZone[] = [];
  for (let i = 0; i < count; i += 1) {
    const kind = i % 2 === 0 ? "updraft" : "turbulence";
    zones.push({
      y0: top + slot * i + slot * 0.1,
      y1: top + slot * (i + 1) - slot * 0.1,
      kind,
      x: 0.2 + rng() * 0.6,
      w: kind === "updraft" ? 0.28 : 1,
    });
  }
  return {
    zones,
    targetX: 0.2 + rng() * 0.6,
    halfW: 0.1 + 0.02 * clamp(failures, 0, 5) + (easy ? 0.04 : 0),
    maxLandSpeed: 0.04,
    autoBrake: easy,
  };
}

export type UmbrellaState = {
  t: number;
  y: number;
  x: number;
  v: number;
  open: boolean;
  zone: UZone | null;
  status: "playing" | "won" | "lost";
  reason?: "offTarget" | "tooFast";
};

export function initUmbrella(): UmbrellaState {
  return { t: 0, y: 0, x: 0.5, v: UMBRELLA_SPEED.closed, open: false, zone: null, status: "playing" };
}

export function activeZone(cfg: UmbrellaCfg, y: number, x: number): UZone | null {
  for (const z of cfg.zones) {
    if (y < z.y0 || y > z.y1) continue;
    if (z.kind === "turbulence" || Math.abs(x - z.x) <= z.w / 2) return z;
  }
  return null;
}

export function stepUmbrella(s: UmbrellaState, input: { open: boolean; dir: -1 | 0 | 1 }, dt: number, cfg: UmbrellaCfg): UmbrellaState {
  if (s.status !== "playing") return s;
  const t = s.t + dt;
  const open = input.open || (cfg.autoBrake && s.y > 0.9);
  const zone = activeZone(cfg, s.y, s.x);
  let v: number = open ? UMBRELLA_SPEED.open : UMBRELLA_SPEED.closed;
  let x = s.x + input.dir * (open ? 0.22 : 0.5) * dt;
  if (open) {
    x += 0.05 * Math.sin(s.y * 11 + 1) * dt * 4;
    if (zone?.kind === "updraft") v = UMBRELLA_SPEED.updraft;
    if (zone?.kind === "turbulence") {
      v = UMBRELLA_SPEED.turbulence;
      x += 0.3 * Math.sin(t * 9) * dt;
    }
  }
  x = clamp(x, 0.04, 0.96);
  const y = s.y + v * dt;
  if (y < 1) return { ...s, t, y, x, v, open, zone };
  const onTarget = Math.abs(x - cfg.targetX) <= cfg.halfW;
  const slowEnough = v <= cfg.maxLandSpeed;
  return {
    ...s,
    t,
    y: 1,
    x,
    v,
    open,
    zone,
    status: onTarget && slowEnough ? "won" : "lost",
    reason: !slowEnough ? "tooFast" : !onTarget ? "offTarget" : undefined,
  };
}
