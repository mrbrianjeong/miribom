"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { effectiveFails, isEasy } from "@/lib/quest/castle/common";
import { ladderRound, traceLadder } from "@/lib/quest/castle/ladder";
import { KeyIcon, Sheep } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { useActions } from "./use-actions";
import { newSeed, useFinish } from "./use-frame-loop";

const W = 360;
const H = 400;
const TOP = 70;
const BOTTOM = 320;

/** M01 열쇠 사다리(1F 달빛 정원): 출발 줄을 골라 열쇠를 가진 양에게 간다. */
function LadderMission({ input, difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const eff = effectiveFails(failures, difficulty);
  const easy = isEasy(difficulty);
  const [round] = useState(() => ladderRound(mulberry32(newSeed()), eff));
  const [picked, setPicked] = useState<number | null>(null);
  const [cursor, setCursor] = useState(1);
  const [drawn, setDrawn] = useState(false);
  const finish = useFinish(onSuccess, onFail, reducedMotion);
  const busy = useRef(false);

  const lanes = round.ladder.lanes;
  const rows = round.ladder.rows.length;
  const laneX = (i: number) => 50 + (i * (W - 100)) / (lanes - 1);
  const yy = (y: number) => (y === 0 ? TOP : y === rows ? BOTTOM : TOP + (y * (BOTTOM - TOP)) / rows);

  const choose = (lane: number) => {
    if (busy.current) return;
    busy.current = true;
    setPicked(lane);
    const ok = traceLadder(round.ladder, lane).end === round.keyEnd;
    requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)));
    finish(ok ? "success" : "fail", reducedMotion ? 500 : 1900);
  };

  useActions(input, {
    onPress: (a) => {
      if (busy.current) return;
      if (a === "left") setCursor((c) => Math.max(0, c - 1));
      if (a === "right") setCursor((c) => Math.min(lanes - 1, c + 1));
      if (a === "act" || a === "down") choose(Math.min(cursor, lanes - 1));
    },
  });

  const path = picked === null ? null : traceLadder(round.ladder, picked);
  const points = path?.points.map(([l, y]) => `${laneX(l)},${yy(y)}`).join(" ");
  const length = path
    ? path.points.reduce((sum, p, i, arr) => (i === 0 ? 0 : sum + Math.hypot(laneX(p[0]) - laneX(arr[i - 1][0]), yy(p[1]) - yy(arr[i - 1][1]))), 0)
    : 0;
  const status = picked === null ? "출발 줄을 골라요 (← →, 행동)" : path?.end === round.keyEnd ? "열쇠 양을 찾았어요!" : "다른 양이었어요. 솜이: 다시!";
  const cursorLane = Math.min(cursor, lanes - 1);

  return (
    <Frame status={status}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label={`세로줄 ${lanes}개 사다리. 열쇠를 가진 양은 ${round.keyEnd + 1}번째 줄 아래에 있습니다.`}>
        {Array.from({ length: lanes }, (_, i) => (
          <line key={i} x1={laneX(i)} y1={TOP} x2={laneX(i)} y2={BOTTOM} className="stroke-muted-foreground" strokeWidth="3" strokeLinecap="round" />
        ))}
        {round.ladder.rows.flatMap((bridges, r) =>
          bridges.map((i) => <line key={`${r}-${i}`} x1={laneX(i)} y1={yy(r + 0.5)} x2={laneX(i + 1)} y2={yy(r + 0.5)} className="stroke-muted-foreground" strokeWidth="3" strokeLinecap="round" />),
        )}
        {points ? (
          <polyline
            points={points}
            fill="none"
            className="stroke-primary"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={length}
            strokeDashoffset={drawn || reducedMotion ? 0 : length}
            style={{ transition: reducedMotion ? "none" : "stroke-dashoffset 1.6s linear" }}
          />
        ) : null}
        {Array.from({ length: lanes }, (_, i) => (
          <g key={i} role="button" tabIndex={-1} aria-label={`${i + 1}번째 줄에서 출발`} onClick={() => choose(i)} className="cursor-pointer outline-none">
            <circle cx={laneX(i)} cy={42} r={22} className={i === cursorLane && picked === null ? "fill-primary/20 stroke-primary" : "fill-card stroke-border"} strokeWidth="3" />
            <text x={laneX(i)} y={48} textAnchor="middle" className="fill-foreground text-[16px] font-semibold">
              {i + 1}
            </text>
            {easy && picked === null && i === round.winningStart ? <circle cx={laneX(i)} cy={42} r={27} fill="none" className="stroke-primary" strokeWidth="2" strokeDasharray="4 4" /> : null}
          </g>
        ))}
        {Array.from({ length: lanes }, (_, i) => (
          <g key={i}>
            <Sheep x={laneX(i)} y={354} scale={1.3} />
            {i === round.keyEnd ? <KeyIcon x={laneX(i) + 4} y={322} scale={1.2} /> : null}
          </g>
        ))}
        <text x={W / 2} y={392} textAnchor="middle" className="fill-muted-foreground text-[12px]">
          열쇠를 가진 양
        </text>
      </svg>
    </Frame>
  );
}

export default function LadderMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <LadderMission {...props} />
    </ClientOnly>
  );
}
