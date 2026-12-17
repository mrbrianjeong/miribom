import { describe, expect, it } from "vitest";
import {
  currentPlace, highestUnlockedFloor, isDeckComplete, isFloorCleared, isFloorUnlocked, isPlaceCleared, isPlaceUnlocked,
  MISSION_CATALOG, missionForCard, missionsAt, requiredCards,
} from "./places";
import { TAROT_IDS, type TarotId } from "./types";

const reqOf = (...p: Parameters<typeof requiredCards>) => requiredCards(...p);

describe("catalog", () => {
  it("has unique ids and gives every one of the 22 cards exactly once", () => {
    const ids = MISSION_CATALOG.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    const awards = MISSION_CATALOG.map((m) => m.award);
    expect([...awards].sort()).toEqual([...TAROT_IDS].sort());
    expect(MISSION_CATALOG).toHaveLength(22);
  });

  it("castle floors have exactly one required mission each, floors set only in castle", () => {
    for (const f of [1, 2, 3, 4, 5, 6] as const) expect(reqOf("castle", f)).toHaveLength(1);
    for (const m of MISSION_CATALOG) expect(m.floor !== undefined).toBe(m.place === "castle");
  });

  it("looks up by card and place", () => {
    expect(missionForCard("star").id).toBe("m06-stars");
    expect(missionsAt("rooftop")).toHaveLength(3);
    expect(missionsAt("castle", 2).map((m) => m.id)).toEqual(["m02-books", "m02b-shelf"]);
  });
});

describe("unlocking", () => {
  const castleCards = (["magician", "high-priestess", "justice", "lovers", "strength", "star"] as TarotId[]);

  it("starts with floor 1 only", () => {
    expect(isFloorUnlocked(1, [])).toBe(true);
    expect(isFloorUnlocked(2, [])).toBe(false);
    expect(highestUnlockedFloor([])).toBe(1);
    expect(isPlaceUnlocked("village", [])).toBe(true);
    expect(isPlaceUnlocked("castle", [])).toBe(true);
    expect(isPlaceUnlocked("rooftop", [])).toBe(false);
  });

  it("optional cards do not open stairs", () => {
    expect(highestUnlockedFloor(["hierophant"])).toBe(1);
    expect(isFloorCleared(1, ["magician"])).toBe(true);
    expect(highestUnlockedFloor(["magician"])).toBe(2);
    expect(highestUnlockedFloor(castleCards)).toBe(6);
  });

  it("a floor stays locked if a lower floor is missing", () => {
    expect(isFloorUnlocked(3, ["magician", "justice"])).toBe(false);
  });

  it("opens places in order; rooftop needs only one descent", () => {
    expect(isPlaceUnlocked("rooftop", castleCards)).toBe(true);
    expect(isPlaceUnlocked("harbor", castleCards)).toBe(false);
    expect(isPlaceCleared("rooftop", ["wheel"])).toBe(true);
    expect(isPlaceUnlocked("harbor", [...castleCards, "wheel"])).toBe(true);
    expect(isPlaceUnlocked("mine", [...castleCards, "wheel"])).toBe(false);
    expect(isPlaceUnlocked("mine", [...castleCards, "chariot", "moon"])).toBe(true);
    expect(isPlaceUnlocked("home", [...castleCards, "chariot", "moon", "hermit"])).toBe(false);
    expect(isPlaceUnlocked("home", [...castleCards, "chariot", "moon", "hermit", "tower"])).toBe(true);
  });

  it("currentPlace follows the journey", () => {
    expect(currentPlace([])).toBe("castle");
    expect(currentPlace(castleCards)).toBe("rooftop");
    expect(currentPlace([...castleCards, "chariot", "moon", "hermit", "tower", "world"])).toBe("home");
  });

  it("deck completes only with all 22", () => {
    expect(isDeckComplete([...TAROT_IDS])).toBe(true);
    expect(isDeckComplete(TAROT_IDS.slice(1))).toBe(false);
  });
});
