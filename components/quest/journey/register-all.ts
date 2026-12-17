// Registers the missions of every workstream with the engine registry, in one place.
// "@quest-optional/*" resolves to the real module once its workstream landed and to a typed
// stand-in before that (quest-optional.mjs). A module that fails to load, or a mission the
// registry rejects, only leaves that mission on the engine's built-in placeholder.

import { registerMission } from "@/lib/quest/registry";
import type { MissionDef } from "@/lib/quest/types";

type MissionModule = Record<string, unknown>;

const SOURCES: { key: string; load: () => Promise<MissionModule> }[] = [
  { key: "castleMissions", load: () => import("@quest-optional/castle-missions") },
  { key: "harborMissions", load: () => import("@quest-optional/harbor-missions") },
  { key: "mineMissions", load: () => import("@quest-optional/mine-missions") },
];

function isMissionDef(value: unknown): value is MissionDef {
  if (!value || typeof value !== "object") return false;
  const m = value as Partial<MissionDef>;
  return typeof m.id === "string" && typeof m.place === "string" && typeof m.load === "function" && typeof m.award === "string";
}

export type RegisterResult = {
  registered: string[];
  /** Source keys whose module was missing or failed to load. */
  missing: string[];
};

let cached: Promise<RegisterResult> | null = null;

/** Loads every mission list once and registers each mission. Safe to call from several places. */
export function registerAllMissions(): Promise<RegisterResult> {
  cached ??= (async () => {
    const registered: string[] = [];
    const missing: string[] = [];
    await Promise.all(
      SOURCES.map(async (source) => {
        try {
          const list = (await source.load())[source.key];
          if (!Array.isArray(list)) throw new Error("no list");
          for (const def of list.filter(isMissionDef)) {
            try {
              registerMission(def);
              registered.push(def.id);
            } catch {
              // The registry rejects ids that do not match quest-cards.md; keep the placeholder.
            }
          }
        } catch {
          missing.push(source.key);
        }
      }),
    );
    return { registered: registered.sort(), missing };
  })();
  return cached;
}
