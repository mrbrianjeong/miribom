import { describe, expect, test } from "vitest";

import { catchTarget, initCatch, stepCatch, BASKET_Y, JUMP_V } from "./catch";
import { PIPE_W, flap, flappyGap, flappyTarget, initFlappy, stepFlappy } from "./flappy";
import { mulberry32 } from "./rng";
import { STACK_W, dropStack, initStack, perfectWindow, stackSpeed, stepStack, stackTarget } from "./stack";
import { HOLES, WHACK_SECONDS, initWhack, stepWhack, whackHit, whackTarget } from "./whack";

const rng = () => mulberry32(5);

describe("벚꽃길 날기", () => {
  test("가만히 두면 떨어지고, 날갯짓하면 위로 오른다", () => {
    const r = rng();
    let s = initFlappy();
    s = stepFlappy(s, 0.1, 60, 0, r);
    expect(s.vy).toBeGreaterThan(0);
    const y0 = s.y;
    s = stepFlappy(flap(s), 0.1, 60, 0, r);
    expect(s.y).toBeLessThan(y0);
  });

  test("바닥에 닿으면 실패한다", () => {
    const r = rng();
    let s = initFlappy();
    for (let i = 0; i < 200 && !s.done; i += 1) s = stepFlappy(s, 0.05, 60, 0, r);
    expect(s.done).toBe("lose");
  });

  test("틈을 지나면 점수가 오르고, 목표 개수를 지나면 성공한다", () => {
    const r = rng();
    let s = { ...initFlappy(), y: 50, vy: 0, pipes: [{ x: 60 * 0.28 - PIPE_W - 6, gapY: 50, passed: false }], nextPipeIn: 99 };
    s = stepFlappy(s, 0.016, 60, 0, r);
    expect(s.score).toBe(1);
    s = { ...s, score: flappyTarget(0) - 1, pipes: [{ x: 60 * 0.28 - PIPE_W - 6, gapY: 50, passed: false }], y: 50, vy: 0 };
    expect(stepFlappy(s, 0.016, 60, 0, r).done).toBe("win");
  });

  test("파이프에 부딪히면 실패한다", () => {
    const r = rng();
    const s = { ...initFlappy(), y: 20, vy: 0, pipes: [{ x: 60 * 0.28 - 3, gapY: 70, passed: false }], nextPipeIn: 99 };
    expect(stepFlappy(s, 0.016, 60, 0, r).done).toBe("lose");
  });

  test("실패가 쌓이면 틈은 넓어지고 목표는 줄어든다", () => {
    expect(flappyGap(4)).toBeGreaterThan(flappyGap(0));
    expect(flappyTarget(4)).toBeLessThan(flappyTarget(0));
    expect(flappyGap(99)).toBeLessThanOrEqual(42);
    expect(flappyTarget(99)).toBe(3);
  });
});

describe("별 받기", () => {
  const W = 60;
  test("바구니는 방향키 입력으로 움직이고 화면 안에 머문다", () => {
    const r = rng();
    let s = initCatch(W);
    for (let i = 0; i < 100; i += 1) s = stepCatch(s, 0.05, W, { targetX: null, dir: 1 }, 0, r);
    expect(s.x).toBeLessThanOrEqual(W - 8.5 + 0.001);
    for (let i = 0; i < 200; i += 1) s = stepCatch(s, 0.05, W, { targetX: null, dir: -1 }, 0, r);
    expect(s.x).toBeGreaterThanOrEqual(8.5 - 0.001);
  });

  test("포인터 위치를 향해 따라간다", () => {
    const r = rng();
    let s = { ...initCatch(W), x: 10 };
    s = stepCatch(s, 0.1, W, { targetX: 40, dir: 0 }, 0, r);
    expect(s.x).toBeGreaterThan(10);
    expect(s.x).toBeLessThan(40);
  });

  test("보석을 받으면 점수, 먹구름을 받으면 목숨이 줄고, 목표 점수면 성공, 목숨이 0이면 실패한다", () => {
    const r = rng();
    const base = { ...initCatch(W), x: 30, spawnIn: 99 };
    const gem = { ...base, items: [{ id: 1, x: 30, y: BASKET_Y - 1, vy: 10, kind: "gem" as const, gem: 0 }] };
    expect(stepCatch(gem, 0.05, W, { targetX: null, dir: 0 }, 0, r).score).toBe(1);
    const cloud = { ...base, items: [{ id: 1, x: 30, y: BASKET_Y - 1, vy: 10, kind: "cloud" as const, gem: 0 }] };
    expect(stepCatch(cloud, 0.05, W, { targetX: null, dir: 0 }, 0, r).lives).toBe(2);
    expect(stepCatch({ ...cloud, lives: 1 }, 0.05, W, { targetX: null, dir: 0 }, 0, r).done).toBe("lose");
    expect(stepCatch({ ...gem, score: catchTarget(0) - 1 }, 0.05, W, { targetX: null, dir: 0 }, 0, r).done).toBe("win");
  });

  test("놓친 보석은 아무 벌이 없다", () => {
    const r = rng();
    const s = { ...initCatch(W), x: 5, spawnIn: 99, items: [{ id: 1, x: 55, y: 99, vy: 40, kind: "gem" as const, gem: 1 }] };
    const next = stepCatch(s, 0.5, W, { targetX: null, dir: 0 }, 0, r);
    expect(next.lives).toBe(3);
    expect(next.items).toHaveLength(0);
  });
});

describe("두더지 잡기", () => {
  test("튀어나온 양을 누르면 점수, 먹구름을 누르면 점수가 깎이고, 빈 구멍은 그대로다", () => {
    let s = initWhack();
    s = { ...s, score: 3, holes: s.holes.map((h, i) => (i === 0 ? { kind: "sheep", until: 5 } : i === 1 ? { kind: "cloud", until: 5 } : h)) };
    expect(whackHit(s, 0).score).toBe(4);
    expect(whackHit(s, 1).score).toBe(2);
    expect(whackHit(s, 2)).toBe(s);
  });

  test("시간이 지나면 구멍이 닫히고 새로 튀어나온다", () => {
    const r = rng();
    let s = initWhack();
    for (let i = 0; i < 20; i += 1) s = stepWhack(s, 0.1, 0, r);
    expect(s.holes.some((h) => h.kind === "sheep" || h.kind === "cloud")).toBe(true);
    expect(s.holes).toHaveLength(HOLES);
  });

  test("목표 점수면 성공, 시간이 끝나면 실패한다", () => {
    const r = rng();
    expect(stepWhack({ ...initWhack(), score: whackTarget(0) }, 0.1, 0, r).done).toBe("win");
    expect(stepWhack({ ...initWhack(), t: WHACK_SECONDS - 0.01 }, 0.1, 0, r).done).toBe("lose");
  });
});

describe("스택 쌓기", () => {
  test("블록은 좌우로 튕기며 움직인다", () => {
    let s = initStack();
    for (let i = 0; i < 60; i += 1) s = stepStack(s, 0.05, 0);
    expect(s.cur.x).toBeGreaterThanOrEqual(0);
    expect(s.cur.x + s.cur.w).toBeLessThanOrEqual(STACK_W + 0.001);
    expect(stackSpeed(5, 0)).toBeGreaterThan(stackSpeed(0, 0));
  });

  test("겹친 만큼만 남기고, 정확히 맞추면 폭을 그대로 둔다", () => {
    const s = initStack();
    const off = dropStack({ ...s, cur: { ...s.cur, x: 35 } }, 0);
    expect(off.layers[1]).toEqual({ x: 35, w: 40 });
    expect(off.cut?.w).toBe(10);
    const exact = dropStack({ ...s, cur: { ...s.cur, x: 25.5 } }, 0);
    expect(exact.layers[1]).toEqual({ x: 25, w: 50 });
    expect(exact.perfect).toBe(1);
    expect(exact.cut).toBeNull();
  });

  test("전혀 겹치지 않으면 실패하고, 목표 층에 닿으면 성공한다", () => {
    const s = initStack();
    expect(dropStack({ ...s, cur: { ...s.cur, x: 0, w: 20 } }, 0).done).toBe("lose");
    const near = { ...s, score: stackTarget(0) - 1, cur: { ...s.cur, x: 25 } };
    expect(dropStack(near, 0).done).toBe("win");
    expect(perfectWindow(3)).toBeGreaterThan(perfectWindow(0));
  });
});

describe("catch jump", () => {
  test("rises and comes back down, and the basket meets higher items while up", () => {
    const r = mulberry32(5);
    const W = 60;
    let s = { ...initCatch(W), x: 30, spawnIn: 99 };
    s = stepCatch(s, 0.016, W, { targetX: null, dir: 0, jump: true }, 0, r);
    expect(s.liftV).toBeGreaterThan(0);
    expect(s.liftV).toBeLessThan(JUMP_V);
    let peak = 0;
    for (let i = 0; i < 60; i += 1) {
      s = stepCatch(s, 0.016, W, { targetX: null, dir: 0 }, 0, r);
      peak = Math.max(peak, s.lift);
    }
    expect(peak).toBeGreaterThan(8);
    expect(s.lift).toBe(0);
    // an item that is above the standing basket is caught when the basket is lifted into it
    const high = { ...initCatch(W), x: 30, spawnIn: 99, lift: 10, liftV: 0, items: [{ id: 1, x: 30, y: BASKET_Y - 12, vy: 10, kind: "gem" as const, gem: 0 }] };
    expect(stepCatch(high, 0.02, W, { targetX: null, dir: 0 }, 0, r).score).toBe(1);
    const low = { ...high, lift: 0 };
    expect(stepCatch(low, 0.02, W, { targetX: null, dir: 0 }, 0, r).score).toBe(0);
  });
});
