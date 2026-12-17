// 집의 미션 두 개. 여정 셸의 register-all이 `destinyMissions` 목록을 읽어 레지스트리에 등록한다.

import type { MissionDef } from "@/lib/quest/types";

export const destinyMissions: MissionDef[] = [
  {
    id: "h1-homecoming",
    place: "home",
    title: "집으로",
    brief: "문을 열고 집에 들어서요.",
    award: "world",
    controls: ["act"],
    load: () => import("./mission-homecoming"),
  },
  {
    id: "h2-hearth",
    place: "home",
    title: "벽난로 불씨",
    brief: "벽난로에 불을 지펴요.",
    award: "sun",
    optional: true,
    controls: ["act"],
    load: () => import("./mission-hearth"),
  },
];
