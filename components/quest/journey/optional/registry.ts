// Stand-in until the engine workstream lands (see quest-optional.mjs).
import type { MissionDef } from "@/lib/quest/types";

export function registerMission(mission: MissionDef): void {
  void mission;
}
