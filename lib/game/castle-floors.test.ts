import { describe, expect, it } from "vitest";

import { FLOOR_IDS, missionsAt } from "@/lib/quest/places";

import { CASTLE_FLOORS } from "./castle-floors";
import { isWall, reachable } from "./walk";

describe("castle floors", () => {
  it.each(FLOOR_IDS)("floor %i keeps every slot on a tile the player can reach", (f) => {
    const { map, slots } = CASTLE_FLOORS[f];
    const seen = reachable(map, slots.spawn.col, slots.spawn.row);
    for (const [name, s] of Object.entries(slots)) {
      expect(isWall(map, s.col, s.row), `${f}F ${name} is inside a wall`).toBe(false);
      expect(seen.has(`${s.col},${s.row}`), `${f}F ${name} is cut off from the spawn`).toBe(true);
    }
  });

  it("gives every floor its own room shape", () => {
    const shapes = new Set(FLOOR_IDS.map((f) => CASTLE_FLOORS[f].map.join("\n")));
    expect(shapes.size).toBe(6);
    const names = new Set(FLOOR_IDS.map((f) => CASTLE_FLOORS[f].shape));
    expect(names.size).toBe(6);
  });

  it("matches the catalog: one required mission per floor and at most one bonus", () => {
    for (const f of FLOOR_IDS) {
      const list = missionsAt("castle", f);
      expect(list.filter((m) => !m.optional)).toHaveLength(1);
      expect(list.filter((m) => m.optional).length).toBeLessThanOrEqual(1);
    }
  });
});
