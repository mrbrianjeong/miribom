import type { MissionDef } from "@/lib/quest/types";

/**
 * 항구 미션. 등록은 shell 세션이 한다.
 * 카드 배정(수정 가능): 강물 배 = lovers(연애), 징검다리 = fool(첫걸음), 외나무다리 = justice(균형).
 */
export const harborMissions: MissionDef[] = [
  {
    id: "B1",
    place: "harbor",
    title: "강물 건너기",
    brief: "노를 번갈아 저어 바위, 암초, 악어, 하마를 피하고 폭포 앞 가운데 물길로 들어가요.",
    award: "lovers",
    load: () => import("./boat-mission"),
  },
  {
    id: "B2",
    place: "harbor",
    title: "나무 징검다리",
    brief: "움직이고 가라앉는 통나무 징검다리를 때를 보고 뛰어 건너요.",
    award: "fool",
    load: () => import("./stones-mission"),
  },
  {
    id: "B3",
    place: "harbor",
    title: "외나무다리",
    brief: "바람에 흔들리는 좁은 다리에서 균형을 잡고 빈 판자를 뛰어넘어요.",
    award: "justice",
    load: () => import("./balance-mission"),
  },
];
