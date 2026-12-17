/** 스택 쌓기: stop the sliding block on top of the tower. The world is 100 units wide. */
export const STACK_W = 100;

export type Block = { x: number; w: number };
export type StackState = {
  layers: Block[];
  cur: Block & { dir: 1 | -1 };
  score: number;
  perfect: number;
  /** Last cut-off piece, for the view to let it fall. */
  cut: (Block & { level: number }) | null;
  done: "win" | "lose" | null;
};

export function stackTarget(failed: number): number {
  return Math.max(6, 8 - Math.floor(failed / 2));
}

export function stackSpeed(score: number, failed: number): number {
  return Math.max(24, 36 + score * 4 - failed * 4);
}

/** How close counts as perfect, in units. */
export function perfectWindow(failed: number): number {
  return 1.4 + failed * 0.6;
}

export function initStack(): StackState {
  const base = { x: 25, w: 50 };
  return { layers: [base], cur: { x: 0, w: base.w, dir: 1 }, score: 0, perfect: 0, cut: null, done: null };
}

export function stepStack(s: StackState, dt: number, failed: number): StackState {
  if (s.done) return s;
  let { x, dir } = s.cur;
  x += dir * stackSpeed(s.score, failed) * dt;
  const max = STACK_W - s.cur.w;
  if (x >= max) {
    x = max;
    dir = -1;
  } else if (x <= 0) {
    x = 0;
    dir = 1;
  }
  return { ...s, cur: { ...s.cur, x, dir } };
}

export function dropStack(s: StackState, failed: number): StackState {
  if (s.done) return s;
  const prev = s.layers[s.layers.length - 1];
  const cur = s.cur;
  const left = Math.max(prev.x, cur.x);
  const right = Math.min(prev.x + prev.w, cur.x + cur.w);
  const overlap = right - left;
  if (overlap <= 0) return { ...s, cut: { x: cur.x, w: cur.w, level: s.layers.length }, done: "lose" };

  const isPerfect = Math.abs(cur.x - prev.x) <= perfectWindow(failed);
  const placed: Block = isPerfect ? { x: prev.x, w: prev.w } : { x: left, w: overlap };
  const cut = isPerfect
    ? null
    : cur.x < prev.x
      ? { x: cur.x, w: prev.x - cur.x, level: s.layers.length }
      : { x: prev.x + prev.w, w: cur.x + cur.w - (prev.x + prev.w), level: s.layers.length };
  const score = s.score + 1;
  const layers = [...s.layers, placed];
  const done = score >= stackTarget(failed) ? "win" : null;
  const fromLeft = score % 2 === 0;
  return {
    layers,
    cur: { x: fromLeft ? 0 : STACK_W - placed.w, w: placed.w, dir: fromLeft ? 1 : -1 },
    score,
    perfect: s.perfect + (isPerfect ? 1 : 0),
    cut,
    done,
  };
}
