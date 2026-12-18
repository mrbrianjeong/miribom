import type { MissionDef } from "@/lib/quest/types";

/** 항구 미션. 카드 배정은 docs/scenarios/quest-cards.md가 정답이다. */
export const harborMissions: MissionDef[] = [
  {
    id: "b1-boat",
    place: "harbor",
    title: "물길 헤치기",
    brief: "노를 번갈아 저어 바위, 암초, 악어, 하마를 피하고 폭포 앞 가운데 물길로 들어가요.",
    award: "moon",
    load: () => import("./boat-mission"),
  },
  {
    id: "b2-fog",
    place: "harbor",
    title: "안개 항로",
    brief: "안개 속에서 움직이고 가라앉는 통나무 징검다리를 때를 보고 뛰어 건너요.",
    award: "death",
    optional: true,
    load: () => import("./stones-mission"),
  },
];
