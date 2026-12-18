/**
 * 3D overworld logic: terrain, water, bridges, obstacles and a walker with jump physics.
 * Pure functions only. The view builds meshes from the same data, so what you see is what you collide with.
 * x runs east, z runs south, y is up.
 */
import { mulberry32 } from "./rng";

export const WORLD_HALF = 140;
export const WATER_LEVEL = -0.3;
export const FLAT_Y = 0.5;
export const WALK_SPEED = 9;
export const JUMP_SPEED = 9.5;
export const GRAVITY = 24;
export const WALKER_R = 0.7;

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type CastleId = "library" | "market" | "garden" | "observatory" | "palace";
export type Castle = { id: CastleId; name: string; x: number; z: number; hue: number; cards: string[]; blurb: string };
export type Site = { x: number; z: number; inner: number; outer: number };
export type Circle = { x: number; z: number; r: number };
export type Bridge = { x: number; z: number; halfLen: number; halfWid: number };

export const SPAWN = { x: 0, z: 10 };

export const CASTLES: Castle[] = [
  { id: "library", name: "운명의 도서관 성", x: -10, z: -92, hue: 265, cards: ["natal", "luck"], blurb: "사주 원국과 오행" },
  { id: "market", name: "행운의 시장 성", x: 85, z: -42, hue: 40, cards: ["wealth", "career"], blurb: "재물과 커리어" },
  { id: "garden", name: "마음의 정원 성", x: 98, z: 62, hue: 335, cards: ["love", "relations"], blurb: "연애와 관계" },
  { id: "observatory", name: "별빛 천문대 성", x: -98, z: -24, hue: 215, cards: ["months", "growth"], blurb: "월별 흐름과 성장" },
  { id: "palace", name: "새해 궁전", x: -32, z: 112, hue: 12, cards: ["annual", "zodiac"], blurb: "올해 운세와 띠" },
];

export const streamX = (z: number) => 22 + 9 * Math.sin(z * 0.035);
export const STREAM_HALF = 2;

export const LAKE = { x: -58, z: 48, r: 26 };

export const BRIDGES: Bridge[] = [-5, 76].map((z) => ({ x: streamX(z), z, halfLen: 7.5, halfWid: 2.4 }));

const HOUSE_SPOTS: [number, number][] = [
  [-16, 0], [-14, 22], [12, -2], [4, 28], [-28, 12], [-6, -14],
  [70, -52], [96, -30], [88, 48], [110, 70], [-86, -36], [-108, -8], [-18, 98], [-46, 102], [6, -78], [-26, -78],
];
export const HOUSES: Circle[] = HOUSE_SPOTS.map(([x, z]) => ({ x, z, r: 3.4 }));

export const SITES: Site[] = [
  { x: SPAWN.x, z: SPAWN.z, inner: 12, outer: 26 },
  ...CASTLES.map((c) => ({ x: c.x, z: c.z, inner: 17, outer: 32 })),
  ...HOUSE_SPOTS.map(([x, z]) => ({ x, z, inner: 6, outer: 11 })),
  ...BRIDGES.map((b) => ({ x: b.x, z: b.z, inner: 8, outer: 15 })),
];

function rolling(x: number, z: number): number {
  const edge = smooth(92, 138, Math.hypot(x, z));
  return (
    FLAT_Y +
    3.2 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017) +
    1.8 * Math.sin(x * 0.047 + z * 0.039) +
    1.2 * Math.cos(x * 0.09 - z * 0.07) +
    14 * edge
  );
}

/** Ground surface of the land, before bridges. */
export function terrainHeight(x: number, z: number): number {
  let mask = 1;
  for (const s of SITES) mask = Math.min(mask, smooth(s.inner, s.outer, Math.hypot(x - s.x, z - s.z)));
  let h = lerp(FLAT_Y, rolling(x, z), mask);
  const lake = Math.hypot(x - LAKE.x, z - LAKE.z);
  h = lerp(h, -2.4, smooth(LAKE.r + 7, LAKE.r - 6, lake));
  const stream = Math.abs(x - streamX(z));
  h = lerp(h, -1.5, smooth(STREAM_HALF + 2.6, STREAM_HALF - 0.4, stream));
  return h;
}

export function onBridge(x: number, z: number): Bridge | null {
  for (const b of BRIDGES) if (Math.abs(x - b.x) <= b.halfLen && Math.abs(z - b.z) <= b.halfWid) return b;
  return null;
}

export const BRIDGE_DECK_Y = FLAT_Y + 0.05;

/** Where feet stand: the terrain, or the bridge deck. */
export function groundHeight(x: number, z: number): number {
  const h = terrainHeight(x, z);
  return onBridge(x, z) ? Math.max(h, BRIDGE_DECK_Y) : h;
}

export function isWater(x: number, z: number): boolean {
  return groundHeight(x, z) < WATER_LEVEL;
}

function buildTrees(): Circle[] {
  const rng = mulberry32(20260101);
  const trees: Circle[] = [];
  let guard = 0;
  while (trees.length < 260 && guard < 6000) {
    guard += 1;
    const x = (rng() * 2 - 1) * (WORLD_HALF - 4);
    const z = (rng() * 2 - 1) * (WORLD_HALF - 4);
    if (Math.hypot(x, z) > 128) continue;
    if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 12) continue;
    if (CASTLES.some((c) => Math.hypot(x - c.x, z - c.z) < 20)) continue;
    if (HOUSES.some((h) => Math.hypot(x - h.x, z - h.z) < 7)) continue;
    if (BRIDGES.some((b) => Math.abs(x - b.x) < b.halfLen + 4 && Math.abs(z - b.z) < b.halfWid + 5)) continue;
    if (terrainHeight(x, z) < WATER_LEVEL + 0.8) continue;
    trees.push({ x, z, r: 0.9 });
  }
  return trees;
}
export const TREES: Circle[] = buildTrees();

export type Rock = Circle & { h: number; baseY: number };

function buildRocks(): Rock[] {
  const rng = mulberry32(777);
  const rocks: Rock[] = [];
  let guard = 0;
  while (rocks.length < 70 && guard < 8000) {
    guard += 1;
    const x = (rng() * 2 - 1) * (WORLD_HALF - 8);
    const z = (rng() * 2 - 1) * (WORLD_HALF - 8);
    if (Math.hypot(x, z) > 120) continue;
    if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 10) continue;
    if (CASTLES.some((c) => Math.hypot(x - c.x, z - c.z) < 24)) continue;
    if (HOUSES.some((h) => Math.hypot(x - h.x, z - h.z) < 8)) continue;
    if (TREES.some((t) => Math.hypot(x - t.x, z - t.z) < 3.5)) continue;
    if (BRIDGES.some((b) => Math.abs(x - b.x) < b.halfLen + 5 && Math.abs(z - b.z) < b.halfWid + 6)) continue;
    const base = terrainHeight(x, z);
    if (base < WATER_LEVEL + 0.8 || base > 7) continue;
    const r = 1.1 + rng() * 1.1;
    // Low enough to hop onto (a jump reaches about 1.9), a few taller ones to walk around.
    const h = rng() < 0.8 ? 0.7 + rng() * 0.9 : 2.6 + rng() * 1.2;
    rocks.push({ x, z, r, h, baseY: base });
  }
  return rocks;
}
export const ROCKS: Rock[] = buildRocks();

/** Top of the rock under (x, z), if you are standing over it. */
function rockTopAt(x: number, z: number): number {
  let top = -Infinity;
  for (const k of ROCKS) if (Math.hypot(x - k.x, z - k.z) < k.r * 0.85) top = Math.max(top, k.baseY + k.h);
  return top;
}

/** Floor under a walker at height `y`: the ground, or a rock top once you are high enough to be on it. */
export function standingHeight(x: number, z: number, y: number): number {
  const g = groundHeight(x, z);
  const top = rockTopAt(x, z);
  return top > g && y >= top - 0.35 ? top : g;
}

export const CASTLE_BLOCK_R = 12;
export const OBSTACLES: Circle[] = [
  ...TREES,
  ...HOUSES,
  ...CASTLES.map((c) => ({ x: c.x, z: c.z, r: CASTLE_BLOCK_R })),
];

/** Where you stand to enter a castle: in front of its gate (south side). */
export const gateOf = (c: Castle) => ({ x: c.x, z: c.z + CASTLE_BLOCK_R + 3 });
export const ENTER_REACH = 8;

export type Walker = {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  grounded: boolean;
  moving: boolean;
  safeX: number;
  safeZ: number;
  /** Set for one step after falling into water and being put back. */
  splashed: boolean;
};
export type WalkInput = { mx: number; mz: number; jump: boolean };

export function initWalker(x = SPAWN.x, z = SPAWN.z): Walker {
  return { x, y: groundHeight(x, z), z, vy: 0, yaw: 0, grounded: true, moving: false, safeX: x, safeZ: z, splashed: false };
}

function pushOut(x: number, z: number, y: number): [number, number] {
  for (const k of ROCKS) {
    if (y >= k.baseY + k.h - 0.35) continue;
    const dx = x - k.x;
    const dz = z - k.z;
    const d = Math.hypot(dx, dz);
    const min = k.r * 0.85 + WALKER_R;
    if (d < min) {
      x = d === 0 ? k.x + min : k.x + (dx / d) * min;
      z = d === 0 ? k.z : k.z + (dz / d) * min;
    }
  }
  for (const o of OBSTACLES) {
    const dx = x - o.x;
    const dz = z - o.z;
    const d = Math.hypot(dx, dz);
    const min = o.r + WALKER_R;
    if (d < min) {
      const k = d === 0 ? 0 : min / d;
      x = d === 0 ? o.x + min : o.x + dx * k;
      z = d === 0 ? o.z : o.z + dz * k;
    }
  }
  return [x, z];
}

/** `mx`/`mz` is the wanted direction in world space (the view turns stick input by the camera). */
export function stepWalker(w: Walker, input: WalkInput, dt: number): Walker {
  const len = Math.hypot(input.mx, input.mz);
  const nx = len > 1 ? input.mx / len : input.mx;
  const nz = len > 1 ? input.mz / len : input.mz;
  let x = w.x + nx * WALK_SPEED * dt;
  let z = w.z + nz * WALK_SPEED * dt;
  const lim = WORLD_HALF - 3;
  x = Math.min(lim, Math.max(-lim, x));
  z = Math.min(lim, Math.max(-lim, z));
  // On the ground you cannot walk into water; in the air you can fly over it.
  if (w.grounded && isWater(x, z)) {
    if (!isWater(x, w.z)) z = w.z;
    else if (!isWater(w.x, z)) x = w.x;
    else {
      x = w.x;
      z = w.z;
    }
  }
  [x, z] = pushOut(x, z, w.y);

  let vy = w.vy;
  let y = w.y;
  let grounded = w.grounded;
  if (input.jump && grounded) {
    vy = JUMP_SPEED;
    grounded = false;
  }
  const gh = standingHeight(x, z, w.y);
  let splashed = false;
  let safeX = w.safeX;
  let safeZ = w.safeZ;
  if (grounded) {
    // Follow slopes; step off a ledge into a fall when the drop is large.
    if (y - gh > 0.6) {
      grounded = false;
    } else {
      y = gh;
      vy = 0;
    }
  }
  if (!grounded) {
    vy -= GRAVITY * dt;
    y += vy * dt;
    if (y <= gh && vy <= 0) {
      if (isWater(x, z)) {
        x = w.safeX;
        z = w.safeZ;
        y = groundHeight(x, z);
        splashed = true;
      } else {
        y = gh;
      }
      vy = 0;
      grounded = true;
    }
  }
  if (grounded && !splashed && gh > WATER_LEVEL + 0.5 && !isWaterNear(x, z)) {
    safeX = x;
    safeZ = z;
  }
  const yaw = len > 0.05 ? Math.atan2(nx, nz) : w.yaw;
  return { x, y, z, vy, yaw, grounded, moving: len > 0.05, safeX, safeZ, splashed };
}

function isWaterNear(x: number, z: number): boolean {
  return isWater(x + 1.6, z) || isWater(x - 1.6, z) || isWater(x, z + 1.6) || isWater(x, z - 1.6);
}

/** The castle whose gate you are standing near, or null. */
export function castleAtGate(w: Pick<Walker, "x" | "z">): Castle | null {
  let best: Castle | null = null;
  let bestD = ENTER_REACH;
  for (const c of CASTLES) {
    const g = gateOf(c);
    const d = Math.hypot(w.x - g.x, w.z - g.z);
    if (d <= bestD) {
      best = c;
      bestD = d;
    }
  }
  return best;
}

/** Castle ids sorted by distance from a point. */
export function castlesByDistance(x: number, z: number, skip: ReadonlySet<string> = new Set()): { castle: Castle; dist: number }[] {
  return CASTLES.filter((c) => !skip.has(c.id))
    .map((castle) => ({ castle, dist: Math.hypot(x - castle.x, z - castle.z) }))
    .sort((a, b) => a.dist - b.dist);
}

/** Dirt paths from the spawn to each castle gate, crossing the stream on the bridges. */
export const PATHS: [number, number][][] = (() => {
  const b0 = BRIDGES[0];
  const b1 = BRIDGES[1];
  const at = (id: CastleId) => gateOf(CASTLES.find((c) => c.id === id)!);
  const sp: [number, number] = [SPAWN.x, SPAWN.z];
  const g = (id: CastleId): [number, number] => [at(id).x, at(id).z];
  return [
    [sp, g("library")],
    [sp, g("observatory")],
    [sp, g("palace")],
    [sp, [b0.x - b0.halfLen, b0.z], [b0.x + b0.halfLen, b0.z], g("market")],
    [sp, [b1.x - b1.halfLen, b1.z], [b1.x + b1.halfLen, b1.z], g("garden")],
  ];
})();

/** Distance from a point to the nearest path. */
export function pathDistance(x: number, z: number): number {
  let best = Infinity;
  for (const path of PATHS) {
    for (let i = 0; i + 1 < path.length; i += 1) {
      const [ax, az] = path[i];
      const [bx, bz] = path[i + 1];
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
    }
  }
  return best;
}
