// Journey layout: places, castle floors, and which mission awards which tarot card.
// Pure data + helpers. The doc table lives in docs/scenarios/quest-cards.md.

import type { FloorId, MissionDef, PlaceId, TarotId } from "./types";
import { TAROT_IDS } from "./types";

/** Static facts about a mission. `load` is attached by the registry. */
export type MissionMeta = Omit<MissionDef, "load">;

export const PLACE_ORDER: readonly PlaceId[] = ["village", "castle", "rooftop", "harbor", "mine", "home"];

export const PLACE_LABEL: Record<PlaceId, string> = {
  village: "마을",
  castle: "성",
  rooftop: "옥상",
  harbor: "항구",
  mine: "별빛 광산",
  home: "나의 집",
};

export const FLOOR_LABEL: Record<FloorId, string> = {
  1: "달빛 정원",
  2: "두루마리 서고",
  3: "보물방",
  4: "별빛 연회장",
  5: "색채 공방",
  6: "별자리 천문대",
};

export const FLOOR_IDS: readonly FloorId[] = [1, 2, 3, 4, 5, 6];

const m = (
  id: string,
  place: PlaceId,
  title: string,
  brief: string,
  award: TarotId,
  extra: { floor?: FloorId; optional?: boolean } = {},
): MissionMeta => ({ id, place, title, brief, award, ...extra });

/** All 22 missions, journey order. Each awards exactly one distinct card. */
export const MISSION_CATALOG: readonly MissionMeta[] = [
  m("village-start", "village", "출발의 등불", "등불을 켜고 여정을 시작해요.", "fool", { optional: true }),
  m("m01-ladder", "castle", "열쇠 사다리", "사다리를 타고 올라가 열쇠를 찾아요.", "magician", { floor: 1 }),
  m("m02-books", "castle", "오행 책 분류", "오행 색에 맞게 책을 꽂아요.", "high-priestess", { floor: 2 }),
  m("m02b-shelf", "castle", "비밀 서가", "서고 안쪽에 숨은 책장을 열어요.", "hierophant", { floor: 2, optional: true }),
  m("m03-scale", "castle", "저울 맞추기", "저울이 수평이 되도록 맞춰요.", "justice", { floor: 3 }),
  m("m03b-vault", "castle", "금고 열기", "금고 속 보물을 꺼내요.", "empress", { floor: 3, optional: true }),
  m("m04-dance", "castle", "얼음 춤", "음악이 멈추면 얼음!", "lovers", { floor: 4 }),
  m("m04b-throne", "castle", "빈 옥좌", "연회장 끝 옥좌에 앉아 봐요.", "emperor", { floor: 4, optional: true }),
  m("m05-brush", "castle", "리듬 붓질", "박자에 맞춰 벽화를 칠해요.", "strength", { floor: 5 }),
  m("m05b-scaffold", "castle", "거꾸로 비계", "거꾸로 매달린 붓을 찾아요.", "hanged", { floor: 5, optional: true }),
  m("m06-stars", "castle", "별자리 잇기", "별을 이어 별자리를 그려요.", "star", { floor: 6 }),
  m("m06b-lens", "castle", "먼 렌즈", "망원경으로 먼 빛을 찾아요.", "judgement", { floor: 6, optional: true }),
  m("t1-zipline", "rooftop", "집라인 활강", "줄을 타고 내려가며 장애물을 피해요.", "chariot"),
  m("t2-umbrella", "rooftop", "우산 낙하", "바람을 타고 천천히 내려가요.", "wheel"),
  m("t3-balloon", "rooftop", "풍선 하강", "풍선으로 높이를 맞추며 내려가요.", "temperance"),
  m("b1-boat", "harbor", "물길 헤치기", "노를 저어 건너편 부두로 가요.", "moon"),
  m("b2-fog", "harbor", "안개 항로", "안개 속 등대 불빛을 따라가요.", "death", { optional: true }),
  m("mc1-minecart", "mine", "광산철도 전반", "레일을 달려 첫 체크포인트로 가요.", "hermit"),
  m("mc2-minecart", "mine", "광산철도 후반", "마지막 도약까지 달려요.", "tower"),
  m("mc3-crystal", "mine", "수정 동굴", "동굴 깊이 반짝이는 수정을 모아요.", "devil", { optional: true }),
  m("h1-homecoming", "home", "집으로", "문을 열고 집에 들어서요.", "world"),
  m("h2-hearth", "home", "벽난로 불씨", "벽난로에 불을 지펴요.", "sun", { optional: true }),
];

export const MISSION_IDS: readonly string[] = MISSION_CATALOG.map((x) => x.id);

export function getMissionMeta(id: string): MissionMeta | undefined {
  return MISSION_CATALOG.find((x) => x.id === id);
}

export function missionForCard(card: TarotId): MissionMeta {
  const found = MISSION_CATALOG.find((x) => x.award === card);
  if (!found) throw new Error(`no mission awards ${card}`);
  return found;
}

/** Missions of a place (and floor, for the castle), journey order. */
export function missionsAt(place: PlaceId, floor?: FloorId): MissionMeta[] {
  return MISSION_CATALOG.filter((x) => x.place === place && (floor === undefined || x.floor === floor));
}

const requiredAt = (place: PlaceId, floor?: FloorId) => missionsAt(place, floor).filter((x) => !x.optional);

/** The required (non-optional) cards for a place or floor. */
export function requiredCards(place: PlaceId, floor?: FloorId): TarotId[] {
  return requiredAt(place, floor).map((x) => x.award);
}

function hasAll(owned: readonly TarotId[], cards: readonly TarotId[]): boolean {
  return cards.every((c) => owned.includes(c));
}

/**
 * Rooftop needs only ONE of the three descents. Other places need all required cards.
 * Returns whether the place's own requirement is met.
 */
export function isPlaceCleared(place: PlaceId, owned: readonly TarotId[]): boolean {
  if (place === "rooftop") return requiredCards("rooftop").some((c) => owned.includes(c));
  return hasAll(owned, requiredCards(place));
}

export function isFloorCleared(floor: FloorId, owned: readonly TarotId[]): boolean {
  return hasAll(owned, requiredCards("castle", floor));
}

/** A place is open when every earlier place in the journey is cleared. Village and castle are always open. */
export function isPlaceUnlocked(place: PlaceId, owned: readonly TarotId[]): boolean {
  const idx = PLACE_ORDER.indexOf(place);
  return PLACE_ORDER.slice(0, idx).every((p) => isPlaceCleared(p, owned));
}

/** A floor is open when every lower floor is cleared (going back down is always allowed). */
export function isFloorUnlocked(floor: FloorId, owned: readonly TarotId[]): boolean {
  return FLOOR_IDS.filter((f) => f < floor).every((f) => isFloorCleared(f, owned));
}

/** Highest floor the player may stand on. */
export function highestUnlockedFloor(owned: readonly TarotId[]): FloorId {
  let top: FloorId = 1;
  for (const f of FLOOR_IDS) if (isFloorUnlocked(f, owned)) top = f;
  return top;
}

/** First place that is not yet cleared, or "home" when all are. */
export function currentPlace(owned: readonly TarotId[]): PlaceId {
  return PLACE_ORDER.find((p) => !isPlaceCleared(p, owned)) ?? "home";
}

/** The altar opens only with all 22 cards. */
export function isDeckComplete(owned: readonly TarotId[]): boolean {
  return TAROT_IDS.every((c) => owned.includes(c));
}

export function nextMissionId(owned: readonly TarotId[]): string | undefined {
  return MISSION_CATALOG.find((x) => !owned.includes(x.award))?.id;
}

export const TAROT_KO: Record<TarotId, string> = {
  fool: "바보", magician: "마법사", "high-priestess": "여사제", empress: "여황제", emperor: "황제",
  hierophant: "교황", lovers: "연인", chariot: "전차", strength: "힘", hermit: "은둔자",
  wheel: "운명의 수레바퀴", justice: "정의", hanged: "매달린 사람", death: "죽음", temperance: "절제",
  devil: "악마", tower: "탑", star: "별", moon: "달", sun: "태양", judgement: "심판", world: "세계",
};
