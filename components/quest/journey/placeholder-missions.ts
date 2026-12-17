// Stand-in missions for places whose workstream has not landed. They keep the
// whole route playable (tap to fill a gauge) and are dropped for a place as soon
// as that place's real missions load.

import type { FloorId, MissionDef, PlaceId, TarotId } from "@/lib/quest/types";

type Seed = { place: PlaceId; floor?: FloorId; title: string; brief: string; award: TarotId };

const SEEDS: Seed[] = [
  { place: "castle", floor: 1, title: "1층 현관", brief: "성의 문을 열어요.", award: "fool" },
  { place: "castle", floor: 2, title: "2층 서재", brief: "흩어진 책장을 맞춰요.", award: "magician" },
  { place: "castle", floor: 3, title: "3층 정원", brief: "정원의 길을 따라가요.", award: "high-priestess" },
  { place: "castle", floor: 4, title: "4층 식당", brief: "식탁을 차려요.", award: "empress" },
  { place: "castle", floor: 5, title: "5층 관측실", brief: "별자리를 찾아요.", award: "emperor" },
  { place: "castle", floor: 6, title: "6층 종탑", brief: "종을 울려요.", award: "hierophant" },
  { place: "rooftop", title: "옥상 탈출", brief: "내려갈 길을 골라요.", award: "lovers" },
  { place: "harbor", title: "배 타기", brief: "파도를 넘어 바다를 건너요.", award: "chariot" },
  { place: "mine", title: "광산철도", brief: "수레를 타고 땅속을 달려요.", award: "strength" },
];

export const PLACEHOLDER_MISSIONS: MissionDef[] = SEEDS.map((s, i) => ({
  id: `placeholder-${s.place}-${s.floor ?? i}`,
  place: s.place,
  floor: s.floor,
  title: s.title,
  brief: `${s.brief} (임시 미션)`,
  award: s.award,
  load: () => import("./placeholder-mission"),
}));

/** Real missions, with stand-ins only for places that have none. */
export function withPlaceholders(real: readonly MissionDef[]): MissionDef[] {
  const covered = new Set(real.map((m) => m.place));
  return [...real, ...PLACEHOLDER_MISSIONS.filter((m) => !covered.has(m.place))];
}
