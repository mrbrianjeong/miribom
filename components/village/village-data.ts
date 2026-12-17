// Static layout and copy of the village. No fortune values live here: cards read
// them from the engine result. Guide names are working titles (가칭); they are
// original and must not reuse real people or existing game characters.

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

export type Guide = {
  name: string;
  /** Image path under /game. */
  src: string;
  alt: string;
};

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

export const SOMI: Guide = { name: "솜이", src: "/game/sprites/sheep.webp", alt: "마을 안내 마스코트 솜이" };

export const BUILDINGS: Building[] = [
  {
    id: "library",
    name: "운명의 도서관",
    topic: "사주 원국 · 오행",
    guide: { name: "원이", src: "/game/guides/woni.webp", alt: "도서관 안내자 원이" },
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
    guide: { name: "미나미", src: "/game/guides/minami.webp", alt: "상점 안내자 미나미" },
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
    guide: { name: "메이", src: "/game/guides/may.webp", alt: "카페 안내자 메이" },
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
    guide: { name: "리브", src: "/game/guides/liv.webp", alt: "전망대 안내자 리브" },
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
    guide: { name: "제나", src: "/game/guides/zena.webp", alt: "공방 안내자 제나" },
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

/** Tarot art per card, under /game/tarot. Decorative only: it never changes a reading. */
export const TAROT_ART: Record<CardId, { file: string; name: string }> = {
  natal: { file: "magician", name: "The Magician" },
  luck: { file: "wheel", name: "Wheel of Fortune" },
  wealth: { file: "empress", name: "The Empress" },
  career: { file: "emperor", name: "The Emperor" },
  love: { file: "lovers", name: "The Lovers" },
  relations: { file: "high-priestess", name: "The High Priestess" },
  months: { file: "hermit", name: "The Hermit" },
  growth: { file: "fool", name: "The Fool" },
  annual: { file: "chariot", name: "The Chariot" },
  zodiac: { file: "strength", name: "Strength" },
};
export const TAROT_BASE = "/game/tarot";

/** Interior illustration shown at the top of a building dialog. */
export const ROOM_ART: Partial<Record<BuildingId, { src: string; alt: string }>> = {
  library: { src: "/game/scenes/room-library.webp", alt: "책과 별빛이 가득한 운명의 도서관 안" },
  observatory: { src: "/game/scenes/room-observatory.webp", alt: "별자리 돔 아래의 별빛 전망대 안" },
  atelier: { src: "/game/scenes/room-atelier.webp", alt: "색색의 옷과 천이 있는 컬러 공방 안" },
  cafe: { src: "/game/scenes/room-cafe.webp", alt: "디저트와 작은 무대가 있는 카페 안" },
  home: { src: "/game/scenes/room-home.webp", alt: "아늑한 나의 집 안" },
};
