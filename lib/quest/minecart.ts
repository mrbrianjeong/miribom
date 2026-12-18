// 광산철도(MC1, MC2)의 순수 데이터와 순수 시뮬레이션. 화면, 소리, 입력 장치는 모른다.
// 설계 근거는 docs/scenarios/minecart.md. 모든 시간은 초, 거리는 "레일 단위"다.

export const MC = {
  /** 고정 시간 단위. 화면 프레임과 분리해 돌린다. */
  dt: 1 / 60,
  maxCatchUpSteps: 5,
  vMin: 4,
  vBase: 6,
  vMax: 9,
  /** 평지에서 기본 속도로 수렴하는 빠르기(초당). 충돌 뒤 1.2초에 걸쳐 복구된다. */
  flatRate: 2 / 1.2,
  airtime: 0.55,
  jumpCooldown: 0.2,
  /** 구멍도 없는데 뛴 점프(헛점프)는 착지 뒤 이만큼 다시 못 뛴다. 연타로 구멍을 통째로 날아 넘는 것을 막는다. */
  wildRecovery: 0.55,
  /** 체공 거리 여유. 구멍 길이는 속도 x 체공 x 이 값 이하로 설계한다. */
  jumpMargin: 0.85,
  /** 점프 입력 버퍼. 구멍 직전 이 시간 안에 누르면 알맞은 때에 도약시킨다. */
  bufferWindow: 0.35,
  /** 늦게 눌러도 구멍에 빠지지 않는 짧은 시간. */
  coyote: 0.08,
  tiltRise: 0.25,
  tiltFall: 0.2,
  tiltNeed: 0.6,
  grace: 0.3,
  graceStep: 0.05,
  graceMax: 0.5,
  invuln: 0.8,
  /** 오르막 연타 한 번이 더하는 속도. 초당 4회면 기울기 1.5를 정확히 상쇄한다. */
  hillBoost: 0.375,
  hillSlope: 1.5,
  holdRate: 4,
  /** 분기점에서 이 값보다 기울면 그쪽 길로 들어간다. */
  forkDeadzone: 0.15,
} as const;

export type Rail = "ok" | "gap";
export type PieceKind = "flat" | "jump" | "tilt" | "hill" | "down" | "exit";

export type Piece = {
  kind: PieceKind;
  length: number;
  left?: Rail;
  right?: Rail;
  /** 양수는 오르막(감속), 음수는 내리막(가속). */
  slope?: number;
  /** 오르막 한 덩어리가 기본 난이도에서 요구하는 연타 수(기울기 보정에 쓰인다). */
  mashes?: number;
  /** 이 구멍을 건너려면 필요한 진입 속도(큰 점프 전용). */
  minEntry?: number;
  /** 이 조각을 지나면 얻는 보석 수. */
  gems?: number;
};

export type Fork = {
  kind: "switch";
  /** 갈림길 직전 평지. 이 끝에서 기울기로 길이 정해진다. */
  lead: number;
  branches: [Piece[], Piece[]];
  names: [string, string];
};

export type Segment = Piece | Fork;

export type Track = {
  id: "MC1" | "MC2";
  title: string;
  segments: Segment[];
  /** 체크포인트가 놓이는 구간 번호(그 구간의 시작 지점). */
  checkpointSegments: number[];
};

const p = (kind: PieceKind, length: number, extra: Partial<Piece> = {}): Piece => ({ kind, length, ...extra });
/** 평지와 내리막은 호흡을 위해 1.8배로 늘려 쓴다. 위험 구간 길이는 속도 규칙대로 그대로 둔다. */
const FILL = 1.8;
const flat = (length: number, extra: Partial<Piece> = {}) => p("flat", length * FILL, extra);
const flatR = (length: number, extra: Partial<Piece> = {}) => p("flat", length, extra);
const jumpGap = (length: number, extra: Partial<Piece> = {}) =>
  p("jump", length, { left: "gap", right: "gap", ...extra });
const tiltGap = (length: number, broken: "left" | "right") =>
  p("tilt", length, broken === "left" ? { left: "gap" } : { right: "gap" });
const down = (length: number) => p("down", length * FILL, { slope: -MC.hillSlope });
const hill = (length: number, mashes: number, extra: Partial<Piece> = {}) =>
  p("hill", length, { slope: MC.hillSlope, mashes, ...extra });

/** MC1 대운 카드(약 60초): 입력을 하나씩 소개한다. */
export const MC1: Track = {
  id: "MC1",
  title: "광산 전반",
  checkpointSegments: [4],
  segments: [
    flat(30), // 1 출발 직선
    flat(10), // 2 작은 끊김
    jumpGap(1.8),
    flat(12),
    down(24), // 3 완만한 내리막
    flat(10),
    hill(12, 8), // 4 짧은 오르막
    flat(14),
    tiltGap(9, "left"), // 5 한쪽 끊김(왼쪽). 체크포인트
    flat(10),
    {
      // 6 첫 분기: 평탄한 길과 보석 길
      kind: "switch",
      lead: 10,
      names: ["곧은 길", "보석 길"],
      branches: [
        [flatR(28)],
        [flatR(9, { gems: 3 }), jumpGap(1.4), flatR(17.6, { gems: 3 })],
      ],
    },
    flat(12),
    p("exit", 6), // 7 종점
  ],
};

/** MC2 커리어 카드(약 75초): 입력을 섞는다. */
export const MC2: Track = {
  id: "MC2",
  title: "광산 후반",
  checkpointSegments: [11],
  segments: [
    flat(8),
    down(30), // 1 속도 구간
    flat(10),
    jumpGap(1.8),
    flat(7),
    jumpGap(1.8),
    flat(12),
    hill(9, 14), // 2 긴 오르막(중간에 기울이기)
    { ...hill(6, 14), left: "gap" },
    hill(7, 14),
    flat(10),
    tiltGap(8, "left"), // 3 번갈아 끊김. 체크포인트
    flat(6),
    tiltGap(8, "right"),
    flat(6),
    tiltGap(8, "left"),
    flat(10),
    {
      // 4 둘째 분기: 한쪽은 기울이기, 한쪽은 점프
      kind: "switch",
      lead: 10,
      names: ["기울이기 길", "점프 길"],
      branches: [
        [flatR(6), tiltGap(10, "right"), flatR(12)],
        [flatR(10), jumpGap(1.8), flatR(16.2)],
      ],
    },
    flat(8),
    down(30), // 5 마지막 도약
    jumpGap(3.5, { minEntry: 7.6 }),
    flat(14),
    p("exit", 8), // 6 종점
  ],
};

export const TRACKS = { MC1, MC2 } as const;

// ---------------------------------------------------------------- 배치

export type Laid = Piece & { start: number; end: number; key: string };
export type LaidFork = {
  kind: "switch";
  start: number;
  end: number;
  forkAt: number;
  key: string;
  index: number;
  names: [string, string];
  branches: [Laid[], Laid[]];
};
export type LaidSegment = (Laid & { index: number }) | LaidFork;

export type Layout = {
  track: Track;
  segments: LaidSegment[];
  length: number;
  /** 체크포인트 거리. 맨 앞은 항상 0(출발). */
  checkpoints: number[];
};

const sum = (pieces: Piece[]) => pieces.reduce((a, b) => a + b.length, 0);

export function layoutTrack(track: Track): Layout {
  let x = 0;
  const segments: LaidSegment[] = [];
  const starts: number[] = [];
  track.segments.forEach((seg, index) => {
    starts.push(x);
    if (seg.kind === "switch") {
      const start = x;
      const forkAt = start + seg.lead;
      const branchLen = sum(seg.branches[0]);
      const lay = (pieces: Piece[], b: number): Laid[] => {
        let bx = forkAt;
        return pieces.map((pc, j) => {
          const laid: Laid = { ...pc, start: bx, end: bx + pc.length, key: `${index}.${b}.${j}` };
          bx += pc.length;
          return laid;
        });
      };
      segments.push({
        kind: "switch",
        start,
        end: forkAt + branchLen,
        forkAt,
        key: `${index}`,
        index,
        names: seg.names,
        branches: [lay(seg.branches[0], 0), lay(seg.branches[1], 1)],
      });
      x = forkAt + branchLen;
    } else {
      segments.push({ ...seg, start: x, end: x + seg.length, key: `${index}`, index });
      x += seg.length;
    }
  });
  return {
    track,
    segments,
    length: x,
    checkpoints: [0, ...track.checkpointSegments.map((i) => starts[i])],
  };
}

export type Terrain = {
  left: Rail;
  right: Rail;
  slope: number;
  piece: Laid;
  key: string;
  /** 갈림길 직전 평지인가(분기 안내용). */
  fork: LaidFork | null;
};

const LEAD_PIECE = (start: number, end: number, key: string): Laid => ({
  kind: "flat",
  length: end - start,
  start,
  end,
  key,
});

export type Choices = Record<number, 0 | 1>;

export function terrainAt(layout: Layout, x: number, choices: Choices): Terrain {
  const segs = layout.segments;
  let seg = segs[segs.length - 1];
  for (const s of segs) {
    if (x < s.end) {
      seg = s;
      break;
    }
  }
  if (seg.kind === "switch") {
    if (x < seg.forkAt) {
      const piece = LEAD_PIECE(seg.start, seg.forkAt, `${seg.key}.lead`);
      return { left: "ok", right: "ok", slope: 0, piece, key: piece.key, fork: seg };
    }
    const branch = seg.branches[choices[seg.index] ?? 0];
    const piece = branch.find((pc) => x < pc.end) ?? branch[branch.length - 1];
    return {
      left: piece.left ?? "ok",
      right: piece.right ?? "ok",
      slope: piece.slope ?? 0,
      piece,
      key: piece.key,
      fork: null,
    };
  }
  return { left: seg.left ?? "ok", right: seg.right ?? "ok", slope: seg.slope ?? 0, piece: seg, key: seg.key, fork: null };
}

/** 같은 오르막 덩어리가 시작되는 거리(정지했을 때 되돌아갈 곳). */
export function hillRunStart(layout: Layout, x: number, choices: Choices): number {
  let start = terrainAt(layout, x, choices).piece.start;
  for (let guard = 0; guard < 8 && start > 0; guard++) {
    const prev = terrainAt(layout, start - 0.001, choices);
    if (prev.slope <= 0) break;
    start = prev.piece.start;
  }
  return start;
}

// ---------------------------------------------------------------- 난이도

export type Difficulty = "easy" | "normal";

export type MineConfig = {
  easy: boolean;
  failures: number;
  maxHearts: number;
  vMax: number;
  graceLimit: number;
  /** 경고 신호가 도착 몇 초 전에 뜨는가. */
  warnLead: number;
  /** 기본 난이도 대비 오르막 요구 연타 수를 줄인 만큼 기울기도 줄인다. */
  mashReduction: number;
  autoJump: boolean;
  holdMash: boolean;
  /** 쉬운 모드는 속도 변화 폭을 줄인다. */
  accelScale: number;
};

export function makeConfig(opts: {
  difficulty: Difficulty;
  failures: number;
  reducedMotion?: boolean;
  holdInsteadOfMash?: boolean;
}): MineConfig {
  const easy = opts.difficulty === "easy";
  const failures = Math.max(0, Math.floor(opts.failures));
  const baseWarn = easy ? 1.5 : 1.0;
  const warn = (baseWarn + 0.15 * failures) * (opts.reducedMotion ? 1.5 : 1);
  return {
    easy,
    failures,
    maxHearts: easy ? 5 : 3,
    vMax: easy ? 8 : MC.vMax,
    graceLimit: Math.min(MC.graceMax, MC.grace + MC.graceStep * failures),
    warnLead: warn,
    mashReduction: 2 * failures,
    autoJump: easy,
    holdMash: easy || !!opts.holdInsteadOfMash,
    accelScale: easy ? 0.7 : 1,
  };
}

/** 실패 보정이 들어간 오르막 기울기. 요구 연타 수가 줄어든 비율만큼 줄인다. */
export function effectiveSlope(piece: Piece, cfg: MineConfig): number {
  const slope = piece.slope ?? 0;
  if (slope <= 0 || !piece.mashes) return slope;
  const need = Math.max(3, piece.mashes - cfg.mashReduction);
  return slope * Math.min(1, need / piece.mashes);
}

/** 한 번의 점프로 건널 수 있는 가장 긴 구멍. */
export const maxGapAtSpeed = (v: number) => v * MC.airtime * MC.jumpMargin;

// ---------------------------------------------------------------- 상태

export type SimEvent =
  | { type: "jump" }
  | { type: "land"; clean: boolean }
  | { type: "fall" }
  | { type: "tilt-hit" }
  | { type: "stall" }
  | { type: "fork"; choice: 0 | 1 }
  | { type: "checkpoint" }
  | { type: "mash" }
  | { type: "win" }
  | { type: "fail" };

export type Status = "running" | "won" | "failed";

export type CartState = {
  t: number;
  x: number;
  v: number;
  /** -1(왼쪽)…1(오른쪽). 연속값. */
  tilt: number;
  air: number;
  cooldown: number;
  /** 지금 체공이 구멍과 상관없는 헛점프인가. */
  wild: boolean;
  buffer: number;
  /** 구멍 앞에서 알맞은 순간을 기다리는 도약(남은 지연). */
  pending: number | null;
  gapTime: number;
  wheelGrace: number;
  hearts: number;
  invuln: number;
  locked: string[];
  choices: Choices;
  gems: number;
  gemKeys: string[];
  checkpoint: number;
  status: Status;
  events: SimEvent[];
  stats: { falls: number; tiltHits: number; stalls: number; jumps: number; mashes: number; damage: number };
};

export type MineInput = {
  /** -1…1. 키보드는 ±1, 센서는 연속값. */
  tilt: number;
  /** 이번 단계에 새로 눌린 act(점프 또는 오르막 연타) 수. */
  acts: number;
  /** 연타 대신 누르고 있기. */
  hold: boolean;
};

export const NO_INPUT: MineInput = { tilt: 0, acts: 0, hold: false };

export function initState(layout: Layout, cfg: MineConfig, fromCheckpoint = 0): CartState {
  return {
    t: 0,
    x: layout.checkpoints[fromCheckpoint] ?? 0,
    v: MC.vBase,
    tilt: 0,
    air: 0,
    cooldown: 0,
    wild: false,
    buffer: 0,
    pending: null,
    gapTime: 0,
    wheelGrace: 0,
    hearts: cfg.maxHearts,
    invuln: 0,
    locked: [],
    choices: {},
    gems: 0,
    gemKeys: [],
    checkpoint: fromCheckpoint,
    status: "running",
    events: [],
    stats: { falls: 0, tiltHits: 0, stalls: 0, jumps: 0, mashes: 0, damage: 0 },
  };
}

/** 마지막 체크포인트에서 하트를 채워 다시 시작한다. 보석은 이어서 센다. */
export function restartFromCheckpoint(layout: Layout, cfg: MineConfig, prev: CartState): CartState {
  const s = initState(layout, cfg, prev.checkpoint);
  s.stats = { ...prev.stats };
  return s;
}

type Gap = { start: number; end: number; length: number };

/** 지금 위치보다 앞에 있는 가장 가까운 양쪽 끊김(점프 구간). */
export function nextJumpGap(layout: Layout, x: number, choices: Choices, within: number): Gap | null {
  const step = 0.1;
  for (let d = 0; d <= within; d += step) {
    const t = terrainAt(layout, x + d, choices);
    if (t.left === "gap" && t.right === "gap") return { start: t.piece.start, end: t.piece.end, length: t.piece.length };
    // 갈림길 앞에서는 아직 고른 길이 없으므로 보이는 길(0번)만 본다.
  }
  return null;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function moveToward(cur: number, target: number, maxDelta: number) {
  if (Math.abs(target - cur) <= maxDelta) return target;
  return cur + Math.sign(target - cur) * maxDelta;
}

function damage(s: CartState, key: string, kind: "fall" | "tilt-hit" | "stall") {
  s.locked.push(key);
  if (s.invuln > 0) return false;
  s.hearts -= 1;
  s.invuln = MC.invuln;
  s.stats.damage += 1;
  s.events.push({ type: kind });
  return true;
}

function takeOff(s: CartState, wild = false) {
  s.air = MC.airtime;
  s.wild = wild;
  s.buffer = 0;
  s.pending = null;
  s.stats.jumps += 1;
  s.events.push({ type: "jump" });
}

export function step(layout: Layout, cfg: MineConfig, prev: CartState, input: MineInput, dt: number = MC.dt): CartState {
  if (prev.status !== "running") return { ...prev, events: [] };
  const s: CartState = {
    ...prev,
    locked: prev.locked.slice(),
    choices: { ...prev.choices },
    gemKeys: prev.gemKeys.slice(),
    stats: { ...prev.stats },
    events: [],
  };
  s.t += dt;

  // 1) 기울기는 목표를 따라 0.25초(놓으면 0.2초)에 걸쳐 움직인다.
  const target = clamp(input.tilt, -1, 1);
  const rate = Math.abs(target) < 1e-6 ? 1 / MC.tiltFall : 1 / MC.tiltRise;
  s.tilt = moveToward(s.tilt, target, rate * dt);

  // 2) 타이머
  const wasAir = s.air > 0;
  s.air = Math.max(0, s.air - dt);
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.buffer = Math.max(0, s.buffer - dt);
  s.invuln = Math.max(0, s.invuln - dt);
  // 착지한 바로 그 단계에 쿨다운을 건다. 늦게 걸면 같은 단계의 점프 판정이 먼저 지나가서 쉬지 않고 연속으로 뛸 수 있다.
  const landed = wasAir && s.air <= 0;
  if (landed) {
    s.cooldown = s.wild && !cfg.easy ? Math.max(MC.jumpCooldown, MC.wildRecovery - 0.05 * cfg.failures) : MC.jumpCooldown;
    s.wild = false;
  }

  let terrain = terrainAt(layout, s.x, s.choices);
  const onHill = (terrain.slope > 0) && s.air <= 0;

  // 3) 입력 해석: 오르막에서는 연타, 그 밖에서는 점프
  let mashes = 0;
  if (input.acts > 0) {
    if (onHill) mashes += input.acts;
    else s.buffer = MC.bufferWindow;
  }
  if (onHill && input.hold) mashes += MC.holdRate * dt / 1; // 연속값(1회 = hillBoost)
  const mashCount = input.hold && onHill ? 0 : mashes;
  const mashBoostEquiv = (input.hold && onHill ? MC.holdRate * dt : 0) + mashCount;
  if (mashCount > 0) {
    s.stats.mashes += mashCount;
    s.events.push({ type: "mash" });
  }

  // 4) 점프: 구멍이 가까우면 알맞은 순간까지 기다렸다 도약하고, 아니면 바로 뜬다
  const gap = nextJumpGap(layout, s.x, s.choices, s.v * (MC.bufferWindow + 0.1));
  // 쉬운 모드의 자동 점프는 쿨다운에 막히지 않는다: 구멍 앞에서 놓치지 않게 한다.
  const ready = s.air <= 0 && (s.cooldown <= 0 || (cfg.autoJump && gap !== null)) && s.pending === null;
  const wantJump = s.buffer > 0 || (cfg.autoJump && gap !== null);
  if (ready && wantJump && !onHill) {
    if (gap && gap.start - s.x >= 0) {
      const timeToGap = (gap.start - s.x) / s.v;
      const gapTime = gap.length / s.v;
      const centred = Math.max(0, (MC.airtime - gapTime) / 2);
      if (cfg.autoJump && s.buffer <= 0) {
        if (timeToGap <= centred) takeOff(s);
      } else if (timeToGap <= MC.bufferWindow) {
        s.pending = Math.max(0, timeToGap - centred);
        s.buffer = 0;
      } else {
        takeOff(s, true);
      }
    } else {
      takeOff(s, true);
    }
  }
  if (s.pending !== null) {
    s.pending -= dt;
    if (s.pending <= 0) takeOff(s);
  }

  // 5) 속도
  const slope = onHill ? effectiveSlope(terrain.piece, cfg) : terrain.slope;
  let v = s.v;
  if (slope < 0) {
    v = Math.min(cfg.vMax, v + -slope * cfg.accelScale * dt);
  } else if (slope > 0) {
    v -= slope * dt;
    v += mashBoostEquiv * MC.hillBoost;
    v = Math.min(cfg.vMax, v);
  } else {
    v = moveToward(v, MC.vBase, MC.flatRate * dt);
    if (v > MC.vBase) v = moveToward(v, MC.vBase, MC.flatRate * dt * 0.5);
  }
  s.v = v;

  if (slope > 0 && s.air <= 0 && s.v < MC.vMin) {
    // 오르막에서 멈춤: 하트 하나, 오르막 시작점으로 복귀
    s.stats.stalls += 1;
    s.hearts -= 1;
    s.stats.damage += 1;
    s.events.push({ type: "stall" });
    s.x = hillRunStart(layout, s.x, s.choices);
    s.v = MC.vBase;
    s.invuln = MC.invuln;
    s.tilt = 0;
  } else {
    // 6) 전진
    const x0 = s.x;
    s.x += s.v * dt;
    // 갈림길 통과 순간 기울기로 길을 정한다
    for (const seg of layout.segments) {
      if (seg.kind === "switch" && x0 < seg.forkAt && s.x >= seg.forkAt) {
        const choice: 0 | 1 = s.tilt > MC.forkDeadzone ? 1 : 0;
        s.choices[seg.index] = choice;
        s.events.push({ type: "fork", choice });
      }
    }
    // 보석: 조각을 끝까지 지나면 얻는다
    const after = terrainAt(layout, s.x, s.choices);
    if (after.key !== terrain.key) {
      if (terrain.piece.gems && !s.gemKeys.includes(terrain.key)) {
        s.gemKeys.push(terrain.key);
        s.gems += terrain.piece.gems;
      }
    }
    terrain = after;
  }

  // 7) 바퀴 판정
  const bothGap = terrain.left === "gap" && terrain.right === "gap";
  const oneGap = terrain.left !== terrain.right && (terrain.left === "gap" || terrain.right === "gap");
  const locked = s.locked.includes(terrain.key);

  if (bothGap && s.air <= 0 && !locked) {
    s.gapTime += dt;
    if (s.gapTime > MC.coyote) {
      damage(s, terrain.key, "fall");
      s.stats.falls += 1;
      // 자동 복귀: 구멍 건너편에 올려 놓고 속도는 최저로
      s.x = terrain.piece.end + 0.05;
      s.v = MC.vMin;
      s.gapTime = 0;
      s.cooldown = 0.1;
    }
  } else {
    s.gapTime = 0;
  }

  if (oneGap && !locked) {
    const needRight = terrain.left === "gap";
    const ok = needRight ? s.tilt >= MC.tiltNeed : s.tilt <= -MC.tiltNeed;
    if (ok) s.wheelGrace = Math.max(0, s.wheelGrace - dt * 2);
    else s.wheelGrace += dt;
    if (s.wheelGrace > cfg.graceLimit) {
      damage(s, terrain.key, "tilt-hit");
      s.stats.tiltHits += 1;
      s.wheelGrace = 0;
      s.v = MC.vMin;
    }
  } else {
    s.wheelGrace = 0;
  }

  if (landed) {
    s.events.push({ type: "land", clean: s.invuln <= 0 });
  }

  // 8) 체크포인트와 종점
  const nextCp = layout.checkpoints[s.checkpoint + 1];
  if (nextCp !== undefined && s.x >= nextCp) {
    s.checkpoint += 1;
    s.events.push({ type: "checkpoint" });
  }
  if (s.hearts <= 0) {
    s.hearts = 0;
    s.status = "failed";
    s.events.push({ type: "fail" });
  } else if (s.x >= layout.length - 0.01) {
    s.x = layout.length;
    s.status = "won";
    s.events.push({ type: "win" });
  }
  return s;
}

// ---------------------------------------------------------------- 신호와 시야

export type Hazard = {
  kind: "jump" | "tilt" | "hill" | "fork";
  /** 경고 문구가 가리키는 방향(기울이기에서 건너야 할 쪽). */
  side?: "left" | "right";
  start: number;
  end: number;
  /** 도착까지 남은 시간(초). */
  eta: number;
};

/** 앞쪽 `within`초 이내에 있는 가장 가까운 위험. 분기는 두 길 모두 본다. */
export function nextHazard(layout: Layout, x: number, v: number, choices: Choices, within: number): Hazard | null {
  const reach = Math.max(1, v) * within;
  const step = 0.25;
  for (let d = 0; d <= reach; d += step) {
    const t = terrainAt(layout, x + d, choices);
    const eta = Math.max(0, (t.piece.start - x) / Math.max(1, v));
    if (t.fork && x + d >= t.fork.start) {
      return { kind: "fork", start: t.fork.forkAt - 0.1, end: t.fork.forkAt, eta: Math.max(0, (t.fork.forkAt - x) / Math.max(1, v)) };
    }
    const bothGap = t.left === "gap" && t.right === "gap";
    if (bothGap) return { kind: "jump", start: t.piece.start, end: t.piece.end, eta };
    if (t.left !== t.right) {
      return { kind: "tilt", side: t.left === "gap" ? "right" : "left", start: t.piece.start, end: t.piece.end, eta };
    }
    if (t.slope > 0) return { kind: "hill", start: t.piece.start, end: t.piece.end, eta };
  }
  return null;
}

/** 화면에 그릴 지형 높이(시각 전용). 내리막은 내려가고 오르막은 올라간다. */
export function heightAt(layout: Layout, x: number, choices: Choices): number {
  const K = 0.06;
  let h = 0;
  for (const seg of layout.segments) {
    if (seg.kind === "switch") continue;
    const sl = seg.slope ?? 0;
    if (!sl) continue;
    const covered = clamp(x - seg.start, 0, seg.length);
    h += sl * K * covered;
  }
  void choices;
  return h;
}
