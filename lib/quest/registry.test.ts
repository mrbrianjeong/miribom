import { afterEach, describe, expect, it } from "vitest";
import { getMission, isMissionRegistered, listMissions, registerMission, resetRegistryForTests } from "./registry";
import type { MissionDef } from "./types";

afterEach(resetRegistryForTests);

const fake: MissionDef = {
  id: "m01-ladder",
  place: "castle",
  floor: 1,
  title: "진짜 사다리",
  brief: "b",
  award: "magician",
  load: async () => ({ default: () => null }),
};

describe("registry", () => {
  it("serves a placeholder for every catalog mission before registration", async () => {
    const all = listMissions();
    expect(all).toHaveLength(22);
    const m = getMission("m06-stars");
    expect(m?.award).toBe("star");
    expect(isMissionRegistered("m06-stars")).toBe(false);
    expect(typeof (await m!.load()).default).toBe("function");
  });

  it("registered missions replace the placeholder and keep catalog fields", () => {
    registerMission({ ...fake, floor: undefined });
    expect(isMissionRegistered(fake.id)).toBe(true);
    const got = getMission(fake.id)!;
    expect(got.title).toBe("진짜 사다리");
    expect(got.floor).toBe(1);
    expect(got.load).toBe(fake.load);
  });

  it("rejects unknown ids and mismatched award/place", () => {
    expect(() => registerMission({ ...fake, id: "nope" })).toThrow(/unknown/);
    expect(() => registerMission({ ...fake, award: "star" })).toThrow(/award/);
    expect(() => registerMission({ ...fake, place: "mine" })).toThrow(/place/);
    expect(getMission("nope")).toBeUndefined();
  });
});
