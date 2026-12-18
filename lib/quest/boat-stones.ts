// 나무 징검다리 건너기의 순수 규칙. 화면, 소리, 입력 장치는 모른다.
// 강 한가운데 징검다리를 한 줄씩 건넌다. 키는 ←/→(가고 싶은 줄 고르기)와 Space(뛰기).
// 움직이는 돌, 가라앉는 돌, 썩은 돌이 섞여 있어 "때"를 보고 뛴다.

export const ST = {
  dt: 1 / 60,
  maxCatchUpSteps: 5,
  airtime: 0.5,
  cooldown: 0.15,
  /** 착지 직전까지 미리 눌러 둘 수 있는 시간. */
  buffer: 0.35,
  /** 도착한 줄(lane)과 돌 중심이 이만큼 가까워야 착지한다. */
  landTol: 0.42,
  landTolEasy: 0.7,
  sinkDelay: 1.6,
  sinkRecover: 3,
  invuln: 0.8,
  laneStep: 1,
} as const;

export type StoneKind = "solid" | "sink" | "drift" | "rotten";
export type Lane = -1 | 0 | 1;

export type Stone = {
  lane: Lane;
  kind: StoneKind;
  /** drift: 좌우로 움직이는 폭(줄 단위)과 주기(초). */
  amp?: number;
  period?: number;
  phase?: number;
};

export type Row = Stone[];

/** 열두 줄. 0번째는 출발 둑, 마지막 다음이 건너편 둑이다. */
export const STONE_ROWS: Row[] = [
  [{ lane: -1, kind: "solid" }, { lane: 1, kind: "solid" }],
  [{ lane: 0, kind: "solid" }, { lane: 1, kind: "rotten" }],
  [{ lane: -1, kind: "sink" }, { lane: 0, kind: "solid" }, { lane: 1, kind: "sink" }],
  [{ lane: 0, kind: "drift", amp: 1, period: 4, phase: 0 }],
  [{ lane: -1, kind: "solid" }, { lane: 0, kind: "rotten" }, { lane: 1, kind: "solid" }],
  [{ lane: 1, kind: "sink" }, { lane: -1, kind: "solid" }],
  [{ lane: 0, kind: "drift", amp: 1, period: 3.4, phase: 2 }],
  [{ lane: -1, kind: "sink" }, { lane: 0, kind: "rotten" }, { lane: 1, kind: "sink" }],
  [{ lane: 0, kind: "drift", amp: 1, period: 3, phase: 1 }, { lane: 1, kind: "rotten" }],
  [{ lane: -1, kind: "solid" }, { lane: 1, kind: "sink" }],
  [{ lane: 0, kind: "drift", amp: 1, period: 2.8, phase: 3 }],
  [{ lane: 0, kind: "solid" }],
];

export const ROW_COUNT = STONE_ROWS.length; // 건너편 둑은 row === ROW_COUNT + 1

export type StoneConfig = {
  easy: boolean;
  failures: number;
  maxHp: number;
  landTol: number;
  sinkDelay: number;
  driftScale: number;
  /** 2번 이상 실패하면 썩은 돌이 단단해진다. */
  rottenFixed: boolean;
  warnLead: number;
};

export function makeStoneConfig(opts: { difficulty: "easy" | "normal"; failures: number; reducedMotion?: boolean }): StoneConfig {
  const easy = opts.difficulty === "easy";
  const failures = Math.max(0, Math.floor(opts.failures));
  return {
    easy,
    failures,
    maxHp: easy ? 5 : 3,
    landTol: easy ? ST.landTolEasy : ST.landTol + Math.min(0.12, failures * 0.04),
    sinkDelay: (easy ? ST.sinkDelay * 1.6 : ST.sinkDelay) + 0.15 * failures,
    driftScale: easy ? 1.4 : 1,
    rottenFixed: failures >= 2,
    warnLead: ((easy ? 1.5 : 1.0) + 0.15 * failures) * (opts.reducedMotion ? 1.5 : 1),
  };
}

export const stoneKey = (row: number, i: number) => `${row}.${i}`;

/** 돌의 가로 위치(줄 단위). 움직이는 돌은 시간에 따라 흔들린다. */
export function stoneX(stone: Stone, t: number, cfg: StoneConfig): number {
  if (stone.kind !== "drift") return stone.lane;
  const period = (stone.period ?? 3.5) * cfg.driftScale;
  return stone.lane + (stone.amp ?? 1) * Math.sin((2 * Math.PI * t) / period + (stone.phase ?? 0));
}

export function effectiveKind(stone: Stone, cfg: StoneConfig): StoneKind {
  return stone.kind === "rotten" && cfg.rottenFixed ? "solid" : stone.kind;
}

export type StoneEvent =
  | { type: "jump" }
  | { type: "land"; kind: StoneKind }
  | { type: "splash"; reason: "miss" | "rotten" | "sunk" }
  | { type: "sink" }
  | { type: "aim"; lane: Lane }
  | { type: "win" }
  | { type: "fail" };

export type StoneState = {
  t: number;
  /** 지금 서 있는 줄. 0은 출발 둑, ROW_COUNT+1은 건너편 둑. */
  row: number;
  /** 서 있는 돌의 번호(둑이면 null). */
  idx: number | null;
  x: number;
  aim: Lane;
  /** 공중에 있을 때 남은 시간. */
  air: number;
  jump: { fromX: number; toRow: number; toIdx: number | null; toLane: Lane; landX: number } | null;
  cooldown: number;
  buffer: number;
  bufferedAim: Lane | null;
  /** 서 있는 sink 돌이 가라앉기까지 지난 시간. */
  standing: number;
  sunkUntil: Record<string, number>;
  hp: number;
  invuln: number;
  status: "running" | "won" | "failed";
  events: StoneEvent[];
  stats: { jumps: number; splashes: number };
};

export function initStones(cfg: StoneConfig, row = 0): StoneState {
  return {
    t: 0,
    row,
    idx: null,
    x: 0,
    aim: 0,
    air: 0,
    jump: null,
    cooldown: 0,
    buffer: 0,
    bufferedAim: null,
    standing: 0,
    sunkUntil: {},
    hp: cfg.maxHp,
    invuln: 0,
    status: "running",
    events: [],
    stats: { jumps: 0, splashes: 0 },
  };
}

export function restartStones(cfg: StoneConfig, prev: StoneState): StoneState {
  const s = initStones(cfg, Math.max(0, Math.min(prev.row, ROW_COUNT)));
  s.stats = { ...prev.stats };
  return s;
}

export type StoneInput = { moveAim: -1 | 0 | 1; jump: boolean };
export const NO_STONE_INPUT: StoneInput = { moveAim: 0, jump: false };

const clampLane = (n: number): Lane => Math.max(-1, Math.min(1, Math.round(n))) as Lane;

/** 어느 줄에서 뛸 수 있는지: 서 있는 곳에서 한 줄 이내로 고른다. */
export function aimRange(s: StoneState): [Lane, Lane] {
  const c = Math.round(s.x);
  return [clampLane(c - ST.laneStep), clampLane(c + ST.laneStep)];
}

/** 지금 뛰면 landT에 `lane` 줄에 서게 될 돌을 찾는다. */
export function stoneAtLanding(s: StoneState, cfg: StoneConfig, toRow: number, lane: Lane, landT: number): { idx: number; kind: StoneKind; x: number } | null {
  const row = STONE_ROWS[toRow - 1];
  if (!row) return null;
  let best: { idx: number; kind: StoneKind; x: number } | null = null;
  let bestD = Infinity;
  row.forEach((stone, i) => {
    if ((s.sunkUntil[stoneKey(toRow, i)] ?? 0) > landT) return;
    const x = stoneX(stone, landT, cfg);
    const d = Math.abs(x - lane);
    if (d <= cfg.landTol && d < bestD) {
      bestD = d;
      best = { idx: i, kind: effectiveKind(stone, cfg), x };
    }
  });
  return best;
}

function respawn(s: StoneState, reason: "miss" | "rotten" | "sunk") {
  s.hp -= 1;
  s.invuln = ST.invuln;
  s.stats.splashes += 1;
  s.events.push({ type: "splash", reason });
  s.air = 0;
  s.jump = null;
  s.standing = 0;
  // 한 줄 앞으로 못 갔으면 있던 자리로, 가라앉았다면 바로 앞 줄의 가운데 돌로
  const back = reason === "sunk" ? Math.max(0, s.row - 1) : s.row;
  s.row = back;
  s.idx = null;
  if (back > 0) {
    const row = STONE_ROWS[back - 1];
    const solidIdx = row.findIndex((st) => st.kind === "solid");
    s.idx = solidIdx >= 0 ? solidIdx : 0;
    s.x = row[s.idx].lane;
  } else s.x = 0;
  s.aim = clampLane(s.x);
}

export function stepStones(cfg: StoneConfig, prev: StoneState, input: StoneInput, dt: number = ST.dt): StoneState {
  if (prev.status !== "running") return { ...prev, events: [] };
  const s: StoneState = { ...prev, sunkUntil: { ...prev.sunkUntil }, stats: { ...prev.stats }, events: [], jump: prev.jump ? { ...prev.jump } : null };
  s.t += dt;
  s.invuln = Math.max(0, s.invuln - dt);
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.buffer = Math.max(0, s.buffer - dt);

  // 겨냥: 현재 위치에서 한 줄 안으로만 옮길 수 있다
  if (input.moveAim !== 0 && s.air <= 0) {
    const [lo, hi] = aimRange(s);
    s.aim = Math.max(lo, Math.min(hi, s.aim + input.moveAim)) as Lane;
    s.events.push({ type: "aim", lane: s.aim });
  }
  if (input.jump) {
    s.buffer = ST.buffer;
    s.bufferedAim = s.aim;
  }

  // 서 있는 돌을 따라 움직인다(움직이는 돌), 가라앉는 돌은 시간이 지나면 가라앉는다
  if (s.air <= 0 && s.idx !== null && s.row >= 1 && s.row <= ROW_COUNT) {
    const stone = STONE_ROWS[s.row - 1][s.idx];
    s.x = stoneX(stone, s.t, cfg);
    if (effectiveKind(stone, cfg) === "sink") {
      s.standing += dt;
      if (s.standing > cfg.sinkDelay) {
        s.sunkUntil[stoneKey(s.row, s.idx)] = s.t + ST.sinkRecover;
        s.events.push({ type: "sink" });
        respawn(s, "sunk");
      }
    }
  }

  // 뛰기
  if (s.buffer > 0 && s.air <= 0 && s.cooldown <= 0 && s.row <= ROW_COUNT) {
    const toRow = s.row + 1;
    const lane = s.bufferedAim ?? s.aim;
    const landT = s.t + ST.airtime;
    s.stats.jumps += 1;
    s.events.push({ type: "jump" });
    s.buffer = 0;
    if (toRow === ROW_COUNT + 1) {
      s.jump = { fromX: s.x, toRow, toIdx: null, toLane: 0, landX: 0 };
    } else {
      let hit = stoneAtLanding(s, cfg, toRow, lane, landT);
      // 쉬운 모드: 가까운 돌로 살짝 끌어 준다
      if (!hit && cfg.easy) {
        const near = STONE_ROWS[toRow - 1]
          .map((st, i) => ({ i, st, x: stoneX(st, landT, cfg) }))
          .filter((c) => (s.sunkUntil[stoneKey(toRow, c.i)] ?? 0) <= landT && Math.abs(c.x - lane) <= 1.1)
          .sort((a, b) => Math.abs(a.x - lane) - Math.abs(b.x - lane))[0];
        if (near) hit = { idx: near.i, kind: effectiveKind(near.st, cfg), x: near.x };
      }
      s.jump = { fromX: s.x, toRow, toIdx: hit ? hit.idx : null, toLane: lane, landX: hit ? hit.x : lane };
    }
    s.air = ST.airtime;
    s.idx = null;
  }

  if (s.air > 0) {
    s.air -= dt;
    const j = s.jump!;
    const k = 1 - Math.max(0, s.air) / ST.airtime;
    s.x = j.fromX + (j.landX - j.fromX) * k;
    if (s.air <= 0) {
      s.air = 0;
      s.cooldown = ST.cooldown;
      if (j.toRow === ROW_COUNT + 1) {
        s.row = j.toRow;
        s.x = 0;
        s.jump = null;
        s.events.push({ type: "land", kind: "solid" });
        s.status = "won";
        s.events.push({ type: "win" });
      } else if (j.toIdx === null) {
        // 빈 물에 떨어짐
        s.row = j.toRow - 1;
        s.jump = null;
        // 아직 건너편이 아니므로 원래 줄에 돌아간다
        respawn(s, "miss");
      } else {
        const stone = STONE_ROWS[j.toRow - 1][j.toIdx];
        const kind = effectiveKind(stone, cfg);
        s.row = j.toRow;
        s.idx = j.toIdx;
        s.x = stoneX(stone, s.t, cfg);
        s.jump = null;
        s.standing = 0;
        s.aim = clampLane(s.x);
        s.events.push({ type: "land", kind });
        if (kind === "rotten") {
          s.sunkUntil[stoneKey(j.toRow, j.toIdx)] = s.t + 6;
          // 썩은 돌은 밟는 순간 부서진다: 앞 줄 돌로 되돌아간다
          s.row = j.toRow - 1;
          respawn(s, "rotten");
        }
      }
      // 입력 버퍼: 착지 직전에 눌러 둔 점프는 이어서 뛴다(쿨다운 뒤)
    }
  }

  if (s.hp <= 0) {
    s.hp = 0;
    s.status = "failed";
    s.events.push({ type: "fail" });
  }
  return s;
}

/** 곧 위험해질 돌(썩음, 가라앉음) 종류를 알려 주는 표시용 정보. */
export function standingWarning(cfg: StoneConfig, s: StoneState): number {
  if (s.idx === null || s.row < 1 || s.row > ROW_COUNT) return 0;
  const stone = STONE_ROWS[s.row - 1][s.idx];
  if (effectiveKind(stone, cfg) !== "sink") return 0;
  return Math.min(1, s.standing / cfg.sinkDelay);
}
