// Registers the missions of every workstream with the engine registry, in one place.
//
// Each workstream exposes a register entry: castle via registerCastleMissions(), destiny / harbor /
// mine by registering their missions when the module is imported. Every entry is loaded on its own
// so one that fails to load (or a mission the registry rejects) only leaves its place on the
// engine's built-in placeholder instead of breaking the whole journey.

import { registerCastleMissions } from "@/components/quest/castle/register";

export type RegisterResult = {
  registered: string[];
  /** Entries that failed to load or register. */
  missing: string[];
};

const SIDE_EFFECT_ENTRIES: { key: string; load: () => Promise<unknown> }[] = [
  { key: "destiny", load: () => import("@/components/quest/destiny/register") },
  { key: "harbor", load: () => import("@/components/quest/harbor/register") },
  { key: "mine", load: () => import("@/components/quest/mine/register") },
];

let cached: Promise<RegisterResult> | null = null;

/** Registers every workstream's missions once. Safe to call from several places. */
export function registerAllMissions(): Promise<RegisterResult> {
  cached ??= (async () => {
    const registered: string[] = [];
    const missing: string[] = [];

    try {
      registerCastleMissions();
      registered.push("castle");
    } catch {
      missing.push("castle");
    }

    await Promise.all(
      SIDE_EFFECT_ENTRIES.map(async (entry) => {
        try {
          await entry.load();
          registered.push(entry.key);
        } catch {
          missing.push(entry.key);
        }
      }),
    );
    return { registered: registered.sort(), missing };
  })();
  return cached;
}
