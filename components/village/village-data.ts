// Static layout and copy of the village. No fortune values live here: cards read
// them from the engine result. Guides live in guides.ts.

import type { GameId } from "../game/types";
import { GUIDE_BY_ID, type GuideInfo } from "./guides";

export type VillageAccess = "guest" | "needs-input" | "ready";

export type BuildingId = "library" | "shop" | "cafe" | "observatory" | "atelier" | "home";

export type CardId =
  | "natal"
  | "luck"
  | "wealth"
  | "career"
  | "love"
  | "relations"
  | "months"
  | "growth"
  | "annual"
  | "zodiac";

export type Guide = GuideInfo;

export type Building = {
  id: BuildingId;
  name: string;
  /** What the building shows, one short line for the map label and the dialog. */
  topic: string;
  guide: Guide;
  cards: CardId[];
  /** Map centre in % of the scene, phone then PC. */
  phone: { x: number; y: number };
  pc: { x: number; y: number };
  /** Cards needed before the door opens. */
  unlockCards: number;
  /** Lines the guide says. Never fortune claims. */
  lines: { intro: string; done: string };
};

export const SOMI: Guide = GUIDE_BY_ID.somi;

export const BUILDINGS: Building[] = [
  {
    id: "library",
    name: "운명의 도서관",
    topic: "사주 원국 · 오행",
    guide: GUIDE_BY_ID.woni,
    cards: ["natal", "luck"],
    phone: { x: 50, y: 13 },
    pc: { x: 50, y: 17 },
    unlockCards: 0,
    lines: {
      intro: "어서 와요, {name}님! 여기는 태어난 날의 기록을 펼쳐 보는 도서관이에요.",
      done: "기록을 모두 펼쳤어요. 다른 건물도 둘러보세요!",
    },
  },
  {
    id: "shop",
    name: "행운의 상점",
    topic: "재물 · 커리어",
    guide: GUIDE_BY_ID.liv,
    cards: ["wealth", "career"],
    phone: { x: 22, y: 30 },
    pc: { x: 22, y: 36 },
    unlockCards: 0,
    lines: {
      intro: "어서 오세요! 올해 살림과 일의 흐름을 진열해 뒀어요.",
      done: "다 가져가셨네요. 또 들러 주세요!",
    },
  },
  {
    id: "cafe",
    name: "인연의 카페",
    topic: "연애 · 관계",
    guide: GUIDE_BY_ID.may,
    cards: ["love", "relations"],
    phone: { x: 78, y: 30 },
    pc: { x: 78, y: 36 },
    unlockCards: 0,
    lines: {
      intro: "따뜻한 차 한 잔 하실래요? 마음과 사람 이야기를 들려 드릴게요.",
      done: "차가 식기 전에 카드도 챙기셨네요.",
    },
  },
  {
    id: "observatory",
    name: "별빛 전망대",
    topic: "12개월 월운",
    guide: GUIDE_BY_ID.minami,
    cards: ["months"],
    phone: { x: 22, y: 72 },
    pc: { x: 22, y: 68 },
    unlockCards: 0,
    lines: {
      intro: "별이 잘 보이는 밤이에요. 2027년 열두 달을 한눈에 볼까요?",
      done: "열두 달의 별을 모두 봤어요!",
    },
  },
  {
    id: "atelier",
    name: "컬러 공방",
    topic: "자기계발",
    guide: GUIDE_BY_ID.zena,
    cards: ["growth"],
    phone: { x: 78, y: 72 },
    pc: { x: 78, y: 68 },
    unlockCards: 0,
    lines: {
      intro: "붓이랑 물감이 한가득이에요. 올해 키워 볼 나를 그려 봐요.",
      done: "멋진 작품이 완성됐어요!",
    },
  },
  {
    id: "home",
    name: "나의 집",
    topic: "종합 결과 · 기록",
    guide: SOMI,
    cards: ["annual", "zodiac"],
    phone: { x: 50, y: 87 },
    pc: { x: 50, y: 82 },
    unlockCards: 3,
    lines: {
      intro: "메에~ 집에 돌아왔네요! 모아 온 카드를 한데 모아 한 해를 정리해 봐요.",
      done: "마을을 모두 둘러봤어요. 수고했어요, {name}님!",
    },
  },
];

export const BUILDING_BY_ID: Record<BuildingId, Building> = Object.fromEntries(
  BUILDINGS.map((b) => [b.id, b]),
) as Record<BuildingId, Building>;

export const ALL_CARDS: CardId[] = BUILDINGS.flatMap((b) => b.cards);

export function buildingOfCard(card: CardId): Building {
  return BUILDINGS.find((b) => b.cards.includes(card))!;
}

export const SPRITE_BASE = "/game/sprites";

/** The 22 major arcana from the illustration set: Korean and English names, by number. */
export const MAJOR_ARCANA: readonly { ko: string; en: string }[] = [
  { ko: "바보", en: "The Fool" },
  { ko: "마법사", en: "The Magician" },
  { ko: "여사제", en: "The High Priestess" },
  { ko: "여황제", en: "The Empress" },
  { ko: "황제", en: "The Emperor" },
  { ko: "교황", en: "The Hierophant" },
  { ko: "연인", en: "The Lovers" },
  { ko: "전차", en: "The Chariot" },
  { ko: "힘", en: "Strength" },
  { ko: "은둔자", en: "The Hermit" },
  { ko: "운명의 수레바퀴", en: "Wheel of Fortune" },
  { ko: "정의", en: "Justice" },
  { ko: "매달린 사람", en: "The Hanged Man" },
  { ko: "죽음", en: "Death" },
  { ko: "절제", en: "Temperance" },
  { ko: "악마", en: "The Devil" },
  { ko: "탑", en: "The Tower" },
  { ko: "별", en: "The Star" },
  { ko: "달", en: "The Moon" },
  { ko: "태양", en: "The Sun" },
  { ko: "심판", en: "Judgement" },
  { ko: "세계", en: "The World" },
];

/** Tarot picture on each fortune card (a major arcana number). Decorative only: it never changes a reading. */
export const CARD_TAROT: Record<CardId, number> = {
  natal: 1,
  luck: 10,
  wealth: 3,
  career: 4,
  love: 6,
  relations: 2,
  months: 9,
  growth: 0,
  annual: 7,
  zodiac: 8,
};

/** Bonus pictures that open when every card of a building is collected. */
export const BUILDING_TAROT: Record<BuildingId, [number, number]> = {
  library: [11, 5],
  shop: [19, 14],
  cafe: [17, 20],
  observatory: [18, 21],
  atelier: [12, 13],
  home: [15, 16],
};

export const TAROT_BASE = "/game/tarot";
export function tarotSrc(no: number): string {
  return `${TAROT_BASE}/major-${String(no).padStart(2, "0")}.webp`;
}

/** Interior illustration shown at the top of a building dialog. */
export const ROOM_ART: Partial<Record<BuildingId, { src: string; alt: string }>> = {
  library: { src: "/game/scenes/room-library.webp", alt: "책과 별빛이 가득한 운명의 도서관 안" },
  observatory: { src: "/game/scenes/room-observatory.webp", alt: "별자리 돔 아래의 별빛 전망대 안" },
  atelier: { src: "/game/scenes/room-atelier.webp", alt: "색색의 옷과 천이 있는 컬러 공방 안" },
  cafe: { src: "/game/scenes/room-cafe.webp", alt: "디저트와 작은 무대가 있는 카페 안" },
  home: { src: "/game/scenes/room-home.webp", alt: "아늑한 나의 집 안" },
};

/** The mini game that hands out each card. Games repeat across cards, with a different title and tarot picture each time. */
export const GAME_OF_CARD: Record<CardId, GameId> = {
  natal: "flappy",
  annual: "flappy",
  love: "flappy",
  luck: "catch",
  wealth: "catch",
  growth: "catch",
  career: "whack",
  relations: "whack",
  months: "stack",
  zodiac: "stack",
};
