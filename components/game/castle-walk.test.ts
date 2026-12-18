import { describe, expect, it } from "vitest";

import { FLOOR_IDS, missionsAt } from "@/lib/quest/places";

import { floorHotspots } from "./castle-walk";

describe("floorHotspots", () => {
  it.each(FLOOR_IDS)("floor %i exposes its catalog missions, a guide and a way up", (f) => {
    const spots = floorHotspots(f);
    const ids = spots.map((s) => s.id);
    for (const m of missionsAt("castle", f)) expect(ids).toContain(`${m.optional ? "bonus" : "mission"}:${m.id}`);
    expect(ids).toContain("guide");
    expect(ids).toContain("stairs-up");
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has no way down from the ground floor and a roof door on top", () => {
    expect(floorHotspots(1).some((s) => s.id === "stairs-down")).toBe(false);
    expect(floorHotspots(2).some((s) => s.id === "stairs-down")).toBe(true);
    expect(floorHotspots(6).find((s) => s.id === "stairs-up")?.kind).toBe("door");
  });
});
