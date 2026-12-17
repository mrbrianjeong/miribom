import { describe, expect, test } from "vitest";

import { BOATS } from "./map-motion";
import { PIN, PLACES } from "./village-map";

// Boxes are in screen px on a 770px wide map (PC, 1600:675 picture). The phone shows the same picture
// larger, so the same % positions only get more room.
const W = 770;
const H = (W * 675) / 1600;
type Box = { name: string; l: number; t: number; r: number; b: number };
const box = (name: string, xPct: number, yPct: number, w: number, h: number): Box => ({
  name,
  l: (xPct / 100) * W - w / 2,
  t: (yPct / 100) * H - h / 2,
  r: (xPct / 100) * W + w / 2,
  b: (yPct / 100) * H + h / 2,
});
const overlap = (a: Box, b: Box) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

describe("종이배 위치", () => {
  // Touch target: at least 44px each way.
  const boats = BOATS.map((b, i) => box(`종이배 ${i + 1}`, b.x, b.y, 56, 44));
  const others: Box[] = [
    ...Object.entries(PIN).map(([id, p]) => box(`건물 ${id}`, p.x, p.y, 120, 40)),
    ...PLACES.map((p) => box(`칩 ${p.label}`, p.x, p.y, 112, 28)),
    // Somi bubble: bottom right of the map, max 384px wide, about 56px tall, 12px inset.
    { name: "솜이 말풍선", l: W - 12 - 384, t: H - 12 - 56, r: W - 12, b: H - 12 },
    // Boat counter chip, top right.
    { name: "종이배 현황", l: W - 8 - 90, t: H * 0.025, r: W - 8, b: H * 0.025 + 24 },
    // Title plate, top left.
    { name: "제목 판", l: 12, t: 12, r: 12 + 0.22 * W + 40, b: 12 + 0.34 * H },
  ];

  test("종이배 셋은 그림 안쪽에 있다", () => {
    for (const b of boats) {
      expect(b.l).toBeGreaterThanOrEqual(0);
      expect(b.r).toBeLessThanOrEqual(W);
      expect(b.t).toBeGreaterThanOrEqual(0);
      expect(b.b).toBeLessThanOrEqual(H);
    }
  });

  test("종이배끼리 겹치지 않는다", () => {
    for (let i = 0; i < boats.length; i += 1) for (let j = i + 1; j < boats.length; j += 1) expect(overlap(boats[i], boats[j])).toBe(false);
  });

  test("종이배는 건물 버튼, 지도 칩, 말풍선과 겹치지 않는다", () => {
    for (const b of boats) for (const o of others) expect(overlap(b, o), `${b.name} ↔ ${o.name}`).toBe(false);
  });
});
