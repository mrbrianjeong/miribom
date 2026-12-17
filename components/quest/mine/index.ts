import type { MissionDef } from "@/lib/quest/types";

/** 별빛 광산의 미션. 등록은 shell 세션이 한다. 카드: MC1 대운(wheel), MC2 커리어(chariot). */
export const mineMissions: MissionDef[] = [
  {
    id: "MC1",
    place: "mine",
    title: "광산철도 전반",
    brief: "카트를 타고 끊어진 레일을 뛰어넘고, 오르막을 오르고, 갈림길을 골라 빠져나가요.",
    award: "wheel",
    load: () => import("./mc1-mission"),
  },
  {
    id: "MC2",
    place: "mine",
    title: "광산철도 후반",
    brief: "점프와 연타와 기울이기를 섞어 광산 끝의 출구 불빛까지 달려요.",
    award: "chariot",
    load: () => import("./mc2-mission"),
  },
];
