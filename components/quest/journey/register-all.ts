// Collects the missions of every workstream in one place and registers them.
// "@quest-optional/*" resolves to the real module once its workstream landed and to a
// typed stand-in before that (quest-optional.mjs). A module that fails to load only
// leaves its place without missions instead of breaking the whole journey.

import type { MissionDef, PlaceId } from "@/lib/quest/types";

type MissionModule = Record<string, unknown>;

type Source = { key: string; places: readonly PlaceId[]; load: () => Promise<MissionModule> };

const SOURCES: Source[] = [
  { key: "castleMissions", places: ["castle", "rooftop"], load: () => import("@quest-optional/castle-missions") },
  { key: "harborMissions", places: ["harbor"], load: () => import("@quest-optional/harbor-missions") },
  { key: "mineMissions", places: ["mine"], load: () => import("@quest-optional/mine-missions") },
];

function isMissionDef(value: unknown): value is MissionDef {
  if (!value || typeof value !== "object") return false;
  const m = value as Partial<MissionDef>;
  return typeof m.id === "string" && typeof m.place === "string" && typeof m.load === "function" && typeof m.award === "string";
}

export type RegisterResult = {
  missions: MissionDef[];
  /** Source keys whose module was missing or failed to load. */
  missing: string[];
};

async function pushToEngineRegistry(missions: MissionDef[]): Promise<void> {
  try {
    const mod = (await import("@quest-optional/registry")) as { registerMission?: (m: MissionDef) => void };
    for (const m of missions) mod.registerMission?.(m);
  } catch {
    // No engine registry yet: the journey keeps its own list.
  }
}

let cached: Promise<RegisterResult> | null = null;

/** Loads every mission list once and registers it with the engine registry when that exists. */
export function registerAllMissions(): Promise<RegisterResult> {
  cached ??= (async () => {
    const missions: MissionDef[] = [];
    const missing: string[] = [];
    await Promise.all(
      SOURCES.map(async (source) => {
        try {
          const mod = await source.load();
          const list = mod[source.key];
          if (!Array.isArray(list)) throw new Error("no list");
          missions.push(...list.filter(isMissionDef));
        } catch {
          missing.push(source.key);
        }
      }),
    );
    missions.sort((a, b) => a.id.localeCompare(b.id));
    await pushToEngineRegistry(missions);
    return { missions, missing };
  })();
  return cached;
}
