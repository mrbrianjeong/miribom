// Registers the missions of every workstream with the engine registry, in one place.
//
// - castle: registerCastleMissions() (its official entry), destiny: the home missions register
//   themselves when components/quest/destiny/register is imported.
// - harbor and mine have no register entry yet; their `harborMissions` / `mineMissions` arrays are
//   read through "@quest-optional/*", which is a typed stand-in until those modules exist
//   (quest-optional.mjs). A module that fails to load, or a mission the registry rejects, leaves
//   that mission on the engine's built-in placeholder.

import { registerCastleMissions } from "@/components/quest/castle/register";
import { registerMission } from "@/lib/quest/registry";
import type { MissionDef } from "@/lib/quest/types";

type MissionModule = Record<string, unknown>;

const ARRAY_SOURCES: { key: string; load: () => Promise<MissionModule> }[] = [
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
  /** Sources that were missing or failed to load. */
  missing: string[];
};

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
    try {
      await import("@/components/quest/destiny/register");
      registered.push("destiny");
    } catch {
      missing.push("destiny");
    }

    await Promise.all(
      ARRAY_SOURCES.map(async (source) => {
        try {
          const list = (await source.load())[source.key];
          if (!Array.isArray(list)) throw new Error("no list");
          for (const def of list.filter(isMissionDef)) {
            try {
              registerMission(def);
              registered.push(def.id);
            } catch {
              // The registry rejects ids that do not match quest-cards.md.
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
