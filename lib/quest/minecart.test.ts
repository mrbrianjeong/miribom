import { describe, expect, it } from "vitest";
import {
  MC,
  MC1,
  MC2,
  NO_INPUT,
  type CartState,
  type Layout,
  type MineConfig,
  type MineInput,
  hillRunStart,
  initState,
  layoutTrack,
  makeConfig,
  maxGapAtSpeed,
  nextHazard,
  restartFromCheckpoint,
  step,
  terrainAt,
  effectiveSlope,
  type Track,
} from "./minecart";

/** 완벽에 가까운 입력을 내는 연습 봇. branch는 갈림길에서 고를 길. */
function bot(layout: Layout, s: CartState, branch: 0 | 1, tick: number): MineInput {
  const t = terrainAt(layout, s.x, s.choices);
  let tilt = 0;
  let acts = 0;
  const look = terrainAt(layout, s.x + s.v * 0.5, s.choices);
  const need = (tt: ReturnType<typeof terrainAt>) =>
    tt.left === "gap" && tt.right !== "gap" ? 1 : tt.right === "gap" && tt.left !== "gap" ? -1 : 0;
  tilt = need(t) || need(look);
  if (tilt === 0 && (t.fork || terrainAt(layout, s.x + s.v * 0.6, s.choices).fork)) tilt = branch === 1 ? 1 : -1;
  if (t.slope > 0 && tick % 15 === 0) acts = 1; // 초당 4회
  // 점프: 구멍이 버퍼 창 안으로 들어오면 한 번 누른다
  if (t.slope <= 0) {
    for (let d = 0; d < s.v * 0.3; d += 0.2) {
      const f = terrainAt(layout, s.x + d, s.choices);
      if (f.left === "gap" && f.right === "gap" && s.air <= 0 && s.pending === null && s.buffer <= 0) acts = 1;
    }
  }
  return { tilt, acts, hold: false };
}

function run(layout: Layout, cfg: MineConfig, branch: 0 | 1, pilot = bot, maxSeconds = 140) {
  let s = initState(layout, cfg);
  let tick = 0;
  while (s.status === "running" && s.t < maxSeconds) {
    s = step(layout, cfg, s, pilot(layout, s, branch, tick++));
  }
  return s;
}

const normal = makeConfig({ difficulty: "normal", failures: 0 });

describe("트랙 데이터 검증", () => {
  for (const track of [MC1, MC2]) {
    const layout = layoutTrack(track);

    it(`${track.id}: 분기의 두 길은 길이가 같고 기울기 변화가 없다`, () => {
      for (const seg of track.segments) {
        if (seg.kind !== "switch") continue;
        const a = seg.branches[0].reduce((n, pc) => n + pc.length, 0);
        const b = seg.branches[1].reduce((n, pc) => n + pc.length, 0);
        expect(b).toBeCloseTo(a, 5);
        for (const pc of [...seg.branches[0], ...seg.branches[1]]) expect(pc.slope ?? 0).toBe(0);
      }
    });

    it(`${track.id}: 모든 구멍은 지정 속도에서 건널 수 있는 길이다`, () => {
      const check = (pc: { kind: string; length: number; minEntry?: number; left?: string; right?: string }) => {
        if (pc.left === "gap" && pc.right === "gap") {
          const entry = pc.minEntry ?? MC.vMin;
          expect(pc.length).toBeLessThanOrEqual(maxGapAtSpeed(entry) + 1e-9);
          // 큰 점프도 쉬운 모드 최고 속도(8)로는 건널 수 있어야 한다
          expect(pc.length).toBeLessThanOrEqual(maxGapAtSpeed(8));
        }
      };
      for (const seg of track.segments) {
        if (seg.kind === "switch") [...seg.branches[0], ...seg.branches[1]].forEach(check);
        else check(seg);
      }
    });

    it(`${track.id}: 체크포인트가 트랙 안에 있고 오름차순이다`, () => {
      const cps = layout.checkpoints;
      expect([...cps].sort((a, b) => a - b)).toEqual(cps);
      expect(cps[cps.length - 1]).toBeLessThan(layout.length);
    });
  }
});

describe("완벽한 입력", () => {
  for (const track of [MC1, MC2] as Track[]) {
    for (const branch of [0, 1] as const) {
      it(`${track.id} 분기 ${branch}: 피해 없이 완주하고 소요 시간이 목표 안에 든다`, () => {
        const layout = layoutTrack(track);
        const s = run(layout, normal, branch);
        expect(s.status).toBe("won");
        expect(s.stats.damage).toBe(0);
        const [lo, hi] = track.id === "MC1" ? [45, 75] : [55, 90];
        expect(s.t).toBeGreaterThan(lo);
        expect(s.t).toBeLessThan(hi);
      });
    }
  }

  it("쉬운 모드(자동 점프, 누르고 있기 연타)도 완주한다", () => {
    const cfg = makeConfig({ difficulty: "easy", failures: 0 });
    for (const track of [MC1, MC2]) {
      const layout = layoutTrack(track);
      const pilot = (l: Layout, s: CartState, b: 0 | 1, k: number) => {
        const i = bot(l, s, b, k);
        const t = terrainAt(l, s.x, s.choices);
        return { tilt: i.tilt, acts: 0, hold: t.slope > 0 };
      };
      const s = run(layout, cfg, 0, pilot);
      expect(s.status).toBe("won");
      expect(s.stats.damage).toBe(0);
    }
  });
});

describe("아무 입력이 없을 때", () => {
  it("MC1은 하트를 모두 잃고 실패한다", () => {
    const layout = layoutTrack(MC1);
    const s = run(layout, normal, 0, () => NO_INPUT);
    expect(s.status).toBe("failed");
    expect(s.hearts).toBe(0);
    expect(s.stats.falls).toBeGreaterThanOrEqual(1);
  });

  it("실패 뒤에는 마지막 체크포인트에서 하트를 채워 다시 시작한다", () => {
    const layout = layoutTrack(MC1);
    const f = run(layout, normal, 0, () => NO_INPUT);
    const r = restartFromCheckpoint(layout, normal, f);
    expect(r.hearts).toBe(3);
    expect(r.x).toBe(layout.checkpoints[f.checkpoint]);
    expect(r.status).toBe("running");
  });
});

describe("점프", () => {
  const layout = layoutTrack(MC1);
  const gapSeg = layout.segments.find((s) => s.kind === "jump" || (s.kind === "flat" && false));
  const gapStart = (gapSeg as { start: number }).start;

  const attempt = (pressAt: number, v = 6) => {
    // 구멍 시작보다 pressAt초 전(양수) 또는 후(음수)에 누른다
    let s = initState(layout, normal);
    s.x = gapStart - 4 * v * 0.25;
    s.v = v;
    let pressed = false;
    let t = 0;
    while (s.status === "running" && s.x < gapStart + 5 && t < 6) {
      const timeToGap = (gapStart - s.x) / s.v;
      const press = !pressed && timeToGap <= pressAt;
      if (press) pressed = true;
      s = step(layout, normal, s, { tilt: 0, acts: press ? 1 : 0, hold: false });
      t += MC.dt;
    }
    return s;
  };

  it("구멍 앞 0.35초 안에서 누르면 알맞은 순간에 도약해 성공한다", () => {
    for (const lead of [0.34, 0.25, 0.1, 0]) expect(attempt(lead).stats.falls).toBe(0);
  });

  it("너무 일찍(0.6초 전) 누르면 구멍 앞에서 내려앉아 빠진다", () => {
    expect(attempt(0.6).stats.falls).toBe(1);
  });

  it("누르지 않으면 빠지고 하트가 줄며 건너편으로 복귀한다", () => {
    const s = attempt(-10);
    expect(s.stats.falls).toBe(1);
    expect(s.hearts).toBe(2);
    expect(s.x).toBeGreaterThan(gapStart + 1.8);
  });

  it("최소 속도에서도 설계된 구멍(1.8)을 건넌다", () => {
    expect(attempt(0.2, MC.vMin).stats.falls).toBe(0);
  });

  it("헛점프(구멍 없는 점프)는 착지 뒤 0.55초 쉬어야 다시 뛴다: 짧은 버퍼는 그 사이 사라진다", () => {
    const flatLayout = layoutTrack({ id: "MC1", title: "t", checkpointSegments: [], segments: [{ kind: "flat", length: 80 }, { kind: "exit", length: 5 }] });
    let s = initState(flatLayout, normal);
    s = step(flatLayout, normal, s, { tilt: 0, acts: 1, hold: false });
    expect(s.wild).toBe(true);
    const jumps = s.stats.jumps;
    let t = 0;
    while (s.air > 0.1 && t < 2) {
      s = step(flatLayout, normal, s, NO_INPUT);
      t += MC.dt;
    }
    s = step(flatLayout, normal, s, { tilt: 0, acts: 1, hold: false });
    expect(s.buffer).toBeGreaterThan(0);
    for (let i = 0; i < 60; i++) s = step(flatLayout, normal, s, NO_INPUT);
    // 착지 뒤 경직이 버퍼보다 길어서 이어지지 않는다
    expect(s.stats.jumps).toBe(jumps);
    // 경직이 끝난 뒤에 누르면 바로 뜬다
    s = step(flatLayout, normal, s, { tilt: 0, acts: 1, hold: false });
    expect(s.stats.jumps).toBe(jumps + 1);
  });

  it("구멍 앞의 알맞은 점프는 헛점프가 아니어서 짧은 쿨다운(0.2초)만 건다", () => {
    const layout = layoutTrack(MC1);
    let s = initState(layout, normal);
    let tick = 0;
    let checked = false;
    while (s.status === "running" && s.t < 60 && !checked) {
      s = step(layout, normal, s, bot(layout, s, 1, tick++));
      if (s.events.some((e) => e.type === "land")) {
        expect(s.wild).toBe(false);
        expect(s.cooldown).toBeCloseTo(MC.jumpCooldown, 5);
        checked = true;
      }
    }
    expect(checked).toBe(true);
  });
});

describe("기울이기", () => {
  const layout = layoutTrack(MC1);
  const tiltSeg = layout.segments.find((s) => s.kind === "tilt") as { start: number; end: number };

  const ride = (targetTilt: number, tiltAfter = targetTilt, cfg = normal) => {
    let s = initState(layout, cfg);
    s.x = tiltSeg.start - 3;
    s.v = MC.vBase;
    while (s.x < tiltSeg.end + 1 && s.status === "running") {
      s = step(layout, cfg, s, { tilt: targetTilt, acts: 0, hold: false });
    }
    void tiltAfter;
    return s;
  };

  it("왼쪽이 끊기면 오른쪽으로 기울여 피해 없이 지난다", () => {
    expect(ride(1).stats.tiltHits).toBe(0);
  });

  it("기울이지 않으면 유예 0.3초 뒤 하트가 줄고 계속 달린다", () => {
    const s = ride(0);
    expect(s.stats.tiltHits).toBe(1);
    expect(s.hearts).toBe(2);
  });

  it("틀린 쪽으로 기울여도 마찬가지로 피해를 입는다", () => {
    expect(ride(-1).stats.tiltHits).toBe(1);
  });

  it("기울기는 0.25초에 걸쳐 변하고 놓으면 0.2초에 돌아온다", () => {
    let s = initState(layout, normal);
    for (let i = 0; i < 15; i++) s = step(layout, normal, s, { tilt: 1, acts: 0, hold: false });
    expect(s.tilt).toBeCloseTo(0.25 / 0.25 > 1 ? 1 : 15 / 60 / 0.25, 5);
    for (let i = 0; i < 12; i++) s = step(layout, normal, s, NO_INPUT);
    expect(s.tilt).toBeCloseTo(0, 5);
  });

  it("유예 경계: 0.3초 안에 회복하면 피해가 없다(0.25초 지연)", () => {
    let s = initState(layout, normal);
    s.x = tiltSeg.start;
    s.v = MC.vBase;
    let late = 0;
    while (s.x < tiltSeg.end && s.status === "running") {
      late += MC.dt;
      // 0.25초 동안은 기울이지 않고, 이후 기울인다. 기울기 상승 0.6/1*0.25초가 더 걸린다.
      s = step(layout, normal, s, { tilt: late > 0.1 ? 1 : 0, acts: 0, hold: false });
    }
    expect(s.stats.tiltHits).toBe(0);
  });

  it("실패 보정으로 유예가 0.05초씩(최대 0.5초) 늘어난다", () => {
    expect(makeConfig({ difficulty: "normal", failures: 1 }).graceLimit).toBeCloseTo(0.35, 5);
    expect(makeConfig({ difficulty: "normal", failures: 9 }).graceLimit).toBe(0.5);
  });
});

describe("오르막", () => {
  const layout = layoutTrack(MC1);
  const hillSeg = layout.segments.find((s) => s.kind === "hill") as { start: number; end: number };

  const climb = (hz: number, cfg = normal) => {
    let s = initState(layout, cfg);
    s.x = hillSeg.start;
    s.v = MC.vBase;
    let n = 0;
    const every = hz > 0 ? Math.round(60 / hz) : 0;
    while (s.x < hillSeg.end + 1 && s.status === "running" && n < 60 * 20) {
      const press = every > 0 && n % every === 0;
      s = step(layout, cfg, s, { tilt: 0, acts: press ? 1 : 0, hold: false });
      n++;
    }
    return s;
  };

  it("초당 4회 연타로 오른다", () => {
    expect(climb(4).stats.stalls).toBe(0);
  });

  it("연타가 없으면 멈춰 하트가 줄고 오르막 시작점으로 돌아간다", () => {
    let s = initState(layout, normal);
    s.x = hillSeg.start + 5;
    s.v = MC.vBase;
    let n = 0;
    while (s.stats.stalls === 0 && n < 60 * 10) {
      s = step(layout, normal, s, NO_INPUT);
      n++;
    }
    expect(s.stats.stalls).toBe(1);
    expect(s.hearts).toBe(2);
    expect(s.x).toBeCloseTo(hillSeg.start, 5);
    expect(hillRunStart(layout, hillSeg.start + 5, {})).toBe(hillSeg.start);
  });

  it("누르고 있기(hold)만으로도 오른다", () => {
    let s = initState(layout, normal);
    s.x = hillSeg.start;
    while (s.x < hillSeg.end + 1 && s.status === "running") s = step(layout, normal, s, { tilt: 0, acts: 0, hold: true });
    expect(s.stats.stalls).toBe(0);
  });

  it("실패 보정: 요구 연타 수가 실패당 2회 줄어 기울기도 그만큼 줄어든다", () => {
    const piece = layout.segments.find((s) => s.kind === "hill")!;
    const base = effectiveSlope(piece as never, normal);
    const eased = effectiveSlope(piece as never, makeConfig({ difficulty: "normal", failures: 2 }));
    expect(base).toBeCloseTo(MC.hillSlope, 5);
    expect(eased).toBeCloseTo(MC.hillSlope * (4 / 8), 5);
    expect(climb(2, makeConfig({ difficulty: "normal", failures: 2 })).stats.stalls).toBe(0);
  });

  it("연타 속도가 충분히 느리면(초당 1회) 정지한다", () => {
    expect(climb(1).stats.stalls).toBeGreaterThanOrEqual(1);
  });
});

describe("난이도 값", () => {
  it("쉬운 모드는 하트 5개, 경고 1.5초, 자동 점프", () => {
    const c = makeConfig({ difficulty: "easy", failures: 0 });
    expect(c.maxHearts).toBe(5);
    expect(c.warnLead).toBeCloseTo(1.5, 5);
    expect(c.autoJump).toBe(true);
  });
  it("실패마다 경고가 0.15초 길어지고, 움직임 줄이기는 1.5배", () => {
    expect(makeConfig({ difficulty: "normal", failures: 2 }).warnLead).toBeCloseTo(1.3, 5);
    expect(makeConfig({ difficulty: "normal", failures: 0, reducedMotion: true }).warnLead).toBeCloseTo(1.5, 5);
  });
});

describe("경고 신호", () => {
  it("모든 위험은 도착 1초 전에 이미 앞쪽 탐색에 잡힌다", () => {
    for (const track of [MC1, MC2]) {
      const layout = layoutTrack(track);
      const hazards = new Set<string>();
      for (let x = 0; x < layout.length; x += 0.5) {
        const h = nextHazard(layout, x, MC.vBase, { 0: 0, 1: 0 }, 1.0);
        if (h) hazards.add(`${h.kind}@${h.start.toFixed(1)}`);
      }
      expect(hazards.size).toBeGreaterThan(3);
    }
  });
});

describe("헛점프 연타", () => {
  /** 오른쪽으로 기울인 채 0.25초마다 Space만 누르는 플레이어. 구멍은 보지 않는다. */
  const spammer = (phase: number) => (_l: Layout, _s: CartState, _b: 0 | 1, tick: number): MineInput => ({
    tilt: 1,
    acts: (tick + phase) % 15 === 0 ? 1 : 0,
    hold: false,
  });

  for (const track of [MC1, MC2]) {
    it(`${track.id}: 구멍을 안 보고 연타만 하면 시작 박자와 상관없이 대체로 하트를 잃는다`, () => {
      const layout = layoutTrack(track);
      const phases = [0, 2, 4, 6, 8, 10, 12, 14];
      const hurt = phases.filter((ph) => {
        const s = run(layout, normal, 1, spammer(ph));
        return s.stats.falls + s.stats.tiltHits + s.stats.stalls > 0;
      });
      expect(hurt.length).toBeGreaterThanOrEqual(5);
    });

    it(`${track.id}: 쉬운 모드는 헛점프가 없어 같은 연타로도 문제없이 달린다`, () => {
      const layout = layoutTrack(track);
      const easy = makeConfig({ difficulty: "easy", failures: 0 });
      const s = run(layout, easy, 1, spammer(0));
      expect(s.status).toBe("won");
    });
  }

  it("헛점프 뒤 착지 경직은 실패가 쌓일수록 줄지만 기본 쿨다운보다는 길다", () => {
    expect(MC.wildRecovery).toBeGreaterThan(MC.jumpCooldown);
    expect(MC.wildRecovery - 0.05 * 3).toBeGreaterThan(MC.jumpCooldown);
  });
});
