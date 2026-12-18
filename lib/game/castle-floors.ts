// The six castle floors as tile maps with hotspot slots. Each floor has its own room shape
// (courtyard circle, U corridor, square vault, ellipse hall, scaffold hall, dome). Mission ids
// are not stored here: the view maps the "main" and "bonus" slots onto MISSION_CATALOG.

import type { FloorId } from "@/lib/quest/types";

import { findTile, tileCenter, type WalkMap } from "./walk";

export type FloorSlots = {
  /** Spawn tile and the yaw the player starts with. */
  spawn: { col: number; row: number; yaw: number };
  guide: { col: number; row: number };
  main: { col: number; row: number };
  bonus: { col: number; row: number };
  up: { col: number; row: number };
  down: { col: number; row: number };
};

export type FloorLayout = {
  floor: FloorId;
  guideName: string;
  /** Short name of the room shape, for the accessible label. */
  shape: string;
  map: WalkMap;
  slots: FloorSlots;
};

const grid = (w: number, h: number, fn: (c: number, r: number) => boolean): string[] =>
  Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => (fn(c, r) ? "." : "#")).join(""));

const ellipse = (w: number, h: number, c: number, r: number) => ((c + 0.5 - w / 2) / (w / 2)) ** 2 + ((r + 0.5 - h / 2) / (h / 2)) ** 2 <= 1;

const FLOOR_LIST: FloorLayout[] = [
  {
    floor: 1,
    guideName: "솜이",
    shape: "열린 원형 마당",
    map: grid(15, 15, (c, r) => ellipse(15, 15, c, r)),
    slots: {
      spawn: { col: 7, row: 12, yaw: 0 },
      guide: { col: 4, row: 9 },
      main: { col: 7, row: 3 },
      bonus: { col: 11, row: 10 },
      up: { col: 7, row: 1 },
      down: { col: 7, row: 13 },
    },
  },
  {
    floor: 2,
    guideName: "원이",
    shape: "ㄷ자 서가 복도",
    // A U-shaped corridor, 3 tiles wide, with a bookcase block in the middle.
    map: grid(15, 13, (c, r) => !(c >= 4 && c <= 10 && r >= 3 && r <= 9) && !(c >= 5 && c <= 10 && r >= 4 && r <= 8)),
    slots: {
      spawn: { col: 1, row: 11, yaw: 0 },
      guide: { col: 1, row: 8 },
      main: { col: 7, row: 1 },
      bonus: { col: 13, row: 7 },
      up: { col: 13, row: 11 },
      down: { col: 3, row: 11 },
    },
  },
  {
    floor: 3,
    guideName: "리브",
    shape: "정사각 금고실",
    // Square vault with a heavy scale plinth in the middle.
    map: grid(13, 13, (c, r) => c >= 1 && c <= 11 && r >= 1 && r <= 11 && !(c >= 5 && c <= 7 && r >= 5 && r <= 7)),
    slots: {
      spawn: { col: 6, row: 11, yaw: 0 },
      guide: { col: 2, row: 9 },
      main: { col: 6, row: 4 },
      bonus: { col: 11, row: 2 },
      up: { col: 10, row: 11 },
      down: { col: 2, row: 11 },
    },
  },
  {
    floor: 4,
    guideName: "메이",
    shape: "타원형 연회장",
    map: grid(19, 13, (c, r) => ellipse(19, 13, c, r)),
    slots: {
      spawn: { col: 9, row: 11, yaw: 0 },
      guide: { col: 4, row: 8 },
      main: { col: 9, row: 3 },
      bonus: { col: 15, row: 5 },
      up: { col: 14, row: 10 },
      down: { col: 4, row: 10 },
    },
  },
  {
    floor: 5,
    guideName: "제나",
    shape: "비계가 선 벽화 홀",
    // Wide rectangular hall with two scaffold blocks along the north wall.
    map: grid(17, 11, (c, r) => c >= 1 && c <= 15 && r >= 1 && r <= 9 && !((c >= 3 && c <= 5 && r <= 3) || (c >= 11 && c <= 13 && r <= 3))),
    slots: {
      spawn: { col: 8, row: 9, yaw: 0 },
      guide: { col: 2, row: 7 },
      main: { col: 8, row: 2 },
      bonus: { col: 14, row: 2 },
      up: { col: 15, row: 8 },
      down: { col: 1, row: 9 },
    },
  },
  {
    floor: 6,
    guideName: "미나미",
    shape: "둥근 천문대 돔",
    map: grid(15, 15, (c, r) => ellipse(15, 15, c, r) && !(c >= 6 && c <= 8 && r >= 6 && r <= 8)),
    slots: {
      spawn: { col: 7, row: 12, yaw: 0 },
      guide: { col: 3, row: 8 },
      main: { col: 11, row: 8 },
      bonus: { col: 9, row: 3 },
      up: { col: 7, row: 1 },
      down: { col: 7, row: 13 },
    },
  },
];

export const CASTLE_FLOORS: Record<FloorId, FloorLayout> = Object.fromEntries(FLOOR_LIST.map((f) => [f.floor, f])) as Record<FloorId, FloorLayout>;

/** Meters of the center of a slot tile. */
export function slotPos(slot: { col: number; row: number }) {
  return tileCenter(slot.col, slot.row);
}

export { findTile };
