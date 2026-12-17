import { describe, expect, test } from "vitest";

import { WALK_BOUNDS, WORLD, cameraLeft, clampTo, doorWithin, pushOut, resolveTarget, screenToWorld, stepToward, walkSeconds } from "./move";

const house = { x: 400, y: 300, r: 60 };

describe("범위 제한", () => {
  test("범위 밖은 가장자리로 끌어온다", () => {
    expect(clampTo({ x: -50, y: 9999 }, WALK_BOUNDS)).toEqual({ x: WALK_BOUNDS.minX, y: WALK_BOUNDS.maxY });
    expect(clampTo({ x: 500, y: 400 }, WALK_BOUNDS)).toEqual({ x: 500, y: 400 });
  });
});

describe("건물 충돌", () => {
  test("건물 안의 점은 가장자리 밖으로 밀려난다", () => {
    const p = pushOut({ x: 420, y: 300 }, [house]);
    expect(Math.hypot(p.x - house.x, p.y - house.y)).toBeCloseTo(house.r);
    expect(p.x).toBeGreaterThan(house.x);
  });
  test("건물 밖의 점은 그대로다", () => {
    expect(pushOut({ x: 600, y: 300 }, [house])).toEqual({ x: 600, y: 300 });
  });
  test("중심에 정확히 서 있으면 아래쪽으로 나온다", () => {
    expect(pushOut({ x: 400, y: 300 }, [house])).toEqual({ x: 400, y: 360 });
  });
  test("탭한 곳이 건물 안이면 건물 바로 앞으로 목표를 바꾼다", () => {
    const t = resolveTarget({ x: 410, y: 310 }, WALK_BOUNDS, [house]);
    expect(Math.hypot(t.x - house.x, t.y - house.y)).toBeGreaterThanOrEqual(house.r - 0.001);
  });
  test("가장자리 건물에 막혀도 범위 안에 선다", () => {
    const edge = { x: WALK_BOUNDS.maxX, y: WALK_BOUNDS.maxY, r: 80 };
    const t = resolveTarget({ x: WALK_BOUNDS.maxX, y: WALK_BOUNDS.maxY }, WALK_BOUNDS, [edge]);
    expect(t.x).toBeLessThanOrEqual(WALK_BOUNDS.maxX);
    expect(t.y).toBeLessThanOrEqual(WALK_BOUNDS.maxY);
    expect(Math.hypot(t.x - edge.x, t.y - edge.y)).toBeGreaterThanOrEqual(edge.r - 0.001);
  });
});

describe("걷기", () => {
  test("직선으로 속도만큼 이동하고 방향을 알려 준다", () => {
    const s = stepToward({ x: 100, y: 500 }, { x: 700, y: 500 }, 0.5, WALK_BOUNDS, [], 200);
    expect(s.pos).toEqual({ x: 200, y: 500 });
    expect(s.arrived).toBe(false);
    expect(s.facing).toBe(1);
    expect(stepToward({ x: 700, y: 500 }, { x: 100, y: 500 }, 0.1, WALK_BOUNDS, [], 200).facing).toBe(-1);
  });
  test("남은 거리가 한 걸음보다 짧으면 도착한다", () => {
    const s = stepToward({ x: 690, y: 500 }, { x: 700, y: 500 }, 1, WALK_BOUNDS, []);
    expect(s).toMatchObject({ pos: { x: 700, y: 500 }, arrived: true });
  });
  test("걷는 도중 건물 영역으로는 들어가지 않는다", () => {
    let pos = { x: 200, y: 300 };
    for (let i = 0; i < 400; i += 1) {
      const s = stepToward(pos, { x: 600, y: 300 }, 1 / 60, WALK_BOUNDS, [house]);
      pos = s.pos;
      expect(Math.hypot(pos.x - house.x, pos.y - house.y)).toBeGreaterThanOrEqual(house.r - 0.001);
    }
  });
  test("걷는 시간은 거리를 속도로 나눈 값이다", () => {
    expect(walkSeconds({ x: 0, y: 0 }, { x: 300, y: 400 }, 250)).toBe(2);
  });
});

describe("카메라", () => {
  test("지도가 화면보다 작으면 움직이지 않는다", () => {
    expect(cameraLeft(800, 0.5, 900)).toBe(0);
  });
  test("캐릭터를 가운데에 두되 지도 밖은 보이지 않는다", () => {
    const view = 343;
    const scale = 0.53;
    expect(cameraLeft(0, scale, view)).toBe(0);
    expect(cameraLeft(800, scale, view)).toBeCloseTo(800 * scale - view / 2);
    expect(cameraLeft(WORLD.width, scale, view)).toBeCloseTo(WORLD.width * scale - view);
  });
});

describe("좌표 변환과 문", () => {
  test("화면 탭 위치를 지도 좌표로 바꾼다", () => {
    expect(screenToWorld(150, 120, { left: 20, top: 20 }, 100, 0.5)).toEqual({ x: 460, y: 200 });
  });
  test("문 가까이 있을 때만 그 건물을 돌려준다", () => {
    const items = [
      { id: "a", door: { x: 100, y: 100 } },
      { id: "b", door: { x: 130, y: 100 } },
    ];
    expect(doorWithin({ x: 128, y: 100 }, items, 40)?.id).toBe("b");
    expect(doorWithin({ x: 500, y: 500 }, items, 40)).toBeNull();
  });
});
