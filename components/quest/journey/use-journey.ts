"use client";

// The journey reads progress through the engine's hook (lib/quest/use-quest-progress), which
// loads after mount, so the first paint is always a fresh start and the saved value follows.
export { useQuestProgress } from "@/lib/quest/use-quest-progress";
export { clearProgress as clearJourneyProgress } from "@/lib/quest/progress";
