// Mission registry. Workstreams call registerMission(def) to replace the
// placeholder for their mission id; unregistered missions fall back to a
// built-in placeholder so the shell works end to end before any mission exists.

import type { MissionDef } from "./types";
import { MISSION_CATALOG, getMissionMeta } from "./places";

const registered = new Map<string, MissionDef>();

/** Placeholder loader. Kept lazy so game bundles do not pull it in. */
const placeholderLoad: MissionDef["load"] = () => import("@/components/quest/shell/placeholder-mission");

/**
 * Register (or replace) a mission. The id must exist in MISSION_CATALOG and
 * place/award must match it, otherwise it throws so mismatches fail loudly.
 */
export function registerMission(def: MissionDef): void {
  const meta = getMissionMeta(def.id);
  if (!meta) throw new Error(`unknown mission id: ${def.id}`);
  if (meta.award !== def.award || meta.place !== def.place) {
    throw new Error(`mission ${def.id} must keep place=${meta.place}, award=${meta.award}`);
  }
  registered.set(def.id, { ...def, floor: def.floor ?? meta.floor, optional: def.optional ?? meta.optional });
}

export function isMissionRegistered(id: string): boolean {
  return registered.has(id);
}

/** The mission definition to run: registered, or the placeholder built from the catalog. */
export function getMission(id: string): MissionDef | undefined {
  const reg = registered.get(id);
  if (reg) return reg;
  const meta = getMissionMeta(id);
  return meta ? { ...meta, load: placeholderLoad } : undefined;
}

export function listMissions(): MissionDef[] {
  return MISSION_CATALOG.map((x) => getMission(x.id) as MissionDef);
}

/** Test helper. */
export function resetRegistryForTests(): void {
  registered.clear();
}
