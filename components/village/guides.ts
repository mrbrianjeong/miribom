// The village guides in one place. The premium reading feature reads this list to
// build its character packs, so keep ids stable and keep this file free of React.

import type { BuildingId } from "./village-data";

export type GuideId = "woni" | "liv" | "minami" | "may" | "zena" | "somi";

export type GuideInfo = {
  /** Stable id. Matches `id` in the asset pack's data/npcs.json for the five members. */
  id: GuideId;
  /** Korean display name. */
  name: string;
  /** Building the guide looks after, or "plaza" for the mascot. */
  building: BuildingId | "plaza";
  /** What the guide is in charge of, one short phrase. */
  role: string;
  /** One line in the guide's own voice, a tone sample for text written in character. */
  voice: string;
  /** Main portrait, front pose. */
  src: string;
  alt: string;
  /** Strip of four expressions (smile, happy, wink, laugh), left to right. */
  faces?: string;
  /** Strip of three action poses, left to right. */
  poses?: string;
};

const G = "/game/guides";

export const GUIDES: readonly GuideInfo[] = [
  {
    id: "woni",
    name: "원이",
    building: "library",
    role: "사주 원국 · 오행 안내",
    voice: "어서 와요, 천천히 둘러봐요. 따뜻하게 맞아 드릴게요.",
    src: `${G}/woni.webp`,
    alt: "도서관 안내자 원이",
    faces: `${G}/woni-faces.webp`,
    poses: `${G}/woni-poses.webp`,
  },
  {
    id: "liv",
    name: "리브",
    building: "shop",
    role: "재물 · 커리어 안내",
    voice: "차분하게 기록을 읽어 드릴게요. 중요한 것부터 짚어 볼까요?",
    src: `${G}/liv.webp`,
    alt: "상점 안내자 리브",
    faces: `${G}/liv-faces.webp`,
    poses: `${G}/liv-poses.webp`,
  },
  {
    id: "minami",
    name: "미나미",
    building: "observatory",
    role: "월별 흐름 안내",
    voice: "한 해의 계획을 같이 세워 봐요! 달마다 어떤 일이 있을지 살펴봐요.",
    src: `${G}/minami.webp`,
    alt: "전망대 안내자 미나미",
    faces: `${G}/minami-faces.webp`,
    poses: `${G}/minami-poses.webp`,
  },
  {
    id: "may",
    name: "메이",
    building: "cafe",
    role: "연애 · 관계 안내",
    voice: "좋은 일이 가득할 거예요, 파이팅! 차 한잔하면서 얘기해요.",
    src: `${G}/may.webp`,
    alt: "카페 안내자 메이",
    faces: `${G}/may-faces.webp`,
    poses: `${G}/may-poses.webp`,
  },
  {
    id: "zena",
    name: "제나",
    building: "atelier",
    role: "자기계발 · 행운 색 안내",
    voice: "나만의 색을 같이 찾아볼까요? 올해는 이런 걸 해 보면 좋겠어요.",
    src: `${G}/zena.webp`,
    alt: "공방 안내자 제나",
    faces: `${G}/zena-faces.webp`,
    poses: `${G}/zena-poses.webp`,
  },
  {
    id: "somi",
    name: "솜이",
    building: "plaza",
    role: "마을 마스코트 · 집 안내",
    voice: "메에~ 미리봄 마을에 어서 와요! 같이 둘러봐요.",
    src: "/game/sprites/sheep.webp",
    alt: "마을 안내 마스코트 솜이",
  },
];

export const GUIDE_BY_ID = Object.fromEntries(GUIDES.map((g) => [g.id, g])) as Record<GuideId, GuideInfo>;
