import { registerMission } from "@/lib/quest/registry";
import { harborMissions } from "./index";

/** shell이 앱 진입점에서 import한다. 불러오는 것만으로 미션이 등록된다. */
for (const def of harborMissions) registerMission(def);
