/**
 * Jump rope. The rope swings with a fixed period; its lowest point (where it
 * sweeps the ground) is at phase 0.5. A jump clears the rope when it starts
 * early enough that the player is in the air during that moment.
 */
export const ROPE_JUMPS_NEEDED = 3;

export function ropePeriodMs(failedTries: number): number {
  return Math.min(1500, 1000 + failedTries * 150);
}

/** Phase in [0,1) of the rope at time `t`. 0.5 is the ground sweep. */
export function ropePhase(t: number, periodMs: number): number {
  return (((t % periodMs) + periodMs) % periodMs) / periodMs;
}

/** Jump airtime in ms: the player is off the ground from `jumpAt` to `jumpAt + JUMP_MS`. */
export const JUMP_MS = 420;

/** Next ground sweep strictly after time `t`. */
export function nextSweep(t: number, periodMs: number): number {
  const sweepOffset = periodMs / 2;
  const base = Math.floor((t - sweepOffset) / periodMs) * periodMs + sweepOffset;
  return base > t ? base : base + periodMs;
}

/** A jump at `jumpAt` clears the sweep when the sweep lands inside the airtime. `grace` forgives a jump that is a hair late. */
export function jumpClears(jumpAt: number, periodMs: number, grace = 60): boolean {
  const sweep = nextSweep(jumpAt - grace, periodMs);
  return sweep <= jumpAt + JUMP_MS;
}

export function ropeNext(clears: number, ok: boolean): { clears: number; done: "win" | "lose" | null } {
  if (!ok) return { clears, done: "lose" };
  const n = clears + 1;
  return { clears: n, done: n >= ROPE_JUMPS_NEEDED ? "win" : null };
}
