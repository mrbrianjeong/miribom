import { randInt, type Rng } from "@/lib/game/rng";

/** M01 열쇠 사다리(1F). rows[r]는 r번째 가로줄이 이어 주는 왼쪽 세로줄 번호 목록. */
export type Ladder = { lanes: number; rows: number[][] };

export function buildLadder(rng: Rng, lanes: number, rowCount = 9): Ladder {
  const rows: number[][] = [];
  for (let r = 0; r < rowCount; r += 1) {
    const bridges: number[] = [];
    for (let i = 0; i < lanes - 1; i += 1) {
      const adjacent = bridges.includes(i - 1);
      if (!adjacent && rng() < 0.5) bridges.push(i);
    }
    rows.push(bridges);
  }
  return { lanes, rows };
}

/** 출발 줄에서 끝 줄까지의 길. points는 [세로줄, 높이(0..rows)] 꼭짓점. */
export function traceLadder(ladder: Ladder, start: number): { end: number; points: [number, number][] } {
  let lane = start;
  const points: [number, number][] = [[lane, 0]];
  ladder.rows.forEach((bridges, r) => {
    const y = r + 0.5;
    let next = lane;
    if (bridges.includes(lane)) next = lane + 1;
    else if (bridges.includes(lane - 1)) next = lane - 1;
    if (next !== lane) {
      points.push([lane, y], [next, y]);
      lane = next;
    }
  });
  points.push([lane, ladder.rows.length]);
  return { end: lane, points };
}

export type LadderRound = { ladder: Ladder; keyEnd: number; winningStart: number };

/** 실패하면 줄이 3개로 줄고, 쉬운 모드는 시작부터 3개이며 정답 줄이 반짝인다. */
export function ladderLanes(effFails: number): number {
  return effFails >= 1 ? 3 : 4;
}

export function ladderRound(rng: Rng, effFails: number): LadderRound {
  const lanes = ladderLanes(effFails);
  const ladder = buildLadder(rng, lanes);
  const keyEnd = randInt(rng, lanes);
  let winningStart = 0;
  for (let s = 0; s < lanes; s += 1) {
    if (traceLadder(ladder, s).end === keyEnd) winningStart = s;
  }
  return { ladder, keyEnd, winningStart };
}
