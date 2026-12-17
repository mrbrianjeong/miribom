// Shared contract for the quest rebuild (journey, missions, tarot deck, destiny reveal).
// Every parallel workstream imports from here. Change it only through the base owner
// (the "quest-engine" session) so the other branches do not drift apart.

import type { FortuneResult } from "@/components/fortune/types";

/** The 22 major arcana. The id is the card's number as a string key. */
export const TAROT_IDS = [
  "fool", "magician", "high-priestess", "empress", "emperor", "hierophant",
  "lovers", "chariot", "strength", "hermit", "wheel", "justice",
  "hanged", "death", "temperance", "devil", "tower", "star",
  "moon", "sun", "judgement", "world",
] as const;
export type TarotId = (typeof TAROT_IDS)[number];

/** Places on the journey. A "place" owns one or more missions. */
export type PlaceId =
  | "village"
  | "castle"        // 6 floors, see FloorId
  | "rooftop"       // find zipline / umbrella / balloon
  | "harbor"        // boat
  | "mine"          // minecart
  | "home";         // final altar

export type FloorId = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Input is expressed as actions, not keys, so one mission works with keyboard,
 * mouse, touch and (optionally) device tilt.
 */
export type ActionName = "left" | "right" | "up" | "down" | "act" | "mash" | "hold" | "point" | "tilt";

export type ActionEvent =
  | { type: "press"; action: Exclude<ActionName, "tilt" | "point"> }
  | { type: "release"; action: Exclude<ActionName, "tilt" | "point"> }
  | { type: "tilt"; value: number } // -1 (left) .. 1 (right), continuous
  | { type: "point"; x: number; y: number }; // 0..1 inside the stage

export type MissionDifficulty = "easy" | "normal";

export type MissionProps = {
  /** Which tarot card this mission awards when it succeeds. */
  award: TarotId;
  difficulty: MissionDifficulty;
  /** Honour prefers-reduced-motion: cut flourishes, never the rules. */
  reducedMotion: boolean;
  /** Number of failed tries so far. The mission may ease up as it grows. */
  failures: number;
  onSuccess: () => void;
  onFail: () => void;
  /** Leave the mission without a result. */
  onExit: () => void;
  /**
   * Unified input (keyboard, pointer, buttons, tilt). Subscribe in an effect and
   * read `held` / `tilt` inside your frame loop. Provided by the shell.
   */
  input: ActionSource;
  /** The player replaced mashing with press-and-hold. Missions need no change: `mash` ticks keep coming. */
  holdInsteadOfMash: boolean;
};

/**
 * Input source handed to missions. Events follow these rules:
 * - `act` press/release mirror Space/Enter/click/the big button. Arrow keys give left/right/up/down.
 * - `mash` is a tick: one press immediately followed by a release per act press.
 *   With "hold instead of mash" on, holding act emits ticks at ~7/s, so one rule serves both.
 * - `hold` press fires after the act has been held HOLD_MS; its release fires with the act release.
 * - `tilt` is continuous -1..1. Held left/right buttons ramp it smoothly; device tilt feeds it directly.
 * - `point` is 0..1 inside the stage.
 */
export type ActionSource = {
  subscribe: (listener: (event: ActionEvent) => void) => () => void;
  /** Whether a button-like action is currently down. */
  isDown: (action: Exclude<ActionName, "tilt" | "point">) => boolean;
  /** Current tilt value, -1..1. */
  getTilt: () => number;
};

/** Player settings, stored in this browser only. */
export type QuestSettings = {
  easyMode: boolean;
  /** Force reduced motion on top of the OS preference. */
  reducedMotion: boolean;
  holdInsteadOfMash: boolean;
  /** Use device tilt when available (needs a user gesture to grant on iOS). */
  tiltEnabled: boolean;
};

/** A mission is a self-contained React component that fits one screen (no page scroll). */
export type MissionDef = {
  id: string;
  place: PlaceId;
  floor?: FloorId;
  title: string;
  /** One line shown before starting. Never a fortune claim. */
  brief: string;
  award: TarotId;
  /** Secret-room / bonus mission: not required to open the stairs. Defaults to false. */
  optional?: boolean;
  /** On-screen buttons the shell shows below the stage. Defaults to left, right, act. */
  controls?: ReadonlyArray<"left" | "right" | "up" | "down" | "act">;
  /** Registered by its workstream; the shell lazy-loads it. */
  load: () => Promise<{ default: React.ComponentType<MissionProps> }>;
};

/** Persisted progress (this browser only). The general reading never depends on it. */
export type QuestProgress = {
  version: 1;
  cards: TarotId[];
  /** Mission id -> failed tries, used for the "just take it" fallback after 3. */
  failures: Record<string, number>;
  place: PlaceId;
  floor: FloorId;
  /** Which way down from the rooftop the player picked. */
  descent?: "zipline" | "umbrella" | "balloon";
};

/** One drawn position in the destiny spread. */
export type SpreadSlot = {
  card: TarotId;
  /** e.g. "지난 흐름", "지금", "다가오는 흐름", or a month. */
  position: string;
  /** Short original text built from the engine result. Never a certainty claim. */
  text: string;
};

/**
 * Pure and deterministic: the same saju result always gives the same spread.
 * Implemented in lib/quest/destiny.ts by the "destiny" workstream.
 */
export type BuildDestinySpread = (result: FortuneResult) => SpreadSlot[];

export const MAX_FAILURES_BEFORE_SKIP = 3;
/** Hold time (ms) before an act press counts as `hold`. */
export const HOLD_MS = 350;
