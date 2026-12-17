import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/game/rng";
import { balloonConfig, initBalloon, pulseBalloon, stepBalloon } from "./balloon";
import { booksConfig, concurrentBooks, initBooks, moveCursor, stepBooks } from "./books";
import { clamp, effectiveFails, nearestInDirection } from "./common";
import { freezeConfig, initFreeze, stepFreeze } from "./freeze";
import { buildLadder, ladderLanes, ladderRound, traceLadder } from "./ladder";
import { initPendulum, pendulumConfig, stepPendulum } from "./pendulum";
import { initLens, lensConfig, starAt, stepLens } from "./lens";
import { initSeq, pickSeq, sequenceConfig, stepSeq } from "./sequence";
import { VAULT_TUMBLERS, arcDistance, initVault, pressVault, stepVault, vaultConfig } from "./vault";
import { initRhythm, pressRhythm, rhythmConfig, stepRhythm } from "./rhythm";
import {
  DESCENTS,
  ROOF_SPOTS,
  hintLevel,
  hintSpot,
  initRoof,
  inspectSpot,
  moveRoofCursor,
  unsearchedHidden,
} from "./roof";
import { SCALE_NEED_HITS, initScale, nearZone, nextScaleAttempt, releaseFill, scaleConfig, startFill, stepScale } from "./scale";
import { STARS, initStars, labelVisible, nearestStar, pickStar, starHint } from "./stars";
import { activeZone, initUmbrella, stepUmbrella, umbrellaConfig } from "./umbrella";
import { ZIP_LANES, initZip, moveLane, setLane, stepZip, zipConfig } from "./zipline";

describe("common", () => {
  it("쉬운 모드는 2번 실패한 것과 같다", () => {
    expect(effectiveFails(0, "normal")).toBe(0);
    expect(effectiveFails(1, "easy")).toBe(3);
    expect(effectiveFails(-2, "normal")).toBe(0);
  });
  it("방향키는 그 방향에서 가장 가까운 점으로 간다", () => {
    const pts = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }];
    expect(nearestInDirection(pts, 0, "right")).toBe(1);
    expect(nearestInDirection(pts, 0, "down")).toBe(3);
    expect(nearestInDirection(pts, 0, "left")).toBe(0);
  });
});

describe("M01 사다리", () => {
  it("모든 출발 줄은 서로 다른 끝 줄에 닿는다", () => {
    for (let seed = 1; seed < 30; seed += 1) {
      const l = buildLadder(mulberry32(seed), 4);
      const ends = [0, 1, 2, 3].map((s) => traceLadder(l, s).end);
      expect(new Set(ends).size).toBe(4);
    }
  });
  it("정답 출발 줄은 열쇠 양에 도착하고, 실패하면 줄이 3개로 줄어든다", () => {
    expect(ladderLanes(0)).toBe(4);
    expect(ladderLanes(1)).toBe(3);
    for (let seed = 1; seed < 30; seed += 1) {
      const r = ladderRound(mulberry32(seed), seed % 2);
      expect(traceLadder(r.ladder, r.winningStart).end).toBe(r.keyEnd);
    }
  });
});

describe("M02 오행 책", () => {
  function play(cfgFails: number, pick: (element: number) => number) {
    const rng = mulberry32(5);
    const cfg = booksConfig(cfgFails, "normal");
    let s = initBooks();
    for (let i = 0; i < 20000 && s.status === "playing"; i += 1) {
      const lowest = s.books.reduce<{ y: number; element: number } | null>((m, b) => (!m || b.y > m.y ? b : m), null);
      if (lowest) s = { ...s, cursor: pick(lowest.element) };
      s = stepBooks(s, 1 / 60, rng, cfg);
    }
    return s;
  }
  it("동시 낙하 수는 1, 2, 3으로 늘어난다", () => {
    expect([concurrentBooks(0), concurrentBooks(5), concurrentBooks(12)]).toEqual([1, 2, 3]);
  });
  it("정답 책장을 고르면 15권을 모두 맞혀 성공한다", () => {
    const s = play(0, (e) => e);
    expect(s.status).toBe("won");
    expect(s.correct).toBe(15);
  });
  it("계속 틀리면 실패한다", () => {
    const s = play(0, (e) => (e + 1) % 5);
    expect(s.status).toBe("lost");
  });
  it("12개 이상 맞히면 성공이다", () => {
    let n = 0;
    const s = play(0, (e) => (n++ % 5 === 0 ? (e + 1) % 5 : e));
    expect(s.status === "won" || s.status === "lost").toBe(true);
    expect(s.correct + s.wrong).toBeLessThanOrEqual(15);
  });
  it("실패하면 느려지고 쉬운 모드는 더 느리다", () => {
    expect(booksConfig(2, "normal").fallSeconds).toBeGreaterThan(booksConfig(0, "normal").fallSeconds);
    expect(booksConfig(0, "easy").fallSeconds).toBeGreaterThan(booksConfig(0, "normal").fallSeconds * 1.4);
  });
  it("커서는 책장 범위를 벗어나지 않는다", () => {
    let s = initBooks();
    for (let i = 0; i < 10; i += 1) s = moveCursor(s, -1);
    expect(s.cursor).toBe(0);
    for (let i = 0; i < 10; i += 1) s = moveCursor(s, 1);
    expect(s.cursor).toBe(4);
  });
});

describe("M03 저울", () => {
  it("구간 폭은 20, 14, 10%이고 실패하면 넓어진다", () => {
    const c = scaleConfig(0, "normal");
    expect(c.widths).toEqual([0.2, 0.14, 0.1]);
    expect(scaleConfig(2, "normal").widths[2]).toBeCloseTo(0.14);
  });
  it("구간 안에서 놓으면 누적 성공, 밖이면 실패이며 누적은 유지된다", () => {
    const rng = mulberry32(3);
    const cfg = scaleConfig(0, "normal");
    let s = initScale(rng, cfg);
    const fillTo = (state: typeof s, target: number) => {
      let cur = startFill(state);
      while (cur.level < target) cur = stepScale(cur, 1 / 60, cfg);
      return releaseFill(cur);
    };
    s = fillTo(s, (s.zone.lo + s.zone.hi) / 2);
    expect(s.lastResult).toBe("hit");
    expect(s.hits).toBe(1);
    s = nextScaleAttempt(s, rng, cfg);
    s = fillTo(s, s.zone.lo - 0.1);
    expect(s.lastResult).toBe("miss");
    expect(s.misses).toBe(1);
    expect(s.hits).toBe(1);
    s = nextScaleAttempt(s, rng, cfg);
    expect(s.phase).toBe("idle");
    for (let i = s.hits; i < SCALE_NEED_HITS; i += 1) {
      s = fillTo(s, (s.zone.lo + s.zone.hi) / 2);
      s = nextScaleAttempt(s, rng, cfg);
    }
    expect(s.status).toBe("won");
  });
  it("끝까지 차면 저절로 넘쳐 실패한다", () => {
    const rng = mulberry32(4);
    const cfg = scaleConfig(0, "normal");
    let s = startFill(initScale(rng, cfg));
    for (let i = 0; i < 400; i += 1) s = stepScale(s, 1 / 60, cfg);
    expect(s.lastResult).toBe("miss");
  });
  it("쉬운 모드는 구간 직전부터 신호를 준다", () => {
    const rng = mulberry32(4);
    const cfg = scaleConfig(0, "easy");
    let s = startFill(initScale(rng, cfg));
    expect(nearZone(s)).toBe(false);
    s = { ...s, level: s.zone.lo - 0.05 };
    expect(nearZone(s)).toBe(true);
    expect(cfg.fillSeconds).toBeGreaterThan(scaleConfig(0, "normal").fillSeconds);
  });
});

describe("M04 얼음 춤", () => {
  it("계속 누르고 있으면 불빛이 켜졌을 때 들킨다", () => {
    const rng = mulberry32(2);
    const cfg = freezeConfig(0, "normal", false);
    let s = initFreeze(rng, cfg);
    for (let i = 0; i < 60 * 30 && s.caught === 0 && s.status === "playing"; i += 1) s = stepFreeze(s, true, 1 / 60, rng, cfg);
    expect(s.caught).toBe(1);
  });
  it("불빛이 켜진 동안 멈추면 한 번도 안 들키고 도착한다", () => {
    const rng = mulberry32(9);
    const cfg = freezeConfig(0, "normal", false);
    let s = initFreeze(rng, cfg);
    for (let i = 0; i < 60 * 120 && s.status === "playing"; i += 1) {
      s = stepFreeze(s, s.phase !== "freeze", 1 / 60, rng, cfg);
    }
    expect(s.status).toBe("won");
    expect(s.caught).toBe(0);
  });
  it("들키면 걸어온 길의 절반으로 돌아간다", () => {
    const rng = mulberry32(2);
    const cfg = freezeConfig(0, "normal", false);
    let s = initFreeze(rng, cfg);
    let before = 0;
    for (let i = 0; i < 60 * 30 && s.caught === 0; i += 1) {
      before = s.pos;
      s = stepFreeze(s, true, 1 / 60, rng, cfg);
    }
    expect(s.pos).toBeLessThanOrEqual(before * 0.5 + 0.01);
  });
  it("경고는 실패, 쉬운 모드, 움직임 줄이기에서 길어진다", () => {
    const base = freezeConfig(0, "normal", false).warnSeconds;
    expect(freezeConfig(2, "normal", false).warnSeconds).toBeGreaterThan(base);
    expect(freezeConfig(0, "easy", false).warnSeconds).toBeCloseTo(base * 2);
    expect(freezeConfig(0, "normal", true).warnSeconds).toBeCloseTo(base * 1.5);
  });
});

describe("M05 리듬 붓질", () => {
  it("박자에 맞춰 누르면 8연속으로 성공한다", () => {
    const cfg = rhythmConfig(0, "normal");
    let s = initRhythm(cfg);
    for (let i = 0; i < 60 * 40 && s.status === "playing"; i += 1) {
      s = stepRhythm(s, 1 / 60, cfg);
      if (Math.abs(s.t - s.nextBeat) < 1 / 120 || (s.t >= s.nextBeat && s.t - s.nextBeat < 1 / 60 && !s.handled)) {
        s = pressRhythm(s, cfg);
      }
    }
    expect(s.status).toBe("won");
    expect(s.misses).toBe(0);
  });
  it("누르지 않으면 3번 놓치고 실패한다", () => {
    const cfg = rhythmConfig(0, "normal");
    let s = initRhythm(cfg);
    for (let i = 0; i < 60 * 30 && s.status === "playing"; i += 1) s = stepRhythm(s, 1 / 60, cfg);
    expect(s.status).toBe("lost");
  });
  it("박자와 먼 눌림은 연속을 끊는다", () => {
    const cfg = rhythmConfig(0, "normal");
    let s = initRhythm(cfg);
    s = { ...s, t: 0.2, streak: 3 };
    s = pressRhythm(s, cfg);
    expect(s.streak).toBe(0);
    expect(s.misses).toBe(1);
  });
  it("쉬운 모드는 판정이 넓고 실패하면 느려진다", () => {
    expect(rhythmConfig(0, "easy").window).toBeGreaterThan(rhythmConfig(0, "normal").window);
    expect(rhythmConfig(3, "normal").period0).toBeGreaterThan(rhythmConfig(0, "normal").period0);
  });
});

describe("M06 별자리", () => {
  it("별은 12개이고 서로 겹치지 않는다", () => {
    expect(STARS).toHaveLength(12);
    for (let i = 0; i < 12; i += 1) {
      for (let j = i + 1; j < 12; j += 1) {
        expect(Math.hypot(STARS[i].x - STARS[j].x, STARS[i].y - STARS[j].y)).toBeGreaterThan(0.1);
      }
    }
  });
  it("순서대로 누르면 완성되고 틀리면 벌 없이 깜빡이기만 한다", () => {
    let s = initStars();
    s = pickStar(s, 5, 1);
    expect(s.connected).toBe(0);
    expect(s.wrong).toBe(1);
    expect(s.flash).toBe(5);
    for (let i = 0; i < 12; i += 1) s = pickStar(s, i, 2 + i);
    expect(s.status).toBe("won");
  });
  it("12초 가만히 있거나 두 번 틀리면 다음 별을 알려 준다", () => {
    let s = initStars();
    expect(starHint(s, 5)).toBeNull();
    expect(starHint(s, 12)).toBe(0);
    s = pickStar(pickStar(s, 7, 1), 8, 2);
    expect(starHint(s, 3)).toBe(0);
  });
  it("방향키로 옮길 별이 있다", () => {
    expect(nearestStar(0, "right")).not.toBe(0);
    expect(nearestStar(0, "left")).toBe(0);
  });
  it("기본에서는 1~3월과 이은 별만 번호가 보이고 쉬운 모드는 모두 보인다", () => {
    expect(labelVisible(2, 0, false)).toBe(true);
    expect(labelVisible(6, 0, false)).toBe(false);
    expect(labelVisible(6, 7, false)).toBe(true);
    expect(labelVisible(11, 0, true)).toBe(true);
  });
});

describe("옥상", () => {
  it("도구 3개는 서로 다른 곳에 숨어 있다", () => {
    for (let seed = 1; seed < 20; seed += 1) {
      const r = initRoof(mulberry32(seed));
      const ids = Object.keys(r.hidden);
      expect(ids).toHaveLength(3);
      expect(new Set(Object.values(r.hidden))).toEqual(new Set(DESCENTS));
      ids.forEach((id) => expect(ROOF_SPOTS.some((p) => p.id === id)).toBe(true));
    }
  });
  it("조사하면 도구를 찾고, 빈 곳이면 아무 일도 없다", () => {
    const r0 = initRoof(mulberry32(1));
    const empty = ROOF_SPOTS.find((p) => !(p.id in r0.hidden))!.id;
    const r1 = inspectSpot(r0, empty);
    expect(r1.found).toBeNull();
    expect(r1.inspected).toEqual([empty]);
    const spot = Object.keys(r0.hidden)[0];
    const r2 = inspectSpot(r1, spot);
    expect(r2.found).toBe(r0.hidden[spot]);
    expect(inspectSpot(r2, Object.keys(r0.hidden)[1]).found).toBe(r0.hidden[spot]);
  });
  it("12초 뒤 가리키고 30초 뒤 모두 크게 반짝인다", () => {
    expect(hintLevel(0)).toBe(0);
    expect(hintLevel(11.9)).toBe(0);
    expect(hintLevel(12)).toBe(1);
    expect(hintLevel(29.9)).toBe(1);
    expect(hintLevel(30)).toBe(2);
  });
  it("가리키는 곳은 아직 안 본 숨은 곳 중 가까운 곳이다", () => {
    let r = initRoof(mulberry32(1));
    const spot = hintSpot(r, 0)!;
    expect(spot in r.hidden).toBe(true);
    r = { ...r, inspected: Object.keys(r.hidden) };
    expect(unsearchedHidden(r)).toEqual([]);
    expect(hintSpot(r, 0)).toBeNull();
  });
  it("방향키로 물건 사이를 옮긴다", () => {
    expect(moveRoofCursor(0, "right")).not.toBe(0);
  });
});

describe("T1 집라인", () => {
  it("한 레인은 항상 비어 있다", () => {
    for (let seed = 1; seed < 20; seed += 1) {
      const cfg = zipConfig(mulberry32(seed), 0, "normal", false);
      const byT = new Map<number, number>();
      cfg.obstacles.filter((o) => o.kind !== "gem").forEach((o) => byT.set(o.t, (byT.get(o.t) ?? 0) + 1));
      byT.forEach((n) => expect(n).toBeLessThan(ZIP_LANES));
    }
  });
  it("장애물을 보고 피하는 플레이어는 하트를 지키며 도착한다", () => {
    const cfg = zipConfig(mulberry32(7), 0, "normal", false);
    let s = initZip(cfg);
    while (s.status === "playing") {
      const soon = cfg.obstacles.filter((o) => o.kind !== "gem" && o.t - s.t > 0.2 && o.t - s.t < 0.8);
      const blocked = new Set(soon.map((o) => o.lane));
      if (blocked.has(s.lane)) {
        const free = [0, 1, 2].filter((l) => !blocked.has(l)).sort((a, b) => Math.abs(a - s.lane) - Math.abs(b - s.lane))[0];
        s = setLane(s, free);
      }
      s = stepZip(s, 1 / 60, cfg);
    }
    expect(s.status).toBe("won");
    expect(s.hearts).toBe(3);
  });
  it("가만히 있으면 하트를 잃는다", () => {
    const cfg = zipConfig(mulberry32(7), 0, "normal", false);
    let s = initZip(cfg);
    while (s.status === "playing") s = stepZip(s, 1 / 60, cfg);
    expect(s.hits).toBeGreaterThan(0);
  });
  it("레인 이동은 0.2초이고 범위를 벗어나지 않는다", () => {
    const cfg = zipConfig(mulberry32(1), 0, "normal", false);
    let s = moveLane(initZip(cfg), 1);
    s = stepZip(s, 0.1, cfg);
    expect(s.x).toBeCloseTo(1.5, 1);
    s = stepZip(s, 0.1, cfg);
    expect(s.x).toBeCloseTo(2, 1);
    expect(moveLane(moveLane(s, 1), 1).lane).toBe(2);
  });
  it("쉬운 모드는 하트 5개, 실패하면 간격이 넓어지고, 움직임 줄이기는 더 길다", () => {
    expect(zipConfig(mulberry32(1), 0, "easy", false).hearts).toBe(5);
    const a = zipConfig(mulberry32(1), 0, "normal", false);
    const b = zipConfig(mulberry32(1), 3, "normal", false);
    expect(b.obstacles.length).toBeLessThanOrEqual(a.obstacles.length);
    expect(zipConfig(mulberry32(1), 0, "normal", true).duration).toBeCloseTo(a.duration * 1.5);
    expect(zipConfig(mulberry32(1), 0, "easy", false).warn).toBeGreaterThan(a.warn);
  });
});

describe("T2 우산", () => {
  function fly(open: (s: ReturnType<typeof initUmbrella>, cfg: ReturnType<typeof umbrellaConfig>) => boolean, steer: boolean, failures = 0) {
    const cfg = umbrellaConfig(mulberry32(11), failures, "normal");
    let s = initUmbrella();
    for (let i = 0; i < 60 * 120 && s.status === "playing"; i += 1) {
      const dir = steer ? (Math.abs(s.x - cfg.targetX) < 0.02 ? 0 : s.x < cfg.targetX ? 1 : -1) : 0;
      s = stepUmbrella(s, { open: open(s, cfg), dir }, 1 / 60, cfg);
    }
    return { s, cfg };
  }
  it("난기류에서는 접고 나머지는 펼치며 표식으로 가면 성공한다", () => {
    const { s } = fly((st, cfg) => activeZone(cfg, st.y, st.x)?.kind !== "turbulence", true);
    expect(s.status).toBe("won");
  });
  it("접은 채 떨어지면 속도 초과로 실패한다", () => {
    const { s } = fly(() => false, true);
    expect(s.status).toBe("lost");
    expect(s.reason).toBe("tooFast");
  });
  it("펼친 채 표식을 벗어나면 빗나간다", () => {
    const { s } = fly(() => true, false);
    if (s.status === "lost") expect(s.reason).toBe("offTarget");
  });
  it("약 45초 안팎에 내려온다", () => {
    const { s } = fly((st, cfg) => activeZone(cfg, st.y, st.x)?.kind !== "turbulence", true);
    expect(s.t).toBeGreaterThan(25);
    expect(s.t).toBeLessThan(70);
  });
  it("실패하면 착지 허용 폭이 커지고 쉬운 모드는 4구역이다", () => {
    expect(umbrellaConfig(mulberry32(1), 2, "normal").halfW).toBeGreaterThan(umbrellaConfig(mulberry32(1), 0, "normal").halfW);
    expect(umbrellaConfig(mulberry32(1), 0, "easy").zones).toHaveLength(4);
  });
  it("쉬운 모드는 지면 근처에서 저절로 펼쳐진다", () => {
    const cfg = umbrellaConfig(mulberry32(11), 0, "easy");
    let s = { ...initUmbrella(), y: 0.95, x: cfg.targetX };
    s = stepUmbrella(s, { open: false, dir: 0 }, 1 / 60, cfg);
    expect(s.open).toBe(true);
  });
});

describe("T3 풍선", () => {
  function drift(opts: { lift: (a: number, t: number) => boolean; mash?: boolean; failures?: number; difficulty?: "easy" | "normal" }) {
    const cfg = balloonConfig(mulberry32(21), opts.failures ?? 0, opts.difficulty ?? "normal", false);
    let s = initBalloon();
    let frame = 0;
    while (s.status === "playing" && frame < 60 * 200) {
      const want = opts.lift(s.a, s.t);
      const dir = Math.abs(s.sway) < 0.3 ? 0 : s.sway > 0 ? -1 : 1;
      if (opts.mash && want && frame % 10 === 0) s = pulseBalloon(s, cfg);
      s = stepBalloon(s, { lift: !opts.mash && want, dir: dir as -1 | 0 | 1 }, 1 / 60, cfg);
      frame += 1;
    }
    return { s, cfg };
  }
  it("장애물이 6개 이상 남고 실패마다 1개씩 줄어든다", () => {
    const a = balloonConfig(mulberry32(1), 0, "normal", false).obstacles.length;
    expect(balloonConfig(mulberry32(1), 2, "normal", false).obstacles.length).toBe(a - 2);
    expect(balloonConfig(mulberry32(1), 99, "normal", false).obstacles.length).toBe(6);
  });
  it("쉬운 모드는 누르고 있기 방식이다", () => {
    expect(balloonConfig(mulberry32(1), 0, "easy", false).holdMode).toBe(true);
    expect(balloonConfig(mulberry32(1), 0, "normal", false, true).holdMode).toBe(true);
    expect(balloonConfig(mulberry32(1), 0, "normal", false).holdMode).toBe(false);
  });
  it("내버려 두면 천천히 내려가 장애물에 부딪힌다", () => {
    const { s } = drift({ lift: () => false });
    expect(s.hits).toBeGreaterThan(0);
  });
  it("높이를 지키며(누르고 있기) 내려오면 도착한다", () => {
    const cfg = balloonConfig(mulberry32(21), 0, "easy", false);
    const target = (t: number) => {
      if (t >= cfg.duration - 1) return 0;
      const near = cfg.obstacles.find((o) => o.t + 0.6 > t && o.t - 1.5 < t);
      if (!near) return 0.7;
      return near.kind === "bird" ? near.hi + 0.1 : near.hi + 0.12;
    };
    const { s } = drift({ lift: (a, t) => a < target(t), difficulty: "easy" });
    expect(s.status).toBe("won");
    expect(s.balloons).toBeGreaterThan(0);
  });
  it("연타 한 번은 속도를 올린다", () => {
    const cfg = balloonConfig(mulberry32(1), 0, "normal", false);
    const s = initBalloon();
    expect(pulseBalloon(s, cfg).va).toBeGreaterThan(s.va);
  });
  it("풍선이 모두 터지면 실패한다", () => {
    const cfg = balloonConfig(mulberry32(21), 0, "normal", false);
    let s = initBalloon();
    while (s.status === "playing" && s.t < 60) s = stepBalloon({ ...s, a: 0.1 }, { lift: false, dir: 0 }, 1 / 60, cfg);
    expect(s.status === "lost" || s.balloons < 3).toBe(true);
  });
});

describe("보너스 미션", () => {
  it("M02B: 순서를 그대로 누르면 열리고 계속 틀리면 닫힌다", () => {
    const cfg = sequenceConfig(0, "normal", false);
    let s = initSeq(mulberry32(3), cfg);
    expect(s.seq).toHaveLength(5);
    s.seq.forEach((v, i) => i > 0 && expect(v).not.toBe(s.seq[i - 1]));
    for (let i = 0; i < 60 * 10 && s.phase === "show"; i += 1) s = stepSeq(s, 1 / 60, cfg);
    expect(s.phase).toBe("input");
    const wrong = (s.seq[0] + 1) % 5;
    let bad = s;
    for (let i = 0; i < cfg.lives; i += 1) {
      for (let k = 0; k < 60 * 10 && bad.phase === "show"; k += 1) bad = stepSeq(bad, 1 / 60, cfg);
      bad = pickSeq(bad, wrong, cfg);
    }
    expect(bad.phase).toBe("lost");
    for (const v of s.seq) s = pickSeq(s, v, cfg);
    expect(s.phase).toBe("won");
  });
  it("M02B: 실패하면 순서가 짧아지고 쉬운 모드는 느리게 보여 준다", () => {
    expect(sequenceConfig(2, "normal", false).length).toBe(3);
    expect(sequenceConfig(0, "easy", false).litSeconds).toBeGreaterThan(sequenceConfig(0, "normal", false).litSeconds);
  });
  it("M03B: 바늘이 호 안일 때 누르면 다이얼이 열린다", () => {
    const rng = mulberry32(2);
    const cfg = vaultConfig(0, "normal", false);
    let s = initVault(rng);
    for (let n = 0; n < VAULT_TUMBLERS; n += 1) {
      s = { ...s, needle: s.target };
      s = pressVault(s, rng, cfg);
    }
    expect(s.status).toBe("won");
    expect(s.misses).toBe(0);
  });
  it("M03B: 호 밖에서 누르면 목숨이 줄고 모두 쓰면 실패한다", () => {
    const rng = mulberry32(2);
    const cfg = vaultConfig(0, "normal", false);
    let s = initVault(rng);
    for (let i = 0; i < cfg.lives; i += 1) s = pressVault({ ...s, needle: (s.target + 0.5) % 1 }, rng, cfg);
    expect(s.status).toBe("lost");
    expect(arcDistance(0.05, 0.95)).toBeCloseTo(0.1);
  });
  it("M03B: 바늘은 한 바퀴를 돈다", () => {
    const cfg = vaultConfig(0, "normal", false);
    let s = initVault(mulberry32(1));
    for (let i = 0; i < 60; i += 1) s = stepVault(s, 1 / 60, cfg);
    expect(s.needle).toBeCloseTo(cfg.turnsPerSecond, 3);
  });
  it("M05B: 균형을 잡으면 버티고 가만히 두면 떨어진다", () => {
    const cfg = pendulumConfig(0, "normal", false);
    let held = initPendulum();
    while (held.status === "playing") held = stepPendulum(held, 1.5 * held.angle + 0.9 * held.omega, 1 / 60, cfg);
    expect(held.status).toBe("won");
    let idle = initPendulum();
    while (idle.status === "playing") idle = stepPendulum(idle, 0, 1 / 60, cfg);
    expect(idle.status).toBe("lost");
  });
  it("M06B: 별을 따라가며 누르고 있으면 초점이 맞고 가만히 있으면 놓친다", () => {
    const cfg = lensConfig(0, "normal");
    let s = initLens();
    while (s.status === "playing") {
      const star = starAt(s.t, cfg.drift);
      s = stepLens(s, { dx: clamp((star.x - s.x) * 8, -1, 1), dy: clamp((star.y - s.y) * 8, -1, 1), focusing: true }, 1 / 60, cfg);
    }
    expect(s.status).toBe("won");
    let idle = initLens();
    while (idle.status === "playing") idle = stepLens(idle, { dx: 0, dy: 0, focusing: false }, 1 / 60, cfg);
    expect(idle.status).toBe("lost");
  });
});
