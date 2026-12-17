// 집의 미션 두 개를 레지스트리에 등록한다. 셸이 앱 진입점에서 이 파일을 import한다.

import { registerMission } from "@/lib/quest/registry";

registerMission({
  id: "h1-homecoming",
  place: "home",
  title: "집으로",
  brief: "문을 열고 집에 들어서요.",
  award: "world",
  controls: ["act"],
  load: () => import("./mission-homecoming"),
});

registerMission({
  id: "h2-hearth",
  place: "home",
  title: "벽난로 불씨",
  brief: "벽난로에 불을 지펴요.",
  award: "sun",
  optional: true,
  controls: ["act"],
  load: () => import("./mission-hearth"),
});
