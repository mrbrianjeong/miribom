import { describe, expect, test } from "vitest";

import { diceTarget, diceWins, rollDie } from "./dice";
import { buildLadder, pickPrizes, prizeCount, traceLadder } from "./ladder";
import { RPS_LIVES, RPS_NEED, judge, nextRps, opponentHand } from "./rps";
import { mulberry32 } from "./rng";
import { JUMP_MS, jumpClears, nextSweep, ropeNext, ropePeriodMs, ropePhase, ROPE_JUMPS_NEEDED } from "./rope";
import { RED_GRACE, type RedLightState, startRedLight, stepRedLight } from "./redlight";
import { runGoal, runProgress, runWins } from "./run";

describe("가위바위보", () => {
  test("가위는 보를, 바위는 가위를, 보는 바위를 이기고 같으면 비긴다", () => {
    expect(judge("scissors", "paper")).toBe("win");
    expect(judge("rock", "scissors")).toBe("win");
    expect(judge("paper", "rock")).toBe("win");
    expect(judge("paper", "scissors")).toBe("lose");
    expect(judge("rock", "rock")).toBe("draw");
  });

  test("두 판을 먼저 이기면 성공, 두 판을 먼저 지면 실패, 비기면 이어진다", () => {
    let s = { wins: 0, losses: 0 };
    let r = nextRps(s, "draw");
    expect(r.done).toBeNull();
    r = nextRps(r, "win");
    expect(r.done).toBeNull();
    expect(nextRps(r, "win").done).toBe("win");
    expect(RPS_NEED).toBe(2);
    s = { wins: 1, losses: RPS_LIVES - 1 };
    expect(nextRps(s, "lose").done).toBe("lose");
  });

  test("상대 손은 0~1 난수로 세 손에 고르게 나뉜다", () => {
    expect(new Set([0, 0.4, 0.7, 0.999].map(opponentHand)).size).toBe(3);
  });
});

describe("주사위", () => {
  test("주사위 눈은 1~6이다", () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 200; i += 1) {
      const n = rollDie(rng);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(6);
    }
  });

  test("실패가 쌓이면 목표 합이 내려가지만 5 밑으로는 안 간다", () => {
    expect(diceTarget(0)).toBe(8);
    expect(diceTarget(2)).toBe(7);
    expect(diceTarget(99)).toBe(5);
    expect(diceWins(4, 4, 0)).toBe(true);
    expect(diceWins(3, 4, 0)).toBe(false);
    expect(diceWins(3, 4, 2)).toBe(true);
  });
});

describe("사다리", () => {
  test("어느 줄에서 출발해도 서로 다른 도착점으로 나간다", () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const ladder = buildLadder(4, 8, mulberry32(seed));
      const ends = [0, 1, 2, 3].map((s) => traceLadder(ladder, s).end);
      expect(new Set(ends).size).toBe(4);
    }
  });

  test("가로줄은 한 줄에서 서로 붙지 않는다", () => {
    const ladder = buildLadder(5, 10, mulberry32(3));
    for (const row of ladder.rungs) for (const i of row) expect(row.includes(i + 1)).toBe(false);
  });

  test("당첨 칸은 줄 수보다 적고, 실패가 쌓이면 늘어난다", () => {
    expect(prizeCount(4, 0)).toBe(1);
    expect(prizeCount(4, 4)).toBe(3);
    expect(prizeCount(4, 40)).toBe(3);
    expect(pickPrizes(4, 2, mulberry32(1)).size).toBe(2);
  });
});

describe("달리기", () => {
  test("목표 횟수는 실패마다 줄지만 18번 아래로는 안 간다", () => {
    expect(runGoal(0)).toBe(30);
    expect(runGoal(2)).toBe(22);
    expect(runGoal(10)).toBe(18);
    expect(runProgress(15, 30)).toBe(0.5);
    expect(runProgress(99, 30)).toBe(1);
    expect(runWins(30, 30)).toBe(true);
    expect(runWins(29, 30)).toBe(false);
  });
});

describe("줄넘기", () => {
  test("줄은 반 바퀴 지점에서 바닥을 쓸고, 주기마다 되풀이된다", () => {
    expect(ropePhase(500, 1000)).toBe(0.5);
    expect(nextSweep(0, 1000)).toBe(500);
    expect(nextSweep(500, 1000)).toBe(1500);
    expect(nextSweep(1200, 1000)).toBe(1500);
  });

  test("바닥을 쓸기 직전에 뛰면 넘고, 너무 일찍 또는 너무 늦게 뛰면 걸린다", () => {
    expect(jumpClears(300, 1000)).toBe(true);
    expect(jumpClears(500 - JUMP_MS + 10, 1000)).toBe(true);
    expect(jumpClears(0, 1000)).toBe(false);
    expect(jumpClears(560, 1000)).toBe(false);
  });

  test("세 번 넘으면 성공이고 한 번 걸리면 실패다", () => {
    let r = { clears: 0, done: null as "win" | "lose" | null };
    for (let i = 0; i < ROPE_JUMPS_NEEDED - 1; i += 1) r = ropeNext(r.clears, true);
    expect(r.done).toBeNull();
    expect(ropeNext(r.clears, true).done).toBe("win");
    expect(ropeNext(r.clears, false).done).toBe("lose");
    expect(ropePeriodMs(0)).toBeLessThan(ropePeriodMs(3));
  });
});

describe("무궁화 꽃이 피었습니다", () => {
  const rng = mulberry32(11);

  test("초록불에 누르고 있으면 앞으로 간다", () => {
    const s = startRedLight(rng, 0);
    const next = stepRedLight(s, 0.5, true, rng, 0);
    expect(next.pos).toBeGreaterThan(0);
    expect(next.done).toBeNull();
  });

  test("멈춰 있으면 빨간불이어도 걸리지 않는다", () => {
    let s = startRedLight(rng, 0);
    for (let i = 0; i < 600; i += 1) s = stepRedLight(s, 0.05, false, rng, 0);
    expect(s.done).toBeNull();
    expect(s.pos).toBe(0);
  });

  test("빨간불에 계속 누르고 있으면 유예 시간이 지난 뒤 걸린다", () => {
    let s: RedLightState = { ...startRedLight(rng, 0), light: "red", timer: 5 };
    s = stepRedLight(s, RED_GRACE - 0.05, true, rng, 0);
    expect(s.done).toBeNull();
    s = stepRedLight(s, 0.2, true, rng, 0);
    expect(s.done).toBe("lose");
  });

  test("끝까지 가면 성공한다", () => {
    let s = { ...startRedLight(rng, 0), pos: 0.99, timer: 5 };
    s = stepRedLight(s, 0.5, true, rng, 0);
    expect(s.done).toBe("win");
  });
});
