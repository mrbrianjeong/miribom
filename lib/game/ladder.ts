import { type Rng, randInt } from "./rng";

/** `rungs[row]` lists the left line index of every bridge in that row (a bridge joins line i and i+1). */
export type Ladder = { lines: number; rungs: number[][] };

export function buildLadder(lines: number, rows: number, rng: Rng): Ladder {
  const rungs: number[][] = [];
  for (let r = 0; r < rows; r += 1) {
    const row: number[] = [];
    for (let i = 0; i < lines - 1; i += 1) {
      // Never two bridges that touch in one row, so a path has no ambiguity.
      if (row.includes(i - 1)) continue;
      if (randInt(rng, 100) < 45) row.push(i);
    }
    rungs.push(row);
  }
  return { lines, rungs };
}

/** The line index where a walker starting on `start` comes out, plus the visited (row, line) path. */
export function traceLadder(ladder: Ladder, start: number): { end: number; path: { row: number; line: number }[] } {
  let line = start;
  const path = [{ row: -1, line }];
  ladder.rungs.forEach((row, r) => {
    if (row.includes(line)) line += 1;
    else if (row.includes(line - 1)) line -= 1;
    path.push({ row: r, line });
  });
  return { end: line, path };
}

/** Prize slots: `prizes` of the `lines` exits hold the card. More prizes after failed tries. */
export function prizeCount(lines: number, failedTries: number): number {
  return Math.min(lines - 1, 1 + Math.floor(failedTries / 2));
}

/** Which exits hold the card. Deterministic for a given rng. */
export function pickPrizes(lines: number, count: number, rng: Rng): Set<number> {
  const open = Array.from({ length: lines }, (_, i) => i);
  const prizes = new Set<number>();
  while (prizes.size < count && open.length > 0) prizes.add(open.splice(randInt(rng, open.length), 1)[0]);
  return prizes;
}
