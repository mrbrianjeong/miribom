"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import type { QuestSettings } from "@/lib/quest/types";

// Browser-side player options. The engine workstream may later own this store; keep the key.
export const SETTINGS_KEY = "miribom:quest:settings:v1";
const EVENT = "miribom:quest-settings-change";

export const DEFAULT_SETTINGS: QuestSettings = { easyMode: false, reducedMotion: false, holdInsteadOfMash: false, tiltEnabled: false };

export function parseSettings(raw: string | null): QuestSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof QuestSettings, unknown>>;
    return {
      easyMode: v.easyMode === true,
      reducedMotion: v.reducedMotion === true,
      holdInsteadOfMash: v.holdInsteadOfMash === true,
      tiltEnabled: v.tiltEnabled === true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}
const read = () => {
  try {
    return window.localStorage.getItem(SETTINGS_KEY);
  } catch {
    return null;
  }
};

export function useQuestSettings(): [QuestSettings, (patch: Partial<QuestSettings>) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const settings = useMemo(() => parseSettings(raw), [raw]);
  const set = useCallback((patch: Partial<QuestSettings>) => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...parseSettings(read()), ...patch }));
    } catch {
      // Private mode: the option lasts until reload only.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [settings, set];
}
