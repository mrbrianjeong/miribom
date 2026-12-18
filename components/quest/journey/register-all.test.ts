import { describe, expect, it } from "vitest";

import { MISSION_CATALOG } from "@/lib/quest/places";
import { getMission, isMissionRegistered } from "@/lib/quest/registry";

import { registerAllMissions } from "./register-all";

describe("registerAllMissions", () => {
  it("모든 공개 모듈이 불러와지고 마을을 뺀 카탈로그의 모든 미션이 실제 미션으로 등록된다", async () => {
    const { missing } = await registerAllMissions();
    expect(missing).toEqual([]);
    const unregistered = MISSION_CATALOG.filter((m) => m.place !== "village" && !isMissionRegistered(m.id)).map((m) => m.id);
    expect(unregistered).toEqual([]);
    for (const meta of MISSION_CATALOG) {
      const def = getMission(meta.id)!;
      expect(def.id).toBe(meta.id);
      expect(def.place).toBe(meta.place);
      expect(def.award).toBe(meta.award);
    }
  });
});
