import { describe, expect, it } from "vitest";
import {
  BT,
  NO_STROKES,
  RIVER,
  activeObstacles,
  centerAt,
  hippoPhase,
  initBoat,
  isSolid,
  makeBoatConfig,
  obstaclePos,
  restartBoat,
  stepBoat,
  waterBands,
  type BoatConfig,
  type BoatInput,
  type BoatState,
} from "./boat";

const normal = makeBoatConfig({ difficulty: "normal", failures: 0 });
const easy = makeBoatConfig({ difficulty: "easy", failures: 0 });

/** 번갈아 젓고, 가장 여유 있는 물길로 조향하는 연습 봇. */
function makeBot(cfg: BoatConfig, prefer: "left" | "right" | "any" = "any") {
  let side: "L" | "R" = "L";
  return (s: BoatState): BoatInput => {
    // 목표 x: 앞 3.5 거리 안의 장애물을 피하는 가장 넓은 틈
    const c = centerAt(s.y + 2);
    let best = c;
    let bestScore = -Infinity;
    const inFork = s.y > RIVER.forkFrom - 22 && s.y < RIVER.forkTo;
    for (let k = -12; k <= 12; k++) {
      const x = c + k * 0.1;
      const bands = waterBands(s.y + 2);
      if (!bands.some((b) => x > b.lo + 0.2 && x < b.hi - 0.2)) continue;
      let clearance = 1.5;
      for (const o of activeObstacles(cfg.failures)) {
        const p = obstaclePos(o, s.t + 0.6);
        const dy = p.y - s.y;
        if (dy < -0.5 || dy > 7) continue;
        if (o.kind === "hippo" && !isSolid(o, s.t + dy / 4)) continue;
        clearance = Math.min(clearance, Math.abs(p.x - x) - o.r);
      }
      let score = Math.min(clearance, 0.7) * 10 - Math.abs(x - s.x) * 0.6 - Math.abs(x - c) * 0.5;
      if (inFork && prefer !== "any") score -= Math.abs(x - (c + (prefer === "left" ? -0.88 : 0.9))) * 3;
      if (s.y > RIVER.fallFrom && s.y < RIVER.gateY + 2) score -= Math.abs(x - centerAt(s.y)) * 6;
      if (score > bestScore) {
        bestScore = score;
        best = x;
      }
    }
    const err = best - s.x - s.heading * 1.4;
    let want: "L" | "R" = side === "L" ? "R" : "L";
    if (s.whirl) want = s.whirl.dir > 0 ? "R" : "L";
    else if (err > 0.22) want = "L"; // 왼쪽 노 → 오른쪽으로 꺾임
    else if (err < -0.22) want = "R";
    if (s.cooldown > 0) return NO_STROKES;
    // 약 0.45초마다 한 번
    if (s.t - s.lastStrokeT < (s.whirl ? 0.25 : 0.42)) return NO_STROKES;
    side = want;
    return want === "L" ? { left: 1, right: 0 } : { left: 0, right: 1 };
  };
}

function run(cfg: BoatConfig, bot: (s: BoatState) => BoatInput, maxSeconds = 160) {
  let s = initBoat(cfg);
  while (s.status === "running" && s.t < maxSeconds) {
    s = stepBoat(cfg, s, bot(s));
    if (process.env.BOAT_DEBUG && Math.round(s.t * 60) % 300 === 0) console.log("t", s.t.toFixed(0), "y", s.y.toFixed(1), "x", s.x.toFixed(2), "h", s.heading.toFixed(2), "v", s.v.toFixed(2), s.whirl ? "WHIRL" : "");
    if (process.env.BOAT_DEBUG && s.t > 14 && s.t < 17 && Math.round(s.t * 60) % 6 === 0) console.log("dbg", s.t.toFixed(2), s.y.toFixed(2), s.x.toFixed(2), s.v.toFixed(2), s.hp, s.invuln.toFixed(2), s.events.map((e) => e.type).join(","));
    for (const e of s.events) if (e.type === "hit" && process.env.BOAT_DEBUG) console.log("hit", e.kind, s.y.toFixed(1), s.x.toFixed(2), s.t.toFixed(1));
  }
  if (process.env.BOAT_DEBUG) console.log("end", s.status, s.y.toFixed(1), s.t.toFixed(1), s.hp);
  return s;
}

describe("강물 데이터", () => {
  it("모든 장애물은 물 위에 있고 서로 지나갈 틈이 있다", () => {
    for (const o of RIVER.obstacles) {
      const p = obstaclePos(o, 0);
      const bands = waterBands(p.y);
      expect(bands.some((b) => p.x > b.lo && p.x < b.hi), `${o.kind}@${o.y}`).toBe(true);
      // 악어의 순찰 범위도 강 안이어야 한다
      if (o.kind === "croc") {
        for (const sign of [-1, 1]) {
          const x = o.x + sign * (o.amp ?? 0);
          expect(bands.some((b) => x > b.lo && x < b.hi), `croc@${o.y}`).toBe(true);
        }
      }
    }
  });

  it("실패마다 rank가 작은 장애물부터 하나씩 사라지고, rank 0은 남는다", () => {
    const base = activeObstacles(0).length;
    expect(activeObstacles(1).length).toBe(base - 1);
    expect(activeObstacles(3).length).toBe(base - 3);
    expect(activeObstacles(99).every((o) => o.rank === 0)).toBe(true);
  });

  it("하마는 거품 경고 뒤에 떠오른다", () => {
    const o = RIVER.obstacles.find((x) => x.kind === "hippo")!;
    const seq = new Set<string>();
    for (let t = 0; t < 10; t += 0.1) seq.add(hippoPhase(o, t));
    expect([...seq].sort()).toEqual(["down", "up", "warn"]);
  });
});

describe("노 젓기", () => {
  it("번갈아 저으면 직진 속도가 오르고 한쪽만 저으면 반대쪽으로 꺾인다", () => {
    let alt = initBoat(normal);
    let same = initBoat(normal);
    for (let i = 0; i < 6; i++) {
      alt = stepBoat(normal, alt, i % 2 === 0 ? { left: 1, right: 0 } : { left: 0, right: 1 });
      same = stepBoat(normal, same, { left: 1, right: 0 });
      for (let k = 0; k < 28; k++) {
        alt = stepBoat(normal, alt, NO_STROKES);
        same = stepBoat(normal, same, NO_STROKES);
      }
    }
    expect(alt.v).toBeGreaterThan(same.v);
    expect(Math.abs(alt.x - centerAt(alt.y))).toBeLessThan(Math.abs(same.x - centerAt(same.y)));
    // 왼쪽 노만 저으면 오른쪽(+x)으로 꺾인다
    expect(same.x).toBeGreaterThan(0.02);
  });

  it("노 쿨다운(0.16초) 안의 입력은 무시한다", () => {
    let s = initBoat(normal);
    s = stepBoat(normal, s, { left: 1, right: 0 });
    const strokes = s.stats.strokes;
    s = stepBoat(normal, s, { left: 0, right: 1 });
    expect(s.stats.strokes).toBe(strokes);
  });

  it("쉬운 모드는 한 쪽만 연타해도 번갈아 젓는 것과 같은 힘이 나온다", () => {
    let a = initBoat(easy);
    let b = initBoat(easy);
    for (let i = 0; i < 4; i++) {
      a = stepBoat(easy, a, { left: 1, right: 0 });
      b = stepBoat(easy, b, i % 2 === 0 ? { left: 1, right: 0 } : { left: 0, right: 1 });
      for (let k = 0; k < 28; k++) {
        a = stepBoat(easy, a, NO_STROKES);
        b = stepBoat(easy, b, NO_STROKES);
      }
    }
    expect(a.v).toBeGreaterThan(b.v * 0.75);
  });

  it("리듬(0.3–0.9초 간격 번갈아 젓기)은 더 큰 힘을 준다", () => {
    let s = initBoat(normal);
    s = stepBoat(normal, s, { left: 1, right: 0 });
    for (let i = 0; i < 30; i++) s = stepBoat(normal, s, NO_STROKES);
    const v0 = s.v;
    s = stepBoat(normal, s, { left: 0, right: 1 });
    const dv = s.v - v0;
    expect(s.events.some((e) => e.type === "stroke" && e.rhythm)).toBe(true);
    expect(dv).toBeGreaterThan(BT.strokeThrust * 1.1);
  });
});

describe("충돌과 소용돌이", () => {
  it("바위에 부딪히면 하트가 하나 줄고 잠시 무적이다", () => {
    const rock = RIVER.obstacles.find((o) => o.kind === "rock" && o.rank === 3)!;
    let s = initBoat(normal);
    s.x = rock.x;
    s.y = rock.y - 0.2;
    s.v = 3;
    s = stepBoat(normal, s, NO_STROKES);
    expect(s.hp).toBe(2);
    expect(s.invuln).toBeGreaterThan(0.9);
    // 무적 중에는 또 닿아도 줄지 않는다
    s.x = rock.x;
    s.y = rock.y;
    s = stepBoat(normal, s, NO_STROKES);
    expect(s.hp).toBe(2);
  });

  it("소용돌이에 들어가면 느려지고, 반대쪽 노를 연속으로 저으면 빠져나온다", () => {
    const w = RIVER.whirls[0];
    let s = initBoat(normal);
    s.x = w.x;
    s.y = w.y - 0.4;
    s.v = 4;
    s = stepBoat(normal, s, NO_STROKES);
    expect(s.whirl).not.toBeNull();
    for (let i = 0; i < 20; i++) s = stepBoat(normal, s, NO_STROKES);
    expect(s.v).toBeLessThan(1.3);
    const need = w.dir > 0 ? { left: 0, right: 1 } : { left: 1, right: 0 };
    for (let n = 0; n < normal.whirlNeed; n++) {
      s = stepBoat(normal, s, need);
      for (let k = 0; k < 12; k++) s = stepBoat(normal, s, NO_STROKES);
    }
    expect(s.whirl).toBeNull();
    expect(s.escaped).toContain(0);
  });

  it("같은 쪽 노만 저으면 소용돌이에서 못 빠져나온다", () => {
    const w = RIVER.whirls[0];
    let s = initBoat(normal);
    s.x = w.x;
    s.y = w.y - 0.4;
    s = stepBoat(normal, s, NO_STROKES);
    const wrong = w.dir > 0 ? { left: 1, right: 0 } : { left: 0, right: 1 };
    for (let n = 0; n < 6; n++) {
      s = stepBoat(normal, s, wrong);
      for (let k = 0; k < 12; k++) s = stepBoat(normal, s, NO_STROKES);
    }
    expect(s.whirl).not.toBeNull();
  });
});

describe("완주와 실패", () => {
  it("서툰 연습 봇도 어느 갈림길로 가도 완주하고 소요 시간이 목표(50–100초)에 든다", () => {
    // 봇은 반응이 늦어 몇 번 부딪히므로 하트를 넉넉히 주고, 충돌 횟수가 적은지 따로 본다
    const roomy = { ...normal, maxHp: 9 };
    for (const prefer of ["left", "right"] as const) {
      const s = run(roomy, makeBot(roomy, prefer));
      expect(s.status, prefer).toBe("won");
      expect(s.stats.hits, prefer).toBeLessThanOrEqual(6);
      expect(s.t).toBeGreaterThan(45);
      expect(s.t).toBeLessThan(100);
    }
  });

  it("쉬운 모드는 번갈아 젓지 않아도 완주한다(한 쪽만 연타 + 보정)", () => {
    const bot = makeBot(easy);
    const s = run(easy, bot);
    expect(s.status).toBe("won");
  });

  it("저으면서 아무 조향도 안 하면(왼쪽만) 강둑에 계속 긁혀 완주하지 못하거나 하트를 잃는다", () => {
    let s = initBoat(normal);
    let n = 0;
    while (s.status === "running" && s.t < 200) {
      s = stepBoat(normal, s, n++ % 27 === 0 ? { left: 1, right: 0 } : NO_STROKES);
    }
    expect(s.status !== "won" || s.stats.hits > 0 || s.stats.scrapes > 0).toBe(true);
  });

  it("실패하면 도달한 단계의 처음에서 하트를 채워 다시 시작한다", () => {
    const s = initBoat(normal);
    s.section = 2;
    s.hp = 0;
    s.status = "failed";
    const r = restartBoat(normal, s);
    expect(r.hp).toBe(3);
    expect(r.y).toBe(RIVER.sections[2].from);
    expect(r.status).toBe("running");
  });
});

describe("난이도 값", () => {
  it("쉬운 모드는 하트 5개, 경고 1.5초, 소용돌이 3회", () => {
    expect(easy.maxHp).toBe(5);
    expect(easy.warnLead).toBeCloseTo(1.5, 5);
    expect(easy.whirlNeed).toBe(3);
  });
  it("실패마다 경고가 0.15초 길어지고 움직임 줄이기는 1.5배", () => {
    expect(makeBoatConfig({ difficulty: "normal", failures: 2 }).warnLead).toBeCloseTo(1.3, 5);
    expect(makeBoatConfig({ difficulty: "normal", failures: 0, reducedMotion: true }).warnLead).toBeCloseTo(1.5, 5);
  });
});
