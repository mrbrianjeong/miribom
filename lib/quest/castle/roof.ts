import { type Dir4, nearestInDirection } from "./common";
import type { Rng } from "@/lib/game/rng";

/** 옥상: 물건 6개 중 3곳에 이동 도구가 숨어 있다. 먼저 찾은 도구로 내려간다. */
export type Descent = "zipline" | "umbrella" | "balloon";
export const DESCENTS: readonly Descent[] = ["zipline", "umbrella", "balloon"];

export type RoofSpot = { id: string; label: string; x: number; y: number };

export const ROOF_SPOTS: readonly RoofSpot[] = [
  { id: "chimney", label: "굴뚝", x: 0.18, y: 0.5 },
  { id: "flag", label: "깃발", x: 0.5, y: 0.3 },
  { id: "planter", label: "화분", x: 0.82, y: 0.55 },
  { id: "sheep", label: "양", x: 0.34, y: 0.78 },
  { id: "vent", label: "환기구", x: 0.66, y: 0.8 },
  { id: "vane", label: "바람개비", x: 0.86, y: 0.22 },
];

export const HINT_AFTER = 20;
export const GLIMMER_AFTER = 40;

export type RoofState = {
  hidden: Record<string, Descent>;
  inspected: string[];
  found: Descent | null;
  /** 마지막으로 조사한 곳에서 나온 것(없으면 null). 말풍선용. */
  lastResult: { spot: string; tool: Descent | null } | null;
};

export function initRoof(rng: Rng): RoofState {
  const ids = ROOF_SPOTS.map((s) => s.id);
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const hidden: Record<string, Descent> = {};
  DESCENTS.forEach((d, i) => {
    hidden[ids[i]] = d;
  });
  return { hidden, inspected: [], found: null, lastResult: null };
}

export function inspectSpot(s: RoofState, id: string): RoofState {
  if (s.found || !ROOF_SPOTS.some((p) => p.id === id)) return s;
  const tool = s.hidden[id] ?? null;
  return {
    ...s,
    inspected: s.inspected.includes(id) ? s.inspected : [...s.inspected, id],
    found: tool,
    lastResult: { spot: id, tool },
  };
}

/** 0: 힌트 없음, 1: 솜이가 가까운 곳을 가리킴(20초), 2: 도구가 숨은 곳이 모두 반짝임(40초). */
export function hintLevel(elapsedSeconds: number): 0 | 1 | 2 {
  if (elapsedSeconds >= GLIMMER_AFTER) return 2;
  if (elapsedSeconds >= HINT_AFTER) return 1;
  return 0;
}

/** 아직 조사하지 않은 숨은 곳 번호들. */
export function unsearchedHidden(s: RoofState): string[] {
  return Object.keys(s.hidden).filter((id) => !s.inspected.includes(id));
}

/** 솜이가 가리킬 곳: 커서에서 가장 가까운 숨은 곳. */
export function hintSpot(s: RoofState, cursor: number): string | null {
  const left = unsearchedHidden(s);
  if (left.length === 0) return null;
  const from = ROOF_SPOTS[cursor] ?? ROOF_SPOTS[0];
  let best = left[0];
  let bestD = Infinity;
  for (const id of left) {
    const p = ROOF_SPOTS.find((x) => x.id === id)!;
    const d = Math.hypot(p.x - from.x, p.y - from.y);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

export function moveRoofCursor(from: number, dir: Dir4): number {
  return nearestInDirection(ROOF_SPOTS, from, dir);
}
