"use client";

// Browser-side journey state: the saved progress and the loaded mission list.
// Progress is this browser's only (no birth data), and the general reading never reads it.

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import type { MissionDef, QuestProgress } from "@/lib/quest/types";

import { parseProgress } from "./journey-model";
import { withPlaceholders } from "./placeholder-missions";
import { registerAllMissions } from "./register-all";

export const PROGRESS_KEY = "miribom:quest:progress:v1";
const CHANGE_EVENT = "miribom:quest-progress-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(PROGRESS_KEY);
  } catch {
    return null;
  }
}

/** Removes the saved journey (used when the saved reading is deleted). */
export function clearJourneyProgress() {
  try {
    window.localStorage.removeItem(PROGRESS_KEY);
  } catch {
    // Storage can be unavailable; nothing was saved then.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Server render and first paint see a fresh start; the saved value arrives right after hydration. */
export function useQuestProgress(): {
  progress: QuestProgress;
  update: (fn: (p: QuestProgress) => QuestProgress) => void;
  reset: () => void;
} {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const progress = useMemo(() => parseProgress(raw), [raw]);

  const update = useCallback((fn: (p: QuestProgress) => QuestProgress) => {
    const next = fn(parseProgress(readRaw()));
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    } catch {
      // Private mode: the journey then lasts until the page is left.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { progress, update, reset: clearJourneyProgress };
}

export type MissionList = { loading: boolean; missions: MissionDef[]; missing: string[] };

/** Loads every workstream's missions; places whose workstream is missing get stand-in missions. */
export function useMissions(): MissionList {
  const [state, setState] = useState<MissionList>({ loading: true, missions: [], missing: [] });
  useEffect(() => {
    let alive = true;
    registerAllMissions().then((r) => {
      if (alive) setState({ loading: false, missions: withPlaceholders(r.missions), missing: r.missing });
    });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
