/** Tap-race: tap (click, touch or Space) `taps needed` times before time runs out. */
export const RUN_SECONDS = 6;

export function runGoal(failedTries: number): number {
  return Math.max(18, 30 - failedTries * 4);
}

export function runProgress(taps: number, goal: number): number {
  return Math.max(0, Math.min(1, taps / goal));
}

export function runWins(taps: number, goal: number): boolean {
  return taps >= goal;
}
