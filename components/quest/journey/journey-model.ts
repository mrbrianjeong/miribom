// Pure rules of the journey map: stops, unlocking and the progress record.
// Nothing here touches the fortune values; cards only decorate and unlock the altar scene.

import {
  MAX_FAILURES_BEFORE_SKIP,
  TAROT_IDS,
  type MissionDef,
  type PlaceId,
  type QuestProgress,
  type TarotId,
} from "@/lib/quest/types";

export type Stop = {
  place: PlaceId;
  label: string;
  /** One short line under the label. Never a fortune claim. */
  blurb: string;
  /** Position on the map in % of the stage: phone (tall) and PC (wide). */
  phone: { x: number; y: number };
  pc: { x: number; y: number };
  /** Route of the stop's own screen. */
  href: string;
};

/** The road, in walking order: 마을 → 성 6층 → 옥상 → 항구 → 광산 → 집. */
export const STOPS: readonly Stop[] = [
  { place: "village", label: "마을", blurb: "여정의 출발점", phone: { x: 18, y: 88 }, pc: { x: 8, y: 74 }, href: "/journey/village" },
  { place: "castle", label: "성 6층", blurb: "층마다 타로 카드 한 장", phone: { x: 72, y: 73 }, pc: { x: 24, y: 40 }, href: "/journey/place/castle" },
  { place: "rooftop", label: "옥상", blurb: "내려가는 길을 고르는 곳", phone: { x: 30, y: 58 }, pc: { x: 42, y: 64 }, href: "/journey/place/rooftop" },
  { place: "harbor", label: "항구", blurb: "배를 타고 바다 건너기", phone: { x: 70, y: 43 }, pc: { x: 59, y: 34 }, href: "/journey/place/harbor" },
  { place: "mine", label: "광산", blurb: "광산철도로 땅속 달리기", phone: { x: 28, y: 28 }, pc: { x: 76, y: 62 }, href: "/journey/place/mine" },
  { place: "home", label: "운명의 제단", blurb: "모은 카드로 운명 펼치기", phone: { x: 62, y: 11 }, pc: { x: 92, y: 30 }, href: "/journey/altar" },
] as const;

export const STOP_BY_PLACE = Object.fromEntries(STOPS.map((s) => [s.place, s])) as Record<PlaceId, Stop>;

export const TOTAL_CARDS = TAROT_IDS.length;

export function stopIndex(place: PlaceId): number {
  return STOPS.findIndex((s) => s.place === place);
}

export function nextStop(place: PlaceId): Stop | null {
  return STOPS[stopIndex(place) + 1] ?? null;
}

export type StopState = "done" | "current" | "locked";

/** A stop is open once the journey reached it. The stop the progress points at is "current". */
export function stopState(progressPlace: PlaceId, place: PlaceId): StopState {
  const reached = stopIndex(progressPlace);
  const index = stopIndex(place);
  if (index < reached) return "done";
  if (index === reached) return "current";
  return "locked";
}

export function emptyProgress(): QuestProgress {
  return { version: 1, cards: [], failures: {}, place: "village", floor: 1 };
}

const PLACES = STOPS.map((s) => s.place) as readonly string[];

/** Reads a stored value defensively: anything unexpected becomes a fresh start. */
export function parseProgress(raw: string | null): QuestProgress {
  if (!raw) return emptyProgress();
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return emptyProgress();
    const p = v as Partial<QuestProgress>;
    if (p.version !== 1) return emptyProgress();
    const cards = Array.isArray(p.cards)
      ? [...new Set(p.cards.filter((c): c is TarotId => (TAROT_IDS as readonly string[]).includes(c as string)))]
      : [];
    const failures: Record<string, number> = {};
    if (p.failures && typeof p.failures === "object") {
      for (const [k, n] of Object.entries(p.failures)) if (typeof n === "number" && n > 0) failures[k] = Math.floor(n);
    }
    const place = PLACES.includes(p.place as string) ? (p.place as PlaceId) : "village";
    const floor = typeof p.floor === "number" && p.floor >= 1 && p.floor <= 6 ? (Math.floor(p.floor) as QuestProgress["floor"]) : 1;
    const descent = p.descent === "zipline" || p.descent === "umbrella" || p.descent === "balloon" ? p.descent : undefined;
    return { version: 1, cards, failures, place, floor, ...(descent ? { descent } : {}) };
  } catch {
    return emptyProgress();
  }
}

export function hasCard(p: QuestProgress, card: TarotId): boolean {
  return p.cards.includes(card);
}

export function recordFailure(p: QuestProgress, missionId: string): QuestProgress {
  return { ...p, failures: { ...p.failures, [missionId]: (p.failures[missionId] ?? 0) + 1 } };
}

/** After enough failed tries the mission offers "그냥 받기". */
export function canTakeAnyway(p: QuestProgress, missionId: string): boolean {
  return (p.failures[missionId] ?? 0) >= MAX_FAILURES_BEFORE_SKIP;
}

/** Awards the card (once) and moves the journey forward when the place has no mission left. */
export function completeMission(p: QuestProgress, mission: MissionDef, all: readonly MissionDef[]): QuestProgress {
  const cards = p.cards.includes(mission.award) ? p.cards : [...p.cards, mission.award];
  const failures = { ...p.failures };
  delete failures[mission.id];
  let next: QuestProgress = { ...p, cards, failures };
  if (mission.floor && mission.place === "castle" && mission.floor >= next.floor && mission.floor < 6) {
    next = { ...next, floor: (mission.floor + 1) as QuestProgress["floor"] };
  }
  const placeDone = all.filter((m) => m.place === mission.place).every((m) => next.cards.includes(m.award));
  if (placeDone) {
    const following = nextStop(mission.place);
    if (following && stopIndex(following.place) > stopIndex(next.place)) next = { ...next, place: following.place };
  }
  return next;
}

/** Missions of one place in floor order. */
export function missionsOf(place: PlaceId, all: readonly MissionDef[]): MissionDef[] {
  return all.filter((m) => m.place === place).sort((a, b) => (a.floor ?? 0) - (b.floor ?? 0) || a.id.localeCompare(b.id));
}

/** The place the player should head to next: the progress stop, or the one after a finished place. */
export function destination(p: QuestProgress): Stop {
  return STOP_BY_PLACE[p.place];
}
