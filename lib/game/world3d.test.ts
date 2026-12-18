import { describe, expect, it } from "vitest";

import {
  BRIDGES,
  CASTLES,
  STREAM_HALF,
  WATER_LEVEL,
  castleAtGate,
  castlesByDistance,
  gateOf,
  groundHeight,
  initWalker,
  isWater,
  onBridge,
  stepWalker,
  streamX,
  terrainHeight,
} from "./world3d";

const run = (w: ReturnType<typeof initWalker>, input: { mx: number; mz: number; jump: boolean }, secs: number) => {
  for (let i = 0; i < Math.round(secs / 0.016); i += 1) w = stepWalker(w, input, 0.016);
  return w;
};

describe("world3d terrain", () => {
  it("has a stream that is water except under bridges", () => {
    const z = 20;
    expect(isWater(streamX(z), z)).toBe(true);
    const b = BRIDGES[0];
    expect(onBridge(b.x, b.z)).not.toBeNull();
    expect(isWater(b.x, b.z)).toBe(false);
  });
  it("keeps castle sites flat and dry", () => {
    for (const c of CASTLES) {
      expect(terrainHeight(c.x, c.z)).toBeCloseTo(0.5, 1);
      const g = gateOf(c);
      expect(isWater(g.x, g.z)).toBe(false);
    }
  });
  it("is deterministic", () => {
    expect(terrainHeight(12.3, -45.6)).toBe(terrainHeight(12.3, -45.6));
  });
});

describe("world3d walker", () => {
  it("walks on land and stops at the water's edge", () => {
    const z = 10;
    let w = initWalker(streamX(z) - 12, z);
    w = run(w, { mx: 1, mz: 0, jump: false }, 3);
    expect(isWater(w.x, w.z)).toBe(false);
    expect(w.x).toBeLessThan(streamX(z));
  });
  it("crosses the stream on a bridge", () => {
    const b = BRIDGES[0];
    let w = initWalker(b.x - 12, b.z);
    w = run(w, { mx: 1, mz: 0, jump: false }, 3);
    expect(w.x).toBeGreaterThan(b.x + 4);
  });
  it("jumps over a narrow stream", () => {
    const z = 40;
    const before = streamX(z) - STREAM_HALF - 2.5;
    let w = initWalker(before, z);
    w = run(w, { mx: 1, mz: 0, jump: false }, 0.05);
    w = stepWalker(w, { mx: 1, mz: 0, jump: true }, 0.016);
    for (let i = 0; i < 80; i += 1) w = stepWalker(w, { mx: 1, mz: 0, jump: false }, 0.016);
    expect(w.grounded).toBe(true);
    expect(w.x).toBeGreaterThan(streamX(z));
    expect(w.splashed).toBe(false);
  });
  it("puts you back on shore after landing in the lake", () => {
    let w = initWalker(-58, 6);
    w = run(w, { mx: 0, mz: 1, jump: false }, 0.5);
    const startZ = w.z;
    // leap towards the middle of the lake
    w = stepWalker(w, { mx: 0, mz: 1, jump: true }, 0.016);
    let splashed = false;
    for (let i = 0; i < 100; i += 1) {
      w = stepWalker(w, { mx: 0, mz: 1, jump: false }, 0.016);
      splashed ||= w.splashed;
    }
    expect(isWater(w.x, w.z)).toBe(false);
    expect(w.z).toBeLessThan(startZ + 20);
    expect(groundHeight(w.x, w.z)).toBeGreaterThan(WATER_LEVEL);
  });
  it("is blocked by a castle", () => {
    const c = CASTLES[0];
    let w = initWalker(c.x, c.z + 30);
    w = run(w, { mx: 0, mz: -1, jump: false }, 4);
    expect(Math.hypot(w.x - c.x, w.z - c.z)).toBeGreaterThan(8);
  });
  it("finds the castle at a gate and orders castles by distance", () => {
    const c = CASTLES[1];
    const g = gateOf(c);
    expect(castleAtGate({ x: g.x, z: g.z })?.id).toBe(c.id);
    expect(castleAtGate({ x: 0, z: 0 })).toBeNull();
    const list = castlesByDistance(c.x, c.z);
    expect(list[0].castle.id).toBe(c.id);
    expect(castlesByDistance(c.x, c.z, new Set([c.id]))[0].castle.id).not.toBe(c.id);
  });
});

import { ROCKS, standingHeight } from "./world3d";

describe("world3d rocks", () => {
  const low = ROCKS.find((k) => k.h < 1.7)!;
  const tall = ROCKS.find((k) => k.h > 2.4)!;
  it("blocks you on foot but lets you stand on a low rock after jumping onto it", () => {
    let w = initWalker(low.x - low.r - 4, low.z);
    w = run(w, { mx: 1, mz: 0, jump: false }, 2);
    expect(Math.hypot(w.x - low.x, w.z - low.z)).toBeGreaterThan(low.r * 0.85);
    expect(w.y).toBeLessThan(low.baseY + low.h - 0.2);
    // jump while walking in
    w = initWalker(low.x - low.r - 1.2, low.z);
    w = stepWalker(w, { mx: 1, mz: 0, jump: true }, 0.016);
    for (let i = 0; i < 70; i += 1) w = stepWalker(w, { mx: i < 30 ? 1 : 0, mz: 0, jump: false }, 0.016);
    expect(w.y).toBeCloseTo(low.baseY + low.h, 1);
    expect(standingHeight(low.x, low.z, low.baseY + low.h)).toBeCloseTo(low.baseY + low.h, 1);
  });
  it("is too tall to hop onto", () => {
    let w = initWalker(tall.x - tall.r - 1.2, tall.z);
    w = stepWalker(w, { mx: 1, mz: 0, jump: true }, 0.016);
    for (let i = 0; i < 80; i += 1) w = stepWalker(w, { mx: 1, mz: 0, jump: false }, 0.016);
    expect(w.y).toBeLessThan(tall.baseY + tall.h - 0.5);
  });
});
