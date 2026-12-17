import { getMissionMeta } from "@/lib/quest/places";
import type { MissionDef } from "@/lib/quest/types";

type Controls = NonNullable<MissionDef["controls"]>;
const LR: Controls = ["left", "right"];
const LRA: Controls = ["left", "right", "act"];
const ACT: Controls = ["act"];
const ALL: Controls = ["left", "right", "up", "down", "act"];

/** 정의(id, place, 층, 제목, 한 줄 설명, 카드)는 `lib/quest/places.ts`의 MISSION_CATALOG가 정답이다. 여기서는 불러오는 모듈과 필요한 버튼만 정한다. */
function def(id: string, controls: Controls, load: MissionDef["load"]): MissionDef {
  const meta = getMissionMeta(id);
  if (!meta) throw new Error(`MISSION_CATALOG에 없는 미션: ${id}`);
  return { ...meta, controls, load };
}

export const castleMissions: MissionDef[] = [
  def("m01-ladder", LRA, () => import("./ladder-mission")),
  def("m02-books", LR, () => import("./books-mission")),
  def("m02b-shelf", LRA, () => import("./shelf-mission")),
  def("m03-scale", ACT, () => import("./scale-mission")),
  def("m03b-vault", ACT, () => import("./vault-mission")),
  def("m04-dance", ACT, () => import("./freeze-mission")),
  def("m04b-throne", ACT, () => import("./throne-mission")),
  def("m05-brush", ACT, () => import("./rhythm-mission")),
  def("m05b-scaffold", LR, () => import("./scaffold-mission")),
  def("m06-stars", ALL, () => import("./stars-mission")),
  def("m06b-lens", ALL, () => import("./lens-mission")),
  def("t1-zipline", LR, () => import("./zipline-mission")),
  def("t2-umbrella", LRA, () => import("./umbrella-mission")),
  def("t3-balloon", LRA, () => import("./balloon-mission")),
];
