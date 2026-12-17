"use client";

import { useCallback, useEffect, useState } from "react";
import type { QuestProgress, QuestSettings } from "./types";
import {
  createProgress,
  DEFAULT_SETTINGS,
  loadProgress,
  loadSettings,
  saveProgress,
  saveSettings,
} from "./progress";

/**
 * Progress + settings for this browser. Loads after mount (so server and first
 * client render match), then saves on every change. `ready` is false until loaded.
 */
export function useQuestProgress() {
  const [progress, setProgressState] = useState<QuestProgress>(createProgress);
  const [settings, setSettingsState] = useState<QuestSettings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Loading from localStorage is an external sync that can only happen after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgressState(loadProgress());
    setSettingsState(loadSettings());
    setReady(true);
  }, []);

  const update = useCallback((fn: (p: QuestProgress) => QuestProgress) => {
    setProgressState((prev) => {
      const next = fn(prev);
      if (next !== prev) saveProgress(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<QuestSettings>) => {
    setSettingsState((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  return { progress, settings, ready, update, updateSettings };
}
