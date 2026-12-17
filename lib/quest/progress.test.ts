import { beforeEach, describe, expect, it } from "vitest";
import {
  awardCard, canSkip, clearProgress, completeMission, createProgress, DEFAULT_SETTINGS, failuresOf, loadProgress,
  loadSettings, parseProgress, PROGRESS_KEY, recordFailure, saveProgress, saveSettings, setPlace, skipMission,
  deckComplete, SETTINGS_KEY,
} from "./progress";
import { MAX_FAILURES_BEFORE_SKIP, TAROT_IDS } from "./types";

function memory() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe("reducers", () => {
  it("awards a card once", () => {
    const p = awardCard(awardCard(createProgress(), "star"), "star");
    expect(p.cards).toEqual(["star"]);
  });

  it("counts failures per mission and opens skip after the limit", () => {
    let p = createProgress();
    for (let i = 0; i < MAX_FAILURES_BEFORE_SKIP - 1; i++) p = recordFailure(p, "m01-ladder");
    expect(canSkip(p, "m01-ladder")).toBe(false);
    p = recordFailure(p, "m01-ladder");
    expect(failuresOf(p, "m01-ladder")).toBe(MAX_FAILURES_BEFORE_SKIP);
    expect(canSkip(p, "m01-ladder")).toBe(true);
    expect(canSkip(p, "m02-books")).toBe(false);
  });

  it("skip does nothing before the limit and awards after it", () => {
    const def = { id: "m01-ladder", award: "magician" as const };
    const p0 = recordFailure(createProgress(), def.id);
    expect(skipMission(p0, def)).toBe(p0);
    let p = p0;
    p = recordFailure(recordFailure(p, def.id), def.id);
    const skipped = skipMission(p, def);
    expect(skipped.cards).toContain("magician");
    expect(failuresOf(skipped, def.id)).toBe(0);
  });

  it("completing clears the failure count and does not mutate", () => {
    const p = recordFailure(createProgress(), "m01-ladder");
    const done = completeMission(p, { id: "m01-ladder", award: "magician" });
    expect(done.cards).toEqual(["magician"]);
    expect(done.failures).toEqual({});
    expect(p.cards).toEqual([]);
  });

  it("setPlace never stands above the highest unlocked floor", () => {
    const p = setPlace(createProgress(), "castle", 4);
    expect(p.floor).toBe(1);
    const open = completeMission(createProgress(), { id: "m01-ladder", award: "magician" });
    expect(setPlace(open, "castle", 4).floor).toBe(2);
    expect(setPlace(open, "harbor").place).toBe("harbor");
  });

  it("deckComplete needs all 22", () => {
    const all = { ...createProgress(), cards: [...TAROT_IDS] };
    expect(deckComplete(all)).toBe(true);
    expect(deckComplete({ ...all, cards: all.cards.slice(1) })).toBe(false);
  });
});

describe("storage", () => {
  let store: ReturnType<typeof memory>;
  beforeEach(() => {
    store = memory();
  });

  it("round-trips progress", () => {
    const p = { ...createProgress(), cards: ["fool" as const], failures: { a: 2 }, place: "harbor" as const, descent: "zipline" as const };
    expect(saveProgress(p, store)).toBe(true);
    expect(loadProgress(store)).toEqual(p);
  });

  it("returns fresh progress when empty", () => {
    expect(loadProgress(store)).toEqual(createProgress());
  });

  it("recovers from corrupted JSON and removes it", () => {
    store.setItem(PROGRESS_KEY, "{not json");
    expect(loadProgress(store)).toEqual(createProgress());
    expect(store.data.has(PROGRESS_KEY)).toBe(false);
  });

  it("rejects wrong versions and sanitises junk fields", () => {
    expect(parseProgress({ version: 2, cards: [] })).toBeNull();
    expect(parseProgress(null)).toBeNull();
    const p = parseProgress({
      version: 1,
      cards: ["fool", "fool", "bogus", 3],
      failures: { a: 2.7, b: -1, c: "x" },
      place: "mars",
      floor: 9,
      descent: "rocket",
    });
    expect(p).toEqual({ version: 1, cards: ["fool"], failures: { a: 2 }, place: "village", floor: 1 });
  });

  it("works without storage and survives throwing storage", () => {
    expect(loadProgress(null)).toEqual(createProgress());
    expect(saveProgress(createProgress(), null)).toBe(false);
    const bad = {
      getItem: () => { throw new Error("x"); },
      setItem: () => { throw new Error("x"); },
      removeItem: () => { throw new Error("x"); },
    };
    expect(loadProgress(bad)).toEqual(createProgress());
    expect(saveProgress(createProgress(), bad)).toBe(false);
    expect(() => clearProgress(bad)).not.toThrow();
  });

  it("clearProgress resets", () => {
    saveProgress(awardCard(createProgress(), "star"), store);
    clearProgress(store);
    expect(loadProgress(store)).toEqual(createProgress());
  });

  it("settings load defaults, keep valid booleans, ignore junk", () => {
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
    store.setItem(SETTINGS_KEY, JSON.stringify({ easyMode: true, reducedMotion: "yes", extra: 1 }));
    expect(loadSettings(store)).toEqual({ ...DEFAULT_SETTINGS, easyMode: true });
    expect(saveSettings({ ...DEFAULT_SETTINGS, holdInsteadOfMash: true }, store)).toBe(true);
    expect(loadSettings(store).holdInsteadOfMash).toBe(true);
    store.setItem(SETTINGS_KEY, "oops");
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
  });
});
