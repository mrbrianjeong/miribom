// Quest progress: pure reducers plus a thin localStorage layer (this browser only).
// Nothing here talks to a server or database.

import type { FloorId, MissionDef, PlaceId, QuestProgress, QuestSettings, TarotId } from "./types";
import { MAX_FAILURES_BEFORE_SKIP, TAROT_IDS } from "./types";
import { highestUnlockedFloor, isDeckComplete } from "./places";

export const PROGRESS_KEY = "miribom.quest.progress";
export const SETTINGS_KEY = "miribom.quest.settings";

export const DEFAULT_SETTINGS: QuestSettings = {
  easyMode: false,
  reducedMotion: false,
  holdInsteadOfMash: false,
  tiltEnabled: false,
};

export function createProgress(): QuestProgress {
  return { version: 1, cards: [], failures: {}, place: "village", floor: 1 };
}

const PLACES: readonly PlaceId[] = ["village", "castle", "rooftop", "harbor", "mine", "home"];
const DESCENTS = ["zipline", "umbrella", "balloon"] as const;

/** Validate unknown JSON into a safe QuestProgress; anything off is dropped. Returns null if unusable. */
export function parseProgress(raw: unknown): QuestProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (o.version !== 1) return null;
  const cards = Array.isArray(o.cards)
    ? [...new Set(o.cards.filter((c): c is TarotId => TAROT_IDS.includes(c as TarotId)))]
    : [];
  const failures: Record<string, number> = {};
  if (o.failures && typeof o.failures === "object") {
    for (const [k, v] of Object.entries(o.failures as Record<string, unknown>)) {
      if (typeof v === "number" && Number.isFinite(v) && v > 0) failures[k] = Math.floor(v);
    }
  }
  const place = PLACES.includes(o.place as PlaceId) ? (o.place as PlaceId) : "village";
  const floor = [1, 2, 3, 4, 5, 6].includes(o.floor as number) ? (o.floor as FloorId) : 1;
  const descent = DESCENTS.includes(o.descent as (typeof DESCENTS)[number])
    ? (o.descent as (typeof DESCENTS)[number])
    : undefined;
  const result: QuestProgress = { version: 1, cards, failures, place, floor };
  if (descent) result.descent = descent;
  return result;
}

// ---- pure updates (all return a new object) ----

export function hasCard(p: QuestProgress, card: TarotId): boolean {
  return p.cards.includes(card);
}

export function awardCard(p: QuestProgress, card: TarotId): QuestProgress {
  return hasCard(p, card) ? p : { ...p, cards: [...p.cards, card] };
}

export function failuresOf(p: QuestProgress, missionId: string): number {
  return p.failures[missionId] ?? 0;
}

export function recordFailure(p: QuestProgress, missionId: string): QuestProgress {
  return { ...p, failures: { ...p.failures, [missionId]: failuresOf(p, missionId) + 1 } };
}

/** "Just take it" opens after MAX_FAILURES_BEFORE_SKIP failed tries. */
export function canSkip(p: QuestProgress, missionId: string): boolean {
  return failuresOf(p, missionId) >= MAX_FAILURES_BEFORE_SKIP;
}

/** Success: award the card and clear the mission's failures. */
export function completeMission(p: QuestProgress, def: Pick<MissionDef, "id" | "award">): QuestProgress {
  const next = awardCard(p, def.award);
  if (!(def.id in next.failures)) return next;
  const failures = { ...next.failures };
  delete failures[def.id];
  return { ...next, failures };
}

/** Skip is only allowed after enough failures; otherwise the progress is unchanged. */
export function skipMission(p: QuestProgress, def: Pick<MissionDef, "id" | "award">): QuestProgress {
  return canSkip(p, def.id) ? completeMission(p, def) : p;
}

export function setPlace(p: QuestProgress, place: PlaceId, floor?: FloorId): QuestProgress {
  const f = floor ?? p.floor;
  // Never stand above the highest unlocked floor.
  const safeFloor = Math.min(f, highestUnlockedFloor(p.cards)) as FloorId;
  return { ...p, place, floor: place === "castle" ? safeFloor : p.floor };
}

export function setDescent(p: QuestProgress, descent: QuestProgress["descent"]): QuestProgress {
  return { ...p, descent };
}

export function deckComplete(p: QuestProgress): boolean {
  return isDeckComplete(p.cards);
}

export function resetProgress(): QuestProgress {
  return createProgress();
}

// ---- storage ----

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // blocked (private mode, etc.)
  }
}

/** Load; corrupted or missing data gives a fresh progress, and corrupted data is removed. */
export function loadProgress(storage: StorageLike | null = defaultStorage()): QuestProgress {
  if (!storage) return createProgress();
  let text: string | null = null;
  try {
    text = storage.getItem(PROGRESS_KEY);
  } catch {
    return createProgress();
  }
  if (text === null) return createProgress();
  try {
    const parsed = parseProgress(JSON.parse(text));
    if (parsed) return parsed;
  } catch {
    // fall through to recovery
  }
  try {
    storage.removeItem(PROGRESS_KEY);
  } catch {
    // ignore
  }
  return createProgress();
}

/** Returns false when storage is unavailable or full; the in-memory state stays valid. */
export function saveProgress(p: QuestProgress, storage: StorageLike | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(storage: StorageLike | null = defaultStorage()): void {
  try {
    storage?.removeItem(PROGRESS_KEY);
  } catch {
    // ignore
  }
}

export function loadSettings(storage: StorageLike | null = defaultStorage()): QuestSettings {
  if (!storage) return { ...DEFAULT_SETTINGS };
  try {
    const raw = JSON.parse(storage.getItem(SETTINGS_KEY) ?? "null") as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") return { ...DEFAULT_SETTINGS };
    const out = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof QuestSettings)[]) {
      if (typeof raw[key] === "boolean") out[key] = raw[key] as boolean;
    }
    return out;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: QuestSettings, storage: StorageLike | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
