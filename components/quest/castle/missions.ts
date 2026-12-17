import type { MissionDef } from "@/lib/quest/types";

/**
 * 성 6층과 옥상의 미션 정의. 등록은 shell 세션이 `registerMission`으로 연결한다.
 * 보상 타로는 임시 배정이다(registry/destiny가 정하면 그쪽을 따른다).
 */
export const castleMissions: MissionDef[] = [
  {
    id: "castle-f1",
    place: "castle",
    floor: 1,
    title: "열쇠 사다리",
    brief: "정원 담 앞의 사다리 길을 따라 성문 열쇠를 가진 양을 찾아요.",
    award: "fool",
    load: () => import("./ladder-mission"),
  },
  {
    id: "castle-f2",
    place: "castle",
    floor: 2,
    title: "오행 책 분류",
    brief: "떨어지는 두루마리를 목·화·토·금·수 책장에 알맞게 넣어요.",
    award: "high-priestess",
    load: () => import("./books-mission"),
  },
  {
    id: "castle-f3",
    place: "castle",
    floor: 3,
    title: "저울 맞추기",
    brief: "금화를 쌓다가 표시된 구간에서 놓아 금고를 열어요.",
    award: "emperor",
    load: () => import("./scale-mission"),
  },
  {
    id: "castle-f4",
    place: "castle",
    floor: 4,
    title: "얼음 춤",
    brief: "연회장을 걸어 메이에게 가요. 샹들리에가 켜지면 멈춰요.",
    award: "empress",
    load: () => import("./freeze-mission"),
  },
  {
    id: "castle-f5",
    place: "castle",
    floor: 5,
    title: "리듬 붓질",
    brief: "박자에 맞춰 붓질해서 벽화를 완성해요.",
    award: "magician",
    load: () => import("./rhythm-mission"),
  },
  {
    id: "castle-f6",
    place: "castle",
    floor: 6,
    title: "별자리 잇기",
    brief: "천장의 별 12개를 1월부터 12월까지 차례로 이어요.",
    award: "star",
    load: () => import("./stars-mission"),
  },
  {
    id: "castle-roof",
    place: "rooftop",
    title: "성 꼭대기에서 내려가기",
    brief: "옥상에 숨은 집라인, 우산, 풍선 중 먼저 찾은 것으로 내려가요.",
    award: "chariot",
    load: () => import("./roof-mission"),
  },
];
