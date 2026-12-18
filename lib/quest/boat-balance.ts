// 외나무다리 균형 잡기의 순수 규칙. 화면, 소리, 입력 장치는 모른다.
// 좁은 다리를 자동으로 걷는다. 바람이 한쪽으로 밀면 반대쪽으로 기울여 균형을 잡고,
// 판자가 빠진 곳은 Space로 뛰어넘는다. Space를 누르고 있으면(버티기) 천천히 걷는 대신 더 안정적이다.

export const BL = {
  dt: 1 / 60,
  maxCatchUpSteps: 5,
  length: 78,
  walk: 1.6,
  braceWalk: 0.7,
  /** 공중에서 앞으로 나아가는 빠르기. 빈 판자는 한 번의 도약으로 건넌다. */
  leap: 3.2,
  /** 불안정한 정도: 기울어질수록 더 기운다. */
  unstable: 2.0,
  control: 7.5,
  damping: 1.3,
  tiltRise: 0.25,
  tiltFall: 0.2,
  airtime: 0.5,
  jumpCooldown: 0.2,
  buffer: 0.35,
  braceGain: 0.5,
  invuln: 0.9,
  /** 이 기울기에 닿으면 떨어진다. */
  limit: 1,
} as const;

export type Gust = {
  at: number;
  len: number;
  /** 양수는 오른쪽으로 민다. */
  force: number;
};

export type PlankGap = { at: number; len: number };

export type Narrow = { at: number; len: number; factor: number };

export const GUSTS: Gust[] = [
  { at: 8, len: 3, force: 2.2 },
  { at: 16, len: 3, force: -2.6 },
  { at: 26, len: 2.4, force: 3.0 },
  { at: 31, len: 2.4, force: -3.0 },
  { at: 46, len: 3, force: 3.2 },
  { at: 52, len: 3, force: -3.4 },
  { at: 60, len: 2.4, force: 3.6 },
  { at: 64, len: 2.4, force: -3.6 },
];

export const GAPS: PlankGap[] = [
  { at: 21, len: 0.9 },
  { at: 39, len: 1.0 },
  { at: 57, len: 1.1 },
  { at: 70, len: 1.2 },
];

export const NARROWS: Narrow[] = [
  { at: 44, len: 18, factor: 1.35 },
  { at: 58, len: 14, factor: 1.5 },
];

export const CHECKPOINTS = [0, 24, 42, 66];

export type BalanceConfig = {
  easy: boolean;
  failures: number;
  maxHp: number;
  gustScale: number;
  unstable: number;
  autoJump: boolean;
  warnLead: number;
};

export function makeBalanceConfig(opts: { difficulty: "easy" | "normal"; failures: number; reducedMotion?: boolean }): BalanceConfig {
  const easy = opts.difficulty === "easy";
  const failures = Math.max(0, Math.floor(opts.failures));
  return {
    easy,
    failures,
    maxHp: easy ? 5 : 3,
    gustScale: (easy ? 0.65 : 1) * Math.max(0.6, 1 - 0.08 * failures),
    unstable: easy ? BL.unstable * 0.7 : BL.unstable,
    autoJump: easy,
    warnLead: ((easy ? 1.5 : 1.0) + 0.15 * failures) * (opts.reducedMotion ? 1.5 : 1),
  };
}

export type BalanceEvent =
  | { type: "jump" }
  | { type: "land" }
  | { type: "fall"; reason: "lean" | "gap" }
  | { type: "gust"; dir: 1 | -1 }
  | { type: "checkpoint" }
  | { type: "win" }
  | { type: "fail" };

export type BalanceState = {
  t: number;
  p: number;
  /** -1…1, ±1에서 떨어진다. 양수는 오른쪽으로 기울어짐. */
  lean: number;
  omega: number;
  /** 입력 보간 뒤의 기울이기(−1…1). */
  tilt: number;
  air: number;
  cooldown: number;
  buffer: number;
  brace: boolean;
  hp: number;
  invuln: number;
  checkpoint: number;
  gustLive: number;
  status: "running" | "won" | "failed";
  events: BalanceEvent[];
  stats: { falls: number; jumps: number };
};

export type BalanceInput = { tilt: number; jump: boolean; brace: boolean };
export const NO_BALANCE_INPUT: BalanceInput = { tilt: 0, jump: false, brace: false };

export function initBalance(cfg: BalanceConfig, checkpoint = 0): BalanceState {
  return {
    t: 0,
    p: CHECKPOINTS[checkpoint] ?? 0,
    lean: 0,
    omega: 0,
    tilt: 0,
    air: 0,
    cooldown: 0,
    buffer: 0,
    brace: false,
    hp: cfg.maxHp,
    invuln: 0,
    checkpoint,
    gustLive: 0,
    status: "running",
    events: [],
    stats: { falls: 0, jumps: 0 },
  };
}

export function restartBalance(cfg: BalanceConfig, prev: BalanceState): BalanceState {
  const s = initBalance(cfg, prev.checkpoint);
  s.stats = { ...prev.stats };
  return s;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const moveToward = (cur: number, target: number, maxDelta: number) =>
  Math.abs(target - cur) <= maxDelta ? target : cur + Math.sign(target - cur) * maxDelta;

export function gustAt(p: number, scale: number): number {
  const g = GUSTS.find((q) => p >= q.at && p < q.at + q.len);
  if (!g) return 0;
  // 부드럽게 불어 오르고 사라진다
  const k = (p - g.at) / g.len;
  return g.force * scale * Math.sin(Math.PI * k);
}

export const narrowFactor = (p: number) => NARROWS.find((n) => p >= n.at && p < n.at + n.len)?.factor ?? 1;

export const gapAt = (p: number) => GAPS.find((g) => p >= g.at && p < g.at + g.len) ?? null;

/** 앞으로 `lead`초 안에 올 가장 가까운 위험 */
export function nextWarning(s: BalanceState, cfg: BalanceConfig): { kind: "gust"; dir: 1 | -1; eta: number } | { kind: "gap"; eta: number } | null {
  const reach = BL.walk * cfg.warnLead;
  let best: { kind: "gust"; dir: 1 | -1; eta: number } | { kind: "gap"; eta: number } | null = null;
  for (const g of GUSTS) {
    if (g.at > s.p && g.at - s.p <= reach) {
      const eta = (g.at - s.p) / BL.walk;
      if (!best || eta < best.eta) best = { kind: "gust", dir: g.force > 0 ? 1 : -1, eta };
    }
  }
  for (const g of GAPS) {
    if (g.at > s.p && g.at - s.p <= reach) {
      const eta = (g.at - s.p) / BL.walk;
      if (!best || eta < best.eta) best = { kind: "gap", eta };
    }
  }
  return best;
}

export function stepBalance(cfg: BalanceConfig, prev: BalanceState, input: BalanceInput, dt: number = BL.dt): BalanceState {
  if (prev.status !== "running") return { ...prev, events: [] };
  const s: BalanceState = { ...prev, stats: { ...prev.stats }, events: [] };
  s.t += dt;
  s.invuln = Math.max(0, s.invuln - dt);
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.buffer = Math.max(0, s.buffer - dt);
  s.brace = input.brace;

  const target = clamp(input.tilt, -1, 1);
  s.tilt = moveToward(s.tilt, target, dt / (Math.abs(target) < 1e-6 ? BL.tiltFall : BL.tiltRise));

  if (input.jump) s.buffer = BL.buffer;

  // 점프(판자 앞에서만 의미가 있다). 자동 점프는 빈 판자 직전에 뛴다.
  const wasAir = s.air > 0;
  s.air = Math.max(0, s.air - dt);
  const gapAhead = GAPS.find((g) => g.at > s.p && g.at - s.p <= BL.walk * 0.3);
  const wantJump = s.buffer > 0 || (cfg.autoJump && !!gapAhead);
  if (wantJump && s.air <= 0 && s.cooldown <= 0) {
    // 입력 선행: 빈 판자가 바로 앞이면 알맞은 순간까지 기다렸다 뛴다
    const g = GAPS.find((q) => q.at > s.p && q.at - s.p <= BL.walk * BL.buffer);
    if (g) {
      const timeToGap = (g.at - s.p) / BL.walk;
      const centred = Math.max(0, (BL.airtime - g.len / BL.leap) / 2);
      if (timeToGap <= centred + dt) {
        s.air = BL.airtime;
        s.buffer = 0;
        s.stats.jumps += 1;
        s.events.push({ type: "jump" });
      }
    } else if (s.buffer > 0 && !cfg.autoJump) {
      s.air = BL.airtime;
      s.buffer = 0;
      s.stats.jumps += 1;
      s.events.push({ type: "jump" });
    }
  }

  // 균형: 기울어질수록 더 기운다. 바람이 밀고, 입력이 반대로 민다.
  const factor = narrowFactor(s.p);
  const gust = gustAt(s.p, cfg.gustScale);
  const brace = s.brace ? BL.braceGain : 1;
  const accel =
    cfg.unstable * factor * s.lean * brace +
    gust * brace -
    BL.control * s.tilt -
    BL.damping * s.omega +
    // 걸을 때 생기는 작은 흔들림(결정적)
    0.35 * Math.sin(s.t * 3.1) * factor * brace;
  s.omega += accel * dt;
  s.lean += s.omega * dt;
  s.gustLive = gust;

  if (Math.abs(gust) > 0.5 && Math.abs(prev.gustLive) <= 0.5) s.events.push({ type: "gust", dir: gust > 0 ? 1 : -1 });

  // 걷기
  s.p += (wasAir || s.air > 0 ? BL.leap : s.brace ? BL.braceWalk : BL.walk) * dt;

  if (wasAir && s.air <= 0) {
    s.cooldown = BL.jumpCooldown;
    s.events.push({ type: "land" });
  }

  const fall = (reason: "lean" | "gap") => {
    if (s.invuln > 0 && reason === "lean") {
      s.lean = clamp(s.lean, -0.9, 0.9);
      s.omega = 0;
      return;
    }
    s.hp -= 1;
    s.stats.falls += 1;
    s.events.push({ type: "fall", reason });
    s.invuln = BL.invuln;
    s.p = CHECKPOINTS[s.checkpoint] ?? 0;
    s.lean = 0;
    s.omega = 0;
    s.tilt = 0;
    s.air = 0;
  };

  if (Math.abs(s.lean) >= BL.limit) fall("lean");
  else if (s.air <= 0 && gapAt(s.p)) fall("gap");

  const nextCp = CHECKPOINTS[s.checkpoint + 1];
  if (nextCp !== undefined && s.p >= nextCp) {
    s.checkpoint += 1;
    s.events.push({ type: "checkpoint" });
  }
  if (s.hp <= 0) {
    s.hp = 0;
    s.status = "failed";
    s.events.push({ type: "fail" });
  } else if (s.p >= BL.length) {
    s.status = "won";
    s.events.push({ type: "win" });
  }
  return s;
}
