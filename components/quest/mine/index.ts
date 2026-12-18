import type { MissionDef } from "@/lib/quest/types";

/** 별빛 광산의 미션. 카드 배정은 docs/scenarios/quest-cards.md가 정답이다. */
export const mineMissions: MissionDef[] = [
  {
    id: "mc1-minecart",
    place: "mine",
    title: "광산철도 전반",
    brief: "카트를 타고 끊어진 레일을 뛰어넘고, 오르막을 오르고, 갈림길을 골라 첫 체크포인트로 가요.",
    award: "hermit",
    load: () => import("./mc1-mission"),
  },
  {
    id: "mc2-minecart",
    place: "mine",
    title: "광산철도 후반",
    brief: "점프와 연타와 기울이기를 섞어 마지막 도약까지 달려요.",
    award: "tower",
    optional: false,
    load: () => import("./mc2-mission"),
  },
  {
    id: "mc3-crystal",
    place: "mine",
    title: "수정 동굴",
    brief: "바람에 흔들리는 수정 동굴의 외나무다리를 균형 잡고 건너요.",
    award: "devil",
    optional: true,
    load: () => import("../harbor/balance-mission"),
  },
];
