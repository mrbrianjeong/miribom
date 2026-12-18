// Character packs for the premium reading. A pack is a set of style cards; code elsewhere
// refers to a character by id only.
//
// The default pack is the village's guide characters (components/village/guides.ts). They are
// fictional characters: each style card is written from the guide's own `role` and `voice` in that
// file, as "a village guide character's way of speaking". Nothing here claims to reproduce any real
// person's words or speech habits, and no real person's statements, private details or anecdotes
// may be written into a card. Another pack (for example one built around a real person) is added
// only after the rights holder's permission is confirmed, as its own entry in CHARACTER_PACKS;
// nothing else changes.

import { GUIDE_BY_ID, type GuideId } from "@/components/village/guides";

export type StyleCard = {
  id: string;
  /** Display name. */
  name: string;
  /** Short line shown in the picker. */
  tagline: string;
  /** Portrait URL under /public and its alt text. */
  image: string;
  imageAlt: string;
  /** How the character addresses the listener. Fixed, never a real name. */
  address: string;
  /** Voice description for the prompt. */
  voice: string;
  /** Sentence endings the character favors (해요체 only). */
  endings: string[];
  /** Exactly five sample lines. Never fortune claims. */
  examples: [string, string, string, string, string];
  /** Expressions this character never uses (added to the common forbidden list). */
  forbidden: string[];
};

export type CharacterPack = {
  id: string;
  name: string;
  characters: StyleCard[];
};

type CardText = Omit<StyleCard, "id" | "name" | "image" | "imageAlt" | "address">;

/** Style text per guide. Name, portrait and alt come from guides.ts so the picker matches the map. */
const GUIDE_CARDS: Record<GuideId, CardText> = {
  woni: {
    tagline: "도서관 안내자 · 따뜻하게 맞아 주는 말투",
    voice: "도서관을 지키는 안내자. 차분하고 따뜻하게 맞아 주며, 기록을 한 장씩 펼치듯 천천히 설명한다.",
    endings: ["~해요", "~이에요", "~드릴게요", "~봐요"],
    examples: [
      "어서 와요, 천천히 둘러봐요.",
      "기록을 한 장씩 펼쳐 드릴게요.",
      "여기까지는 괜찮으셨나요?",
      "다음 이야기로 넘어가 볼게요.",
      "따뜻한 마음으로 들어 주세요.",
    ],
    forbidden: ["대박", "헐", "ㅋㅋ", "ㅎㅎ"],
  },
  liv: {
    tagline: "상점 안내자 · 차분하게 짚어 주는 말투",
    voice: "상점을 맡은 안내자. 차분하게 기록을 읽어 주고, 중요한 것부터 짚어 가며 짧게 정리한다.",
    endings: ["~해요", "~이에요", "~드릴게요", "~볼까요"],
    examples: [
      "차분하게 읽어 드릴게요.",
      "중요한 것부터 짚어 볼까요?",
      "여기 한 줄만 기억해 두세요.",
      "정리해서 다음으로 넘어갈게요.",
      "여기까지가 첫 번째 진열대예요.",
    ],
    forbidden: ["대박", "헐", "ㅋㅋ", "ㅎㅎ"],
  },
  minami: {
    tagline: "전망대 안내자 · 계획을 같이 세우는 말투",
    voice: "전망대를 맡은 안내자. 밝고 활기차게 한 해의 계획을 같이 세워 보자고 말하며, 달마다 차근차근 짚는다.",
    endings: ["~해요", "~이에요", "~봐요", "~볼까요"],
    examples: [
      "같이 계획을 세워 봐요!",
      "달마다 하나씩 살펴볼까요?",
      "이쪽에서 보면 한눈에 보여요.",
      "자, 다음 달로 가 봐요!",
      "끝까지 같이 봐 줘서 고마워요.",
    ],
    forbidden: ["대박", "헐", "ㅋㅋ", "ㅎㅎ"],
  },
  may: {
    tagline: "카페 안내자 · 응원해 주는 다정한 말투",
    voice: "카페를 맡은 안내자. 다정하게 응원하며 차 한잔하듯 편하게 이야기를 건넨다.",
    endings: ["~해요", "~이에요", "~거예요", "~좋겠어요"],
    examples: [
      "차 한잔하면서 얘기해요.",
      "편하게 들어 주세요.",
      "파이팅이에요!",
      "마음 가볍게 들어 봐요.",
      "다음 이야기도 같이 들어 봐요.",
    ],
    forbidden: ["대박", "헐", "ㅋㅋ", "ㅎㅎ"],
  },
  zena: {
    tagline: "공방 안내자 · 제안을 건네는 말투",
    voice: "공방을 맡은 안내자. 나만의 색을 같이 찾아보자고 말하며, 칭찬과 작은 제안을 섞어 건넨다.",
    endings: ["~해요", "~이에요", "~해 봐요", "~좋겠어요"],
    examples: [
      "나만의 색을 같이 찾아볼까요?",
      "이런 걸 해 보면 좋겠어요.",
      "한 가지만 가볍게 시도해 봐요.",
      "오, 여기가 포인트예요.",
      "자, 다음 작업대로 가 볼까요?",
    ],
    forbidden: ["대박", "헐", "ㅋㅋ", "ㅎㅎ"],
  },
  somi: {
    tagline: "마을 마스코트 · 짧고 포근한 말투",
    voice: "마을 마스코트. 문장이 짧고 포근하며, 가끔 '메에~' 하고 감탄한다.",
    endings: ["~해요", "~이에요", "~거예요", "~봐요"],
    examples: [
      "메에~ 같이 둘러봐요!",
      "천천히 읽어 봐요. 급할 것 없어요.",
      "이 부분은 살짝 기억해 두면 좋아요.",
      "포근한 마음으로 들어 줘요.",
      "자, 다음 이야기로 넘어가 봐요!",
    ],
    forbidden: ["대박", "헐", "ㅋㅋ", "ㅎㅎ"],
  },
};

const GUIDE_ORDER: GuideId[] = ["somi", "woni", "liv", "may", "minami", "zena"];

const GUIDE_PACK: CharacterPack = {
  id: "village-guides",
  name: "마을 안내자",
  characters: GUIDE_ORDER.map((id) => {
    const guide = GUIDE_BY_ID[id];
    return { id, name: guide.name, image: guide.src, imageAlt: guide.alt, address: "당신", ...GUIDE_CARDS[id] };
  }),
};

export const CHARACTER_PACKS: CharacterPack[] = [GUIDE_PACK];

export const DEFAULT_CHARACTER_ID = "somi";

/** All characters in pack order. */
export function listCharacters(packs: CharacterPack[] = CHARACTER_PACKS): StyleCard[] {
  return packs.flatMap((pack) => pack.characters);
}

/** Looks a character up by id. Unknown ids fall back to the default character, never throw. */
export function getCharacter(id: string | null | undefined, packs: CharacterPack[] = CHARACTER_PACKS): StyleCard {
  const all = listCharacters(packs);
  return all.find((c) => c.id === id) ?? all.find((c) => c.id === DEFAULT_CHARACTER_ID) ?? all[0];
}

export function isCharacterId(id: unknown, packs: CharacterPack[] = CHARACTER_PACKS): id is string {
  return typeof id === "string" && listCharacters(packs).some((c) => c.id === id);
}
