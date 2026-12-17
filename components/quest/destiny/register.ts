// 집의 미션 두 개를 레지스트리에 직접 등록하는 진입점(셸이 목록 방식을 쓰면 필요 없다).

import { registerMission } from "@/lib/quest/registry";

import { destinyMissions } from "./missions";

for (const def of destinyMissions) registerMission(def);
