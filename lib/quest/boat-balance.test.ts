import { describe, expect, it } from "vitest";
import {
  BL,
  CHECKPOINTS,
  GAPS,
  GUSTS,
  NO_BALANCE_INPUT,
  gapAt,
  gustAt,
  initBalance,
  makeBalanceConfig,
  nextWarning,
  restartBalance,
  stepBalance,
  type BalanceConfig,
  type BalanceInput,
  type BalanceState,
} from "./boat-balance";

const normal = makeBalanceConfig({ difficulty: "normal", failures: 0 });
const easy = makeBalanceConfig({ difficulty: "easy", failures: 0 });

/** 기울기를 되돌리는 연습 봇: 각도와 각속도를 보고 반대로 민다. 빈 판자 앞에서는 뛴다. */
function bot(cfg: BalanceConfig, quality = 1) {
  return (s: BalanceState): BalanceInput => {
    const u = Math.max(-1, Math.min(1, quality * (0.9 * s.lean + 0.55 * s.omega)));
    const gap = GAPS.find((g) => g.at > s.p && g.at - s.p <= BL.walk * 0.25);
    return { tilt: u, jump: !!gap && s.air <= 0 && s.buffer <= 0, brace: false };
  };
}

function run(cfg: BalanceConfig, pilot: (s: BalanceState) => BalanceInput, max = 200) {
  let s = initBalance(cfg);
  while (s.status === "running" && s.t < max) s = stepBalance(cfg, s, pilot(s));
  return s;
}

describe("데이터", () => {
  it("바람은 서로 겹치지 않고 다리 안에 있다", () => {
    const sorted = GUSTS.slice().sort((a, b) => a.at - b.at);
    sorted.forEach((g, i) => {
      expect(g.at + g.len).toBeLessThanOrEqual(BL.length);
      if (i > 0) expect(g.at).toBeGreaterThanOrEqual(sorted[i - 1].at + sorted[i - 1].len);
    });
  });

  it("빈 판자는 점프로 건널 수 있는 길이이고 바람과 겹치지 않는다", () => {
    for (const g of GAPS) {
      expect(g.len).toBeLessThanOrEqual(BL.leap * BL.airtime * 0.85);
      expect(GUSTS.some((w) => g.at < w.at + w.len && g.at + g.len > w.at)).toBe(false);
    }
  });

  it("체크포인트는 오름차순이고 다리 안이다", () => {
    expect([...CHECKPOINTS].sort((a, b) => a - b)).toEqual(CHECKPOINTS);
    expect(CHECKPOINTS[CHECKPOINTS.length - 1]).toBeLessThan(BL.length);
  });

  it("바람은 부드럽게 불고 끝난다", () => {
    const g = GUSTS[0];
    expect(gustAt(g.at, 1)).toBeCloseTo(0, 5);
    expect(Math.abs(gustAt(g.at + g.len / 2, 1))).toBeCloseTo(Math.abs(g.force), 5);
    expect(gustAt(g.at + g.len + 0.01, 1)).toBe(0);
  });
});

describe("균형", () => {
  it("아무것도 안 하면 몇 초 안에 떨어진다", () => {
    let s = initBalance(normal);
    let n = 0;
    while (s.stats.falls === 0 && n < 60 * 20) {
      s = stepBalance(normal, s, NO_BALANCE_INPUT);
      n++;
    }
    expect(s.stats.falls).toBe(1);
    expect(n / 60).toBeLessThan(10);
  });

  it("바람이 오른쪽으로 밀면 그냥 두면 떨어지고, 쓰러지는 쪽(오른쪽)으로 받쳐 주면 버틴다", () => {
    let held = initBalance(normal);
    held.p = GUSTS[0].at;
    let free = { ...held };
    let maxLean = 0;
    for (let i = 0; i < 180; i++) {
      held = stepBalance(normal, held, { tilt: Math.max(-1, Math.min(1, 0.9 * held.lean + 0.55 * held.omega)), jump: false, brace: false });
      free = stepBalance(normal, free, NO_BALANCE_INPUT);
      maxLean = Math.max(maxLean, held.lean);
    }
    expect(free.stats.falls).toBeGreaterThan(0);
    expect(held.stats.falls).toBe(0);
    expect(maxLean).toBeGreaterThan(0.05); // 바람에 실제로 밀렸다
  });

  it("버티기(Space 누르기)는 더 안정적이지만 천천히 걷는다", () => {
    let a = initBalance(normal);
    let b = initBalance(normal);
    for (let i = 0; i < 120; i++) {
      a = stepBalance(normal, a, { tilt: 0, jump: false, brace: true });
      b = stepBalance(normal, b, { tilt: 0, jump: false, brace: false });
    }
    expect(a.p).toBeLessThan(b.p);
    expect(Math.abs(a.lean)).toBeLessThan(Math.abs(b.lean) + 1e-9);
  });
});

describe("판자 빈 곳", () => {
  it("뛰지 않으면 빠져 하트가 줄고 체크포인트로 돌아간다", () => {
    let s = initBalance(normal);
    s.p = GAPS[0].at - 2;
    s.checkpoint = 1;
    let n = 0;
    while (s.stats.falls === 0 && n < 60 * 6) {
      // 균형은 봇이 잡고 점프만 하지 않는다
      const i = bot(normal)(s);
      s = stepBalance(normal, s, { ...i, jump: false });
      n++;
    }
    expect(s.stats.falls).toBe(1);
    expect(s.hp).toBe(2);
    expect(s.p).toBeCloseTo(CHECKPOINTS[1], 0);
  });

  it("앞 0.35초 안에 누르면 알맞은 순간에 도약해 건넌다", () => {
    for (const lead of [0.34, 0.2, 0.05]) {
      let s = initBalance(normal);
      s.p = GAPS[0].at - 3;
      s.checkpoint = 1;
      let pressed = false;
      let n = 0;
      while (s.p < GAPS[0].at + GAPS[0].len + 1 && n < 60 * 8 && s.status === "running") {
        const eta = (GAPS[0].at - s.p) / BL.walk;
        const press = !pressed && eta <= lead;
        if (press) pressed = true;
        const i = bot(normal)(s);
        s = stepBalance(normal, s, { tilt: i.tilt, jump: press, brace: false });
        n++;
      }
      expect(s.stats.falls, `lead ${lead}`).toBe(0);
    }
  });

  it("gapAt은 빈 판자 안에서만 참이다", () => {
    expect(gapAt(GAPS[0].at + 0.1)).not.toBeNull();
    expect(gapAt(GAPS[0].at - 0.1)).toBeNull();
  });
});

describe("완주", () => {
  it("연습 봇은 피해 없이 완주하고 소요 시간이 40–70초다", () => {
    const s = run(normal, bot(normal));
    expect(s.status).toBe("won");
    expect(s.stats.falls).toBe(0);
    expect(s.t).toBeGreaterThan(40);
    expect(s.t).toBeLessThan(70);
  });

  it("쉬운 모드(자동 점프)도 완주한다", () => {
    const s = run(easy, (s0) => ({ ...bot(easy)(s0), jump: false }));
    expect(s.status).toBe("won");
  });

  it("경고는 위험 1초 이상 전에 앞쪽 탐색에 잡힌다", () => {
    const s = initBalance(normal);
    s.p = GUSTS[0].at - BL.walk * 0.99;
    expect(nextWarning(s, normal)?.kind).toBe("gust");
    s.p = GAPS[0].at - BL.walk * 0.99;
    expect(nextWarning(s, normal)).not.toBeNull();
  });

  it("실패하면 체크포인트에서 하트를 채워 다시 시작한다", () => {
    const s = initBalance(normal, 2);
    s.hp = 0;
    const r = restartBalance(normal, s);
    expect(r.hp).toBe(3);
    expect(r.p).toBe(CHECKPOINTS[2]);
  });

  it("실패 보정: 바람이 약해지고 쉬운 모드는 하트 5개", () => {
    expect(makeBalanceConfig({ difficulty: "normal", failures: 3 }).gustScale).toBeLessThan(normal.gustScale);
    expect(easy.maxHp).toBe(5);
    expect(easy.warnLead).toBeCloseTo(1.5, 5);
  });
});
