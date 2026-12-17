import { registerMission } from "@/lib/quest/registry";
import { castleMissions } from "./missions";

let done = false;

/** 성 미션 14개를 레지스트리에 등록한다. 앱 진입점에서 한 번 부르면 된다(여러 번 불러도 안전). */
export function registerCastleMissions(): void {
  if (done) return;
  done = true;
  castleMissions.forEach(registerMission);
}
