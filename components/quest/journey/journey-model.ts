// Pure rules of the journey map: stops, unlocking and the progress record.
// Nothing here touches the fortune values; cards only decorate and unlock the altar scene.

import { currentPlace, PLACE_ORDER } from "@/lib/quest/places";
import { TAROT_IDS, type PlaceId, type TarotId } from "@/lib/quest/types";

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

/** The stop the player is at: the first place whose required cards are not all owned yet. */
export function currentStop(owned: readonly TarotId[]): Stop {
  return STOP_BY_PLACE[currentPlace(owned)];
}

export function nextStop(place: PlaceId): Stop | null {
  return STOPS[stopIndex(place) + 1] ?? null;
}

export type StopState = "done" | "current" | "locked";

/** Cleared places are "done", the first uncleared one is "current", everything after is "locked". */
export function stopState(owned: readonly TarotId[], place: PlaceId): StopState {
  const here = PLACE_ORDER.indexOf(currentPlace(owned));
  const index = PLACE_ORDER.indexOf(place);
  if (index < here) return "done";
  if (index === here) return "current";
  return "locked";
}
