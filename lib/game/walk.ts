// First-person walking on a tile map. Pure functions: the view only draws the state.
// Coordinates are meters. x grows east, z grows south. yaw 0 faces north (-z) and a
// positive yaw turns left, which is how three.js rotates a camera around Y.

export const TILE = 1.4;
export const WALK_SPEED = 3.5; // 2.5 tiles per second
export const RUN_SPEED = 5.6; // 4 tiles per second
export const ACCEL_S = 0.15;
export const DECEL_S = 0.1;
export const TURN_RATE = (120 * Math.PI) / 180;
export const PLAYER_R = 0.32;
export const REACH = 2 * TILE;
/** How far off the view center a hotspot may be and still count as "looked at". */
export const LOOK_CONE = (50 * Math.PI) / 180;

export type WalkMap = readonly string[];

export type WalkState = {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  vx: number;
  vz: number;
  /** Distance walked, drives the head bob. */
  stride: number;
};

export type WalkInput = {
  /** -1 back .. 1 forward, in the viewing direction. */
  forward: number;
  /** -1 left .. 1 right. */
  strafe: number;
  /** -1 turn right .. 1 turn left (keyboard turning). */
  turn: number;
  run: boolean;
  /** Multiplier for the "slow walk" setting. */
  speedScale?: number;
};

export type HotspotKind = "guide" | "mission" | "bonus" | "stairs-up" | "stairs-down" | "door";
export type Hotspot = { id: string; kind: HotspotKind; x: number; z: number; label: string };

export const rows = (map: WalkMap) => map.length;
export const cols = (map: WalkMap) => map.reduce((m, r) => Math.max(m, r.length), 0);

/** True when tile (col,row) blocks the player. Outside the map counts as wall. */
export function isWall(map: WalkMap, col: number, row: number): boolean {
  const ch = map[row]?.[col];
  return ch === undefined || ch === "#";
}

/** Center of tile (col,row) in meters. */
export function tileCenter(col: number, row: number): { x: number; z: number } {
  return { x: (col + 0.5) * TILE, z: (row + 0.5) * TILE };
}

/** The tile whose character is `ch`, or null. */
export function findTile(map: WalkMap, ch: string): { col: number; row: number } | null {
  for (let row = 0; row < map.length; row += 1) {
    const col = map[row].indexOf(ch);
    if (col >= 0) return { col, row };
  }
  return null;
}

/** Does a circle at (x,z) overlap a wall tile? */
export function blocked(map: WalkMap, x: number, z: number, r = PLAYER_R): boolean {
  const c0 = Math.floor((x - r) / TILE);
  const c1 = Math.floor((x + r) / TILE);
  const r0 = Math.floor((z - r) / TILE);
  const r1 = Math.floor((z + r) / TILE);
  for (let row = r0; row <= r1; row += 1) {
    for (let col = c0; col <= c1; col += 1) {
      if (!isWall(map, col, row)) continue;
      const nx = Math.min(Math.max(x, col * TILE), (col + 1) * TILE);
      const nz = Math.min(Math.max(z, row * TILE), (row + 1) * TILE);
      if ((x - nx) ** 2 + (z - nz) ** 2 < r * r) return true;
    }
  }
  return false;
}

export function initWalk(x: number, z: number, yaw = 0): WalkState {
  return { x, z, yaw, pitch: 0, vx: 0, vz: 0, stride: 0 };
}

/** Unit vector the player faces. */
export const forwardOf = (yaw: number) => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });
/** Unit vector to the player's right. */
export const rightOf = (yaw: number) => ({ x: Math.cos(yaw), z: -Math.sin(yaw) });

/**
 * One physics step: keyboard turn, view-relative movement with 0.15 s ease-in and 0.1 s
 * ease-out, and wall collision that slides along walls instead of sticking.
 */
export function stepWalk(s: WalkState, input: WalkInput, dt: number, map: WalkMap): WalkState {
  const yaw = s.yaw + input.turn * TURN_RATE * dt;
  const f = forwardOf(yaw);
  const r = rightOf(yaw);
  let dx = f.x * input.forward + r.x * input.strafe;
  let dz = f.z * input.forward + r.z * input.strafe;
  const len = Math.hypot(dx, dz);
  if (len > 1) {
    dx /= len;
    dz /= len;
  }
  const top = (input.run ? RUN_SPEED : WALK_SPEED) * (input.speedScale ?? 1);
  const tx = dx * top;
  const tz = dz * top;
  const speeding = Math.hypot(tx, tz) > Math.hypot(s.vx, s.vz);
  const maxDelta = (top / (speeding ? ACCEL_S : DECEL_S)) * dt;
  // Ease the velocity vector toward the target in a straight line so diagonals stay even.
  const ex = tx - s.vx;
  const ez = tz - s.vz;
  const el = Math.hypot(ex, ez);
  let vx = tx;
  let vz = tz;
  if (el > maxDelta) {
    vx = s.vx + (ex / el) * maxDelta;
    vz = s.vz + (ez / el) * maxDelta;
  }
  let x = s.x;
  let z = s.z;
  const nx = x + vx * dt;
  if (!blocked(map, nx, z)) x = nx;
  else vx = 0;
  const nz = z + vz * dt;
  if (!blocked(map, x, nz)) z = nz;
  else vz = 0;
  const moved = Math.hypot(x - s.x, z - s.z);
  return { x, z, yaw, pitch: s.pitch, vx, vz, stride: s.stride + moved };
}

export const speedOf = (s: Pick<WalkState, "vx" | "vz">) => Math.hypot(s.vx, s.vz);

/** Angle from the player's view center to a point, -PI..PI. Positive is to the left. */
export function angleTo(s: Pick<WalkState, "x" | "z" | "yaw">, x: number, z: number): number {
  const target = Math.atan2(-(x - s.x), -(z - s.z));
  let d = target - s.yaw;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/** The nearest hotspot within reach and in front of the player, or null. Only one is active. */
export function hotspotInReach(s: Pick<WalkState, "x" | "z" | "yaw">, spots: readonly Hotspot[]): Hotspot | null {
  let best: Hotspot | null = null;
  let bestD = Infinity;
  for (const h of spots) {
    const d = Math.hypot(h.x - s.x, h.z - s.z);
    if (d > REACH || Math.abs(angleTo(s, h.x, h.z)) > LOOK_CONE) continue;
    if (d < bestD) {
      best = h;
      bestD = d;
    }
  }
  return best;
}

/** The yaw that faces the nearest hotspot within reach (the "R" key), or null. */
export function yawToNearest(s: Pick<WalkState, "x" | "z" | "yaw">, spots: readonly Hotspot[]): number | null {
  let best: Hotspot | null = null;
  let bestD = REACH * 1.5;
  for (const h of spots) {
    const d = Math.hypot(h.x - s.x, h.z - s.z);
    if (d < bestD) {
      best = h;
      bestD = d;
    }
  }
  return best ? s.yaw + angleTo(s, best.x, best.z) : null;
}

/** Tiles reachable from (col,row) by 4-neighbour steps. Used to check a floor has no dead hotspots. */
export function reachable(map: WalkMap, col: number, row: number): Set<string> {
  const seen = new Set<string>();
  const queue: [number, number][] = [[col, row]];
  while (queue.length) {
    const [c, r] = queue.pop() as [number, number];
    const key = `${c},${r}`;
    if (seen.has(key) || isWall(map, c, r)) continue;
    seen.add(key);
    queue.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return seen;
}
