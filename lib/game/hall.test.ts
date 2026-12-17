import { describe, expect, it } from "vitest";

import { HALL, PILLARS, atExit, initHallWalker, pedestalInReach, pedestalSpots, stepHall } from "./hall";

const run = (w: ReturnType<typeof initHallWalker>, input: { mx: number; mz: number; jump: boolean }, secs: number, solids = pedestalSpots(2)) => {
  for (let i = 0; i < Math.round(secs / 0.016); i += 1) w = stepHall(w, input, 0.016, solids);
  return w;
};

describe("castle hall", () => {
  it("stays inside the walls", () => {
    const w = run(initHallWalker(), { mx: 0, mz: -1, jump: false }, 6);
    expect(w.z).toBeGreaterThanOrEqual(HALL.minZ);
    const e = run(initHallWalker(), { mx: 1, mz: 0, jump: false }, 6);
    expect(e.x).toBeLessThanOrEqual(HALL.maxX);
  });
  it("is blocked by pillars and pedestals", () => {
    const p = PILLARS[0];
    let w = { ...initHallWalker(), x: p.x + 5, z: p.z };
    w = run(w, { mx: -1, mz: 0, jump: false }, 2);
    expect(Math.hypot(w.x - p.x, w.z - p.z)).toBeGreaterThan(p.r);
    const spots = pedestalSpots(2);
    let v = { ...initHallWalker(), x: spots[0].x, z: spots[0].z + 6 };
    v = run(v, { mx: 0, mz: -1, jump: false }, 2);
    expect(Math.hypot(v.x - spots[0].x, v.z - spots[0].z)).toBeGreaterThan(spots[0].r);
  });
  it("jumps and lands", () => {
    let w = stepHall(initHallWalker(), { mx: 0, mz: 0, jump: true }, 0.016, []);
    expect(w.y).toBeGreaterThan(0);
    w = run(w, { mx: 0, mz: 0, jump: false }, 1.5, []);
    expect(w.y).toBe(0);
    expect(w.grounded).toBe(true);
  });
  it("finds the pedestal in reach and the exit", () => {
    const spots = pedestalSpots(2);
    expect(pedestalInReach({ x: spots[1].x, z: spots[1].z + 2.5 }, spots)).toBe(1);
    expect(pedestalInReach({ x: 0, z: 10 }, spots)).toBe(-1);
    expect(atExit({ x: 0, z: 13 })).toBe(true);
    expect(atExit(initHallWalker())).toBe(false);
  });
});
