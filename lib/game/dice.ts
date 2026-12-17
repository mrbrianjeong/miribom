import { type Rng, randInt } from "./rng";

export function rollDie(rng: Rng): number {
  return randInt(rng, 6) + 1;
}

/** Two dice: the sum must reach this to win. Eases by one per two failed tries (never below 5). */
export function diceTarget(failedTries: number): number {
  return Math.max(5, 8 - Math.floor(failedTries / 2));
}

export function diceWins(a: number, b: number, failedTries: number): boolean {
  return a + b >= diceTarget(failedTries);
}
