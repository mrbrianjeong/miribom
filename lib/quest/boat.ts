// 배 타기 미션(강물 B1)의 순수 데이터와 순수 시뮬레이션. 화면, 소리, 입력 장치는 모른다.
// 좌표: y는 강을 따라 내려가는 거리(앞으로 갈수록 커진다), x는 강의 가로 위치(오른쪽이 +).
// 노 젓기: 왼쪽 노를 저으면 배가 오른쪽으로, 오른쪽 노를 저으면 왼쪽으로 꺾인다(`game-scenario.md` B1).

export const BT = {
  dt: 1 / 60,
  maxCatchUpSteps: 5,
  boatR: 0.12,
  vMax: 6,
  drag: 0.45,
  strokeThrust: 0.95,
  sameSideThrust: 0.6,
  rhythmBonus: 1.25,
  rhythmMin: 0.3,
  rhythmMax: 0.9,
  /** 한 번 젓고 다음 노를 들어 올리는 데 걸리는 시간. */
  oarCooldown: 0.16,
  turnImpulse: 0.4,
  omegaDamp: 3,
  rudder: 1.0,
  invuln: 1.0,
  scrapeCooldown: 0.5,
  whirlRadius: 0.75,
  whirlNeed: 4,
  whirlNeedEasy: 3,
  whirlMaxSeconds: 9,
  fallAccel: 1.6,
  fallVMax: 8,
  chuteHalf: 0.42,
  forkLongScale: 0.8,
} as const;

export type ObstacleKind = "rock" | "reef" | "croc" | "hippo";

export type Obstacle = {
  kind: ObstacleKind;
  y: number;
  x: number;
  r: number;
  /** 실패할 때마다 rank가 작은 것부터 하나씩 사라진다. 0이면 없어지지 않는다. */
  rank: number;
  /** croc: 좌우로 순찰하는 폭. */
  amp?: number;
  /** croc: 순찰 빠르기(rad/s). hippo: 떠올랐다 잠기는 주기(초). */
  speed?: number;
  phase?: number;
};

export type Whirl = { y: number; x: number; dir: 1 | -1 };
export type Petal = { y: number; x: number };

export type RiverSection = {
  id: "straight" | "rocks" | "fork" | "whirl" | "falls";
  name: string;
  from: number;
  to: number;
  /** 가로 흐름(양수는 오른쪽으로 민다). */
  current: number;
};

export type RiverData = {
  length: number;
  dockY: number;
  forkFrom: number;
  forkTo: number;
  fallFrom: number;
  gateY: number;
  sections: RiverSection[];
  obstacles: Obstacle[];
  whirls: Whirl[];
  petals: Petal[];
};

const O = (kind: ObstacleKind, y: number, x: number, r: number, rank = 0, extra: Partial<Obstacle> = {}): Obstacle => ({
  kind,
  y,
  x,
  r,
  rank,
  ...extra,
});

export const RIVER: RiverData = {
  length: 292,
  dockY: 286,
  forkFrom: 128,
  forkTo: 176,
  fallFrom: 238,
  gateY: 268,
  sections: [
    { id: "straight", name: "잔잔한 강", from: 0, to: 56, current: 0 },
    { id: "rocks", name: "바위와 암초", from: 56, to: 120, current: 0.18 },
    { id: "fork", name: "갈림길", from: 120, to: 184, current: -0.1 },
    { id: "whirl", name: "소용돌이", from: 184, to: 238, current: 0 },
    { id: "falls", name: "폭포", from: 238, to: 292, current: 0 },
  ],
  obstacles: [
    // 1 직선: 바위 거의 없음
    O("rock", 40, 0.55, 0.2, 0),
    // 2 바위 지대: 바위, 암초, 첫 악어
    O("rock", 66, -0.5, 0.22, 1),
    O("reef", 74, 0.4, 0.26, 2),
    O("rock", 84, -0.1, 0.22, 3),
    O("croc", 96, 0, 0.2, 4, { amp: 0.65, speed: 1.1, phase: 0 }),
    O("rock", 106, 0.6, 0.24, 5),
    O("reef", 112, -0.55, 0.26, 0),
    // 3 갈림길: 오른쪽(짧음)은 바위와 하마, 왼쪽(김)은 평탄
    O("rock", 138, 0.95, 0.2, 0),
    O("hippo", 148, 0.85, 0.28, 0, { speed: 5, phase: 0 }),
    O("rock", 160, 1.1, 0.2, 6),
    O("rock", 166, 0.7, 0.18, 0),
    // 4 소용돌이 + 바위 + 악어
    O("rock", 196, -0.7, 0.24, 7),
    O("croc", 206, 0.1, 0.2, 8, { amp: 0.6, speed: 1.3, phase: 2 }),
    O("hippo", 224, -0.6, 0.3, 9, { speed: 5.5, phase: 1 }),
    O("rock", 230, 0.6, 0.22, 0),
    // 5 폭포 앞 바위(폭포로 모이는 길목)
    O("rock", 246, -0.9, 0.24, 0),
    O("rock", 252, 0.9, 0.24, 0),
  ],
  whirls: [{ y: 212, x: -0.1, dir: 1 }],
  petals: [
    { y: 20, x: -0.4 },
    { y: 30, x: 0.3 },
    { y: 92, x: -0.7 },
    { y: 118, x: 0.7 },
    { y: 140, x: -0.7 },
    { y: 152, x: -0.75 },
    { y: 190, x: 0.7 },
    { y: 232, x: 0.1 },
    { y: 258, x: 0.0 },
  ],
};

/** 단계 시작 지점(실패하면 도달한 단계의 처음부터 다시). */
export const SECTION_STARTS = RIVER.sections.map((s) => s.from);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

export function sectionAt(y: number): RiverSection {
  return RIVER.sections.find((s) => y < s.to) ?? RIVER.sections[RIVER.sections.length - 1];
}

/** 강 중심선. 완만하게 굽는다. */
export function centerAt(y: number): number {
  if (y < 0) return 0;
  const f = smooth((y - 10) / 20) * (1 - smooth((y - 210) / 20));
  const fork = smooth((y - RIVER.forkFrom) / 6) * (1 - smooth((y - RIVER.forkTo) / 6));
  return f * 0.28 * Math.sin(y * 0.07) * (1 - fork * 0.8);
}

export function halfWidthAt(y: number): number {
  const sec = sectionAt(y);
  // 갈림길에서는 두 물길이 모두 지나갈 만큼 강이 넓어진다
  return (sec.id === "straight" ? 1.25 : 1.15) + 0.5 * (islandAt(y) / 0.42);
}

/** 섬의 반폭(갈림길에서만 0보다 크다). */
export function islandAt(y: number): number {
  if (y < RIVER.forkFrom || y > RIVER.forkTo) return 0;
  return 0.42 * smooth((y - RIVER.forkFrom) / 8) * (1 - smooth((y - (RIVER.forkTo - 8)) / 8));
}

export type Band = { lo: number; hi: number };

export function waterBands(y: number): Band[] {
  const c = centerAt(y);
  const hw = halfWidthAt(y);
  const isl = islandAt(y);
  if (isl > 0.01) {
    return [
      { lo: c - hw, hi: c - isl },
      { lo: c + isl, hi: c + hw },
    ];
  }
  return [{ lo: c - hw, hi: c + hw }];
}

export type BoatConfig = {
  easy: boolean;
  failures: number;
  maxHp: number;
  whirlNeed: number;
  turnScale: number;
  rudder: number;
  /** 쉬운 모드의 바위 약한 보정. 0이면 없음. */
  assist: number;
  /** 경고 표시가 몇 초 먼저 뜨는가. */
  warnLead: number;
};

export function makeBoatConfig(opts: { difficulty: "easy" | "normal"; failures: number; reducedMotion?: boolean }): BoatConfig {
  const easy = opts.difficulty === "easy";
  const failures = Math.max(0, Math.floor(opts.failures));
  return {
    easy,
    failures,
    maxHp: easy ? 5 : 3,
    whirlNeed: easy ? BT.whirlNeedEasy : BT.whirlNeed,
    turnScale: easy ? 0.5 : 1,
    rudder: easy ? BT.rudder * 2 : BT.rudder,
    assist: easy ? 1 : 0,
    warnLead: ((easy ? 1.5 : 1.0) + 0.15 * failures) * (opts.reducedMotion ? 1.5 : 1),
  };
}

/** 지금 판에서 살아 있는 장애물(실패 횟수만큼 rank가 작은 것부터 빠진다). */
export function activeObstacles(failures: number): Obstacle[] {
  return RIVER.obstacles.filter((o) => o.rank === 0 || o.rank > failures);
}

/** 하마는 주기의 뒤쪽 40%에서 물 위로 올라와 단단해진다. 바로 앞 25%는 거품 경고. */
export function hippoPhase(o: Obstacle, t: number): "down" | "warn" | "up" {
  const period = o.speed ?? 5;
  const p = (((t + (o.phase ?? 0)) % period) + period) % period / period;
  if (p >= 0.6) return "up";
  if (p >= 0.35) return "warn";
  return "down";
}

export function obstaclePos(o: Obstacle, t: number): { x: number; y: number } {
  if (o.kind === "croc") return { x: o.x + Math.sin(t * (o.speed ?? 1) + (o.phase ?? 0)) * (o.amp ?? 0.5), y: o.y };
  return { x: o.x, y: o.y };
}

export function isSolid(o: Obstacle, t: number): boolean {
  if (o.kind === "hippo") return hippoPhase(o, t) === "up";
  return true;
}

// ---------------------------------------------------------------- 상태

export type BoatEvent =
  | { type: "stroke"; side: "L" | "R"; good: boolean; rhythm: boolean }
  | { type: "hit"; kind: ObstacleKind | "fall" }
  | { type: "scrape" }
  | { type: "whirl-in" }
  | { type: "whirl-out"; escaped: boolean }
  | { type: "petal" }
  | { type: "section"; id: RiverSection["id"] }
  | { type: "fork"; branch: "left" | "right" }
  | { type: "win" }
  | { type: "fail" };

export type BoatState = {
  t: number;
  y: number;
  x: number;
  /** 뱃머리 방향(라디안). 0은 강 아래 방향, +는 오른쪽. */
  heading: number;
  omega: number;
  v: number;
  hp: number;
  invuln: number;
  lastSide: "L" | "R" | null;
  lastStrokeT: number;
  cooldown: number;
  rhythm: boolean;
  scrapeCd: number;
  whirl: { idx: number; dir: 1 | -1; progress: number; t: number } | null;
  escaped: number[];
  petals: number;
  petalKeys: number[];
  section: number;
  gateDone: boolean;
  checkpoint: number;
  forkBranch: "left" | "right" | null;
  status: "running" | "won" | "failed";
  events: BoatEvent[];
  stats: { hits: number; strokes: number; scrapes: number; whirls: number };
};

export type BoatInput = { left: number; right: number };
export const NO_STROKES: BoatInput = { left: 0, right: 0 };

export function initBoat(cfg: BoatConfig, checkpoint = 0): BoatState {
  const y = SECTION_STARTS[checkpoint] ?? 0;
  return {
    t: 0,
    y,
    x: centerAt(y),
    heading: 0,
    omega: 0,
    v: 1.5,
    hp: cfg.maxHp,
    invuln: 0,
    lastSide: null,
    lastStrokeT: -10,
    cooldown: 0,
    rhythm: false,
    scrapeCd: 0,
    whirl: null,
    escaped: [],
    petals: 0,
    petalKeys: [],
    section: checkpoint,
    gateDone: false,
    checkpoint,
    forkBranch: null,
    status: "running",
    events: [],
    stats: { hits: 0, strokes: 0, scrapes: 0, whirls: 0 },
  };
}

/** 마지막으로 도달한 단계의 처음부터 하트를 채워 다시 시작한다. 꽃잎은 이어서 센다. */
export function restartBoat(cfg: BoatConfig, prev: BoatState): BoatState {
  const s = initBoat(cfg, prev.section);
  s.stats = { ...prev.stats };
  s.petals = prev.petals;
  s.petalKeys = prev.petalKeys.slice();
  return s;
}

function stroke(s: BoatState, cfg: BoatConfig, side: "L" | "R") {
  const gap = s.t - s.lastStrokeT;
  const alternate = s.lastSide !== null && s.lastSide !== side;
  const rhythm = alternate && gap >= BT.rhythmMin && gap <= BT.rhythmMax;
  // 쉬운 모드: 한 키만 연타해도 직진(번갈아 요구 없음)
  const good = cfg.easy || alternate || s.lastSide === null;
  let thrust = good ? BT.strokeThrust : BT.sameSideThrust;
  if (rhythm) thrust *= BT.rhythmBonus;
  s.v = Math.min(BT.vMax, s.v + thrust);
  s.omega += (side === "L" ? 1 : -1) * BT.turnImpulse * cfg.turnScale;
  s.lastSide = side;
  s.lastStrokeT = s.t;
  s.cooldown = BT.oarCooldown;
  s.rhythm = rhythm;
  s.stats.strokes += 1;
  s.events.push({ type: "stroke", side, good, rhythm });
}

function hurt(s: BoatState, kind: ObstacleKind | "fall") {
  if (s.invuln > 0) return;
  s.hp -= 1;
  s.invuln = BT.invuln;
  s.stats.hits += 1;
  s.events.push({ type: "hit", kind });
}

export function stepBoat(cfg: BoatConfig, prev: BoatState, input: BoatInput, dt: number = BT.dt): BoatState {
  if (prev.status !== "running") return { ...prev, events: [] };
  const s: BoatState = {
    ...prev,
    escaped: prev.escaped.slice(),
    petalKeys: prev.petalKeys.slice(),
    whirl: prev.whirl ? { ...prev.whirl } : null,
    stats: { ...prev.stats },
    events: [],
  };
  s.t += dt;
  s.invuln = Math.max(0, s.invuln - dt);
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.scrapeCd = Math.max(0, s.scrapeCd - dt);

  // 노 젓기(왼쪽 → 오른쪽 순서로 한 단계에 하나만)
  if (s.cooldown <= 0) {
    if (input.left > 0) stroke(s, cfg, "L");
    else if (input.right > 0) stroke(s, cfg, "R");
  }

  // 소용돌이
  if (s.whirl) {
    const w = RIVER.whirls[s.whirl.idx];
    s.whirl.t += dt;
    // 배는 소용돌이 가운데로 끌려가며 빙글 돈다
    s.x += (w.x - s.x) * Math.min(1, dt * 2.2);
    s.y += (w.y - s.y) * Math.min(1, dt * 2.2);
    s.heading += s.whirl.dir * 3.2 * dt;
    s.v = Math.min(s.v, 1.2) * Math.exp(-0.8 * dt);
    const need: "L" | "R" = s.whirl.dir > 0 ? "R" : "L";
    const last = s.events.find((e) => e.type === "stroke");
    if (last && last.type === "stroke") {
      if (cfg.easy || last.side === need) s.whirl.progress += 1;
      else s.whirl.progress = Math.max(0, s.whirl.progress - 0.5);
    }
    const timeout = s.whirl.t > BT.whirlMaxSeconds;
    if (s.whirl.progress >= cfg.whirlNeed || timeout) {
      s.escaped.push(s.whirl.idx);
      s.events.push({ type: "whirl-out", escaped: !timeout });
      s.whirl = null;
      s.heading = 0;
      s.omega = 0;
      s.v = 3.5;
      s.invuln = Math.max(s.invuln, 0.6);
    }
  } else {
    // 방향과 속도
    s.omega *= Math.exp(-BT.omegaDamp * dt);
    s.heading += s.omega * dt;
    s.heading -= s.heading * cfg.rudder * dt; // 키잡이 효과: 서서히 강을 따라 돌아온다
    s.heading = clamp(s.heading, -1.0, 1.0);
    s.v *= Math.exp(-BT.drag * dt);

    // 폭포: 가속
    if (s.y > RIVER.fallFrom) s.v = Math.min(BT.fallVMax, s.v + BT.fallAccel * dt);

    // 쉬운 모드: 바위를 약하게 피하는 보정
    if (cfg.assist > 0) {
      for (const o of activeObstacles(cfg.failures)) {
        if (!isSolid(o, s.t)) continue;
        const pos = obstaclePos(o, s.t);
        const dy = pos.y - s.y;
        if (dy > 0 && dy < 2.2 && Math.abs(pos.x - s.x) < o.r + 0.35) {
          const away = s.x >= pos.x ? 1 : -1;
          s.x += away * 0.9 * dt * (1 - dy / 2.2);
        }
      }
    }

    // 이동
    const sec = sectionAt(s.y);
    let scale = 1;
    if (sec.id === "fork" && s.y >= RIVER.forkFrom + 10 && s.y <= RIVER.forkTo - 10) {
      const branch = s.x < centerAt(s.y) ? "left" : "right";
      if (!s.forkBranch) {
        s.forkBranch = branch;
        s.events.push({ type: "fork", branch });
      }
      if (branch === "left") scale = BT.forkLongScale; // 왼쪽은 길게 돌아가는 길
    }
    s.y += s.v * Math.cos(s.heading) * scale * dt;
    s.x += (s.v * Math.sin(s.heading) + sec.current) * dt;

    // 소용돌이 진입
    RIVER.whirls.forEach((w, i) => {
      if (s.escaped.includes(i) || s.whirl) return;
      if (Math.hypot(w.x - s.x, w.y - s.y) < BT.whirlRadius) {
        s.whirl = { idx: i, dir: w.dir, progress: 0, t: 0 };
        s.stats.whirls += 1;
        s.events.push({ type: "whirl-in" });
      }
    });
  }

  // 강둑과 섬: 부드럽게 밀려나고 속도가 줄 뿐 피해는 없다
  const bands = waterBands(s.y);
  const inBand = bands.find((b) => s.x >= b.lo + BT.boatR && s.x <= b.hi - BT.boatR);
  if (!inBand) {
    const nearest = bands.reduce((best, b) => {
      const target = clamp(s.x, b.lo + BT.boatR, b.hi - BT.boatR);
      return Math.abs(target - s.x) < Math.abs(best - s.x) ? target : best;
    }, clamp(s.x, bands[0].lo + BT.boatR, bands[0].hi - BT.boatR));
    const pushedLeft = nearest < s.x; // 오른쪽 둑이나 섬에 닿아 왼쪽으로 밀림
    s.x = nearest;
    // 둑 쪽을 향한 방향만 죽이고, 빠져나오는 방향은 그대로 둔다
    if ((pushedLeft && s.heading > 0) || (!pushedLeft && s.heading < 0)) {
      s.heading *= Math.exp(-8 * dt);
      s.omega = 0;
    }
    s.v *= Math.exp(-1.2 * dt);
    if (s.scrapeCd <= 0) {
      s.scrapeCd = BT.scrapeCooldown;
      s.stats.scrapes += 1;
      s.events.push({ type: "scrape" });
    }
  }

  // 장애물
  for (const o of activeObstacles(cfg.failures)) {
    if (!isSolid(o, s.t)) continue;
    const pos = obstaclePos(o, s.t);
    if (Math.abs(pos.y - s.y) > 1) continue;
    if (Math.hypot(pos.x - s.x, pos.y - s.y) < o.r + BT.boatR) {
      if (s.invuln <= 0) {
        hurt(s, o.kind);
        s.v *= 0.4;
        s.heading = 0;
        s.omega = 0;
        const away = s.x >= pos.x ? 1 : -1;
        s.x += away * (o.r + BT.boatR + 0.05 - Math.abs(s.x - pos.x)) * 0.8;
      }
    }
  }

  // 꽃잎
  RIVER.petals.forEach((p, i) => {
    if (s.petalKeys.includes(i)) return;
    if (Math.hypot(p.x - s.x, p.y - s.y) < 0.3) {
      s.petalKeys.push(i);
      s.petals += 1;
      s.events.push({ type: "petal" });
    }
  });

  // 폭포 물길: 가운데 매끈한 물길로 들어가야 한다
  if (!s.gateDone && s.y >= RIVER.gateY) {
    s.gateDone = true;
    if (Math.abs(s.x - centerAt(s.y)) > BT.chuteHalf) {
      hurt(s, "fall");
      s.x = centerAt(s.y) + Math.sign(s.x - centerAt(s.y)) * BT.chuteHalf;
      s.v = Math.max(3, s.v * 0.6);
    }
  }

  // 단계 표시
  const secIdx = RIVER.sections.indexOf(sectionAt(s.y));
  if (secIdx > s.section) {
    s.section = secIdx;
    s.events.push({ type: "section", id: RIVER.sections[secIdx].id });
  }

  if (s.hp <= 0) {
    s.hp = 0;
    s.status = "failed";
    s.events.push({ type: "fail" });
  } else if (s.y >= RIVER.dockY) {
    s.status = "won";
    s.events.push({ type: "win" });
  }
  return s;
}

/** 앞쪽 `ahead` 거리 이내에서 곧 위험해질 것(경고 표시용). */
export function upcoming(cfg: BoatConfig, s: BoatState, ahead: number): { o: Obstacle; x: number; y: number }[] {
  const out: { o: Obstacle; x: number; y: number }[] = [];
  for (const o of activeObstacles(cfg.failures)) {
    const pos = obstaclePos(o, s.t);
    if (pos.y > s.y - 1 && pos.y < s.y + ahead) out.push({ o, ...pos });
  }
  return out;
}
