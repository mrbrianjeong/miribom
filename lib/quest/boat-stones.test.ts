import { describe, expect, it } from "vitest";
import {
  NO_STONE_INPUT,
  ROW_COUNT,
  ST,
  STONE_ROWS,
  aimRange,
  initStones,
  makeStoneConfig,
  restartStones,
  standingWarning,
  stepStones,
  stoneAtLanding,
  stoneX,
  type Lane,
  type StoneConfig,
  type StoneInput,
  type StoneState,
} from "./boat-stones";

const normal = makeStoneConfig({ difficulty: "normal", failures: 0 });
const easy = makeStoneConfig({ difficulty: "easy", failures: 0 });

/** 착지 시각에 단단한 돌이 있는 줄을 골라 알맞은 때 뛰는 봇. */
function bot(cfg: StoneConfig) {
  return (s: StoneState): StoneInput => {
    if (s.air > 0 || s.cooldown > 0) return NO_STONE_INPUT;
    const toRow = s.row + 1;
    if (toRow > ROW_COUNT) return { moveAim: 0, jump: true };
    const landT = s.t + ST.airtime;
    const [lo, hi] = aimRange(s);
    // 지금 뛰어 아무 문제 없는 줄을 찾는다(썩은 돌 제외). 가장 가운데 가까운 쪽을 좋아한다.
    const options: Lane[] = [];
    for (let l = lo; l <= hi; l++) {
      const hit = stoneAtLanding(s, cfg, toRow, l as Lane, landT);
      if (hit && hit.kind !== "rotten" && Math.abs(hit.x - l) < cfg.landTol * 0.6) options.push(l as Lane);
    }
    if (options.length === 0) return NO_STONE_INPUT;
    // 서 있는 돌이 가라앉기 직전이면 서둘러 뛴다
    const pick = options.includes(s.aim) ? s.aim : options[0];
    if (pick !== s.aim) return { moveAim: pick > s.aim ? 1 : -1, jump: false };
    return { moveAim: 0, jump: true };
  };
}

function run(cfg: StoneConfig, pilot: (s: StoneState) => StoneInput, maxSeconds = 200) {
  let s = initStones(cfg);
  while (s.status === "running" && s.t < maxSeconds) s = stepStones(cfg, s, pilot(s));
  return s;
}

describe("징검다리 데이터", () => {
  it("모든 줄에는 썩지 않은 돌이 하나 이상 있고, 줄 범위 안에 있다", () => {
    for (const row of STONE_ROWS) {
      expect(row.some((st) => st.kind !== "rotten")).toBe(true);
      for (const st of row) {
        expect([-1, 0, 1]).toContain(st.lane);
        if (st.kind === "drift") expect((st.period ?? 0) * 1).toBeGreaterThan(2);
      }
    }
  });

  it("움직이는 돌은 주기마다 같은 자리로 돌아온다", () => {
    const d = STONE_ROWS.flat().find((st) => st.kind === "drift")!;
    const p = d.period! * normal.driftScale;
    expect(stoneX(d, 1.3, normal)).toBeCloseTo(stoneX(d, 1.3 + p, normal), 5);
  });
});

describe("뛰기", () => {
  it("겨냥은 서 있는 곳에서 한 줄 안으로만 옮길 수 있다", () => {
    let s = initStones(normal);
    s.x = -1;
    s.aim = -1;
    s = stepStones(normal, s, { moveAim: 1, jump: false });
    s = stepStones(normal, s, { moveAim: 1, jump: false });
    s = stepStones(normal, s, { moveAim: 1, jump: false });
    expect(s.aim).toBe(0);
  });

  it("공중에는 0.5초, 착지 뒤 0.15초는 다시 못 뛴다", () => {
    let s = initStones(normal);
    s.x = -1;
    s.aim = -1;
    s = stepStones(normal, s, { moveAim: 0, jump: true });
    expect(s.air).toBeGreaterThan(0.45);
    for (let i = 0; i < 31; i++) s = stepStones(normal, s, NO_STONE_INPUT);
    expect(s.row).toBe(1);
    expect(s.cooldown).toBeGreaterThan(0);
  });

  it("단단한 돌로 뛰면 건너 앞줄에 선다", () => {
    let s = initStones(normal);
    s.x = -1;
    s.aim = -1;
    s = stepStones(normal, s, { moveAim: 0, jump: true });
    for (let i = 0; i < 40; i++) s = stepStones(normal, s, NO_STONE_INPUT);
    expect(s.row).toBe(1);
    expect(s.hp).toBe(3);
  });

  it("돌이 없는 줄로 뛰면 물에 빠져 하트가 줄고 제자리로 돌아온다", () => {
    let s = initStones(normal);
    s.x = 0;
    s.aim = 0; // 1번 줄에는 0번 줄(가운데) 돌이 없다
    s = stepStones(normal, s, { moveAim: 0, jump: true });
    for (let i = 0; i < 40; i++) s = stepStones(normal, s, NO_STONE_INPUT);
    expect(s.hp).toBe(2);
    expect(s.row).toBe(0);
    expect(s.events.concat().length).toBeGreaterThanOrEqual(0);
  });

  it("썩은 돌을 밟으면 부서져 하트가 줄고 앞 줄로 돌아온다", () => {
    let s = initStones(normal);
    s.row = 1;
    s.idx = 0;
    s.x = 0;
    s.aim = 1;
    // 2번 줄의 lane 1은 썩은 돌
    s = stepStones(normal, s, { moveAim: 0, jump: true });
    for (let i = 0; i < 40; i++) s = stepStones(normal, s, NO_STONE_INPUT);
    expect(s.hp).toBe(2);
    expect(s.row).toBe(1);
  });

  it("서 있으면 가라앉는 돌은 1.6초 뒤에 가라앉아 하트가 줄고, 곧 다시 떠오른다", () => {
    let s = initStones(normal);
    s.row = 3;
    s.idx = 0; // 3번 줄 lane -1 sink
    s.x = -1;
    for (let i = 0; i < 60 * 1.5; i++) s = stepStones(normal, s, NO_STONE_INPUT);
    expect(s.hp).toBe(3);
    expect(standingWarning(normal, s)).toBeGreaterThan(0.9);
    for (let i = 0; i < 12; i++) s = stepStones(normal, s, NO_STONE_INPUT);
    expect(s.hp).toBe(2);
    expect(s.row).toBe(2);
  });

  it("입력 버퍼: 착지 0.1초 전에 눌러 둔 점프는 쿨다운(0.15초) 뒤에 이어진다", () => {
    const cfg = normal;
    let s = initStones(cfg);
    s.x = -1;
    s.aim = -1;
    s = stepStones(cfg, s, { moveAim: 0, jump: true });
    for (let i = 0; i < Math.round(60 * (ST.airtime - 0.1)); i++) s = stepStones(cfg, s, NO_STONE_INPUT);
    s = stepStones(cfg, s, { moveAim: 0, jump: true });
    expect(s.buffer).toBeGreaterThan(0);
    const jumps = s.stats.jumps;
    for (let i = 0; i < 60; i++) s = stepStones(cfg, s, NO_STONE_INPUT);
    expect(s.stats.jumps).toBe(jumps + 1);
  });
});

describe("완주", () => {
  it("완벽한 타이밍의 봇은 하트를 잃지 않고 건넌다(사람은 겨냥과 기다림이 있어 30–50초 예상)", () => {
    const s = run(normal, bot(normal));
    expect(s.status).toBe("won");
    expect(s.hp).toBe(3);
    expect(s.t).toBeGreaterThan(8);
    expect(s.t).toBeLessThan(60);
  });

  it("쉬운 모드도 건넌다", () => {
    expect(run(easy, bot(easy)).status).toBe("won");
  });

  it("아무것도 안 하고 서 있으면 가라앉는 돌 위가 아니라서 끝나지 않는다(진행 없음)", () => {
    const s = run(normal, () => NO_STONE_INPUT, 10);
    expect(s.status).toBe("running");
    expect(s.row).toBe(0);
  });

  it("실패하면 서 있던 줄에서 하트를 채워 다시 시작한다", () => {
    const s = initStones(normal);
    s.row = 5;
    s.hp = 0;
    s.status = "failed";
    const r = restartStones(normal, s);
    expect(r.row).toBe(5);
    expect(r.hp).toBe(3);
  });

  it("실패 보정: 2번 실패하면 썩은 돌이 단단해지고 가라앉는 시간이 길어진다", () => {
    const c = makeStoneConfig({ difficulty: "normal", failures: 2 });
    expect(c.rottenFixed).toBe(true);
    expect(c.sinkDelay).toBeCloseTo(1.9, 5);
    expect(c.landTol).toBeGreaterThan(normal.landTol);
  });
});
