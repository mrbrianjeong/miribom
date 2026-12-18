import { describe, expect, it } from "vitest";

import { initWalk, stepWalk, blocked, hotspotInReach, yawToNearest, forwardOf, TILE, WALK_SPEED, RUN_SPEED, type Hotspot, type WalkInput } from "./walk";

const room = ["#####", "#...#", "#...#", "#...#", "#####"];
const idle: WalkInput = { forward: 0, strafe: 0, turn: 0, run: false };
const run = (s: ReturnType<typeof initWalk>, input: WalkInput, secs: number, map = room) => {
  for (let i = 0; i < Math.round(secs / 0.016); i += 1) s = stepWalk(s, input, 0.016, map);
  return s;
};
const mid = (TILE * 5) / 2;

describe("walking", () => {
  it("moves along the view direction and follows a turn", () => {
    const north = run(initWalk(mid, mid, 0), { ...idle, forward: 1 }, 0.3);
    expect(north.z).toBeLessThan(mid);
    expect(Math.abs(north.x - mid)).toBeLessThan(1e-6);
    // facing west (yaw +90 degrees) forward goes to -x
    const west = run(initWalk(mid, mid, Math.PI / 2), { ...idle, forward: 1 }, 0.3);
    expect(west.x).toBeLessThan(mid);
    expect(Math.abs(west.z - mid)).toBeLessThan(1e-6);
  });

  it("strafes to the right of the view and keeps diagonals at the same top speed", () => {
    const s = run(initWalk(mid, mid, 0), { ...idle, strafe: 1 }, 0.3);
    expect(s.x).toBeGreaterThan(mid);
    const open = Array.from({ length: 80 }, () => "#" + ".".repeat(80) + "#");
    open.unshift("#".repeat(82));
    open.push("#".repeat(82));
    const d = run(initWalk(20, 20, 0), { ...idle, forward: 1, strafe: 1 }, 1, open);
    expect(Math.hypot(d.vx, d.vz)).toBeCloseTo(WALK_SPEED, 1);
  });

  it("eases in and out instead of jumping to speed", () => {
    const first = stepWalk(initWalk(mid, mid), { ...idle, forward: 1 }, 0.016, room);
    expect(Math.hypot(first.vx, first.vz)).toBeLessThan(WALK_SPEED * 0.2);
    const full = run(initWalk(mid, mid), { ...idle, forward: 1 }, 0.2);
    expect(Math.hypot(full.vx, full.vz)).toBeCloseTo(WALK_SPEED, 1);
    const stopped = run(full, idle, 0.2);
    expect(Math.hypot(stopped.vx, stopped.vz)).toBe(0);
  });

  it("runs faster than it walks", () => {
    const open = Array.from({ length: 30 }, (_, i) => (i === 0 || i === 29 ? "#".repeat(30) : "#" + ".".repeat(28) + "#"));
    const w = run(initWalk(20, 20), { ...idle, forward: 1 }, 1, open);
    const r = run(initWalk(20, 20), { ...idle, forward: 1, run: true }, 1, open);
    expect(r.vz).toBeLessThan(w.vz);
    expect(Math.hypot(r.vx, r.vz)).toBeCloseTo(RUN_SPEED, 1);
  });

  it("stops at walls and slides along them", () => {
    const s = run(initWalk(mid, mid, 0), { ...idle, forward: 1 }, 5);
    expect(blocked(room, s.x, s.z)).toBe(false);
    expect(s.z).toBeGreaterThan(TILE);
    // walking diagonally into the north wall keeps the sideways motion
    const diag = run(initWalk(mid - 1, mid, 0), { ...idle, forward: 1, strafe: 1 }, 0.6);
    expect(diag.x).toBeGreaterThan(mid - 1);
  });

  it("turns with the keyboard", () => {
    expect(run(initWalk(mid, mid), { ...idle, turn: 1 }, 1).yaw).toBeCloseTo((120 * Math.PI) / 180, 1);
  });
});

describe("hotspots", () => {
  const spots: Hotspot[] = [
    { id: "a", kind: "guide", x: mid, z: mid - 1.2, label: "a" },
    { id: "b", kind: "mission", x: mid + 1.2, z: mid, label: "b" },
  ];
  it("needs the hotspot in front and in reach", () => {
    expect(hotspotInReach({ x: mid, z: mid, yaw: 0 }, spots)?.id).toBe("a");
    expect(hotspotInReach({ x: mid, z: mid, yaw: Math.PI }, spots)).toBeNull();
    expect(hotspotInReach({ x: mid, z: mid + 5, yaw: 0 }, spots)).toBeNull();
  });
  it("picks only the nearest one, and faces it on request", () => {
    expect(hotspotInReach({ x: mid, z: mid, yaw: -Math.PI / 4 }, spots)?.id).toBe("a");
    const yaw = yawToNearest({ x: mid, z: mid, yaw: 1 }, [spots[1]]);
    const f = forwardOf(yaw ?? 0);
    expect(f.x).toBeGreaterThan(0.99);
  });
});
