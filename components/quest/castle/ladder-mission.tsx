"use client";

import { useMemo, useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { effectiveFails, isEasy } from "@/lib/quest/castle/common";
import { ladderRound, traceLadder } from "@/lib/quest/castle/ladder";
import { KeyIcon, Sheep } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { useActions } from "./use-actions";
import { newSeed, useLater } from "./use-frame-loop";

const W = 360;
const H = 400;
const TOP = 70;
const BOTTOM = 320;

/** M01 열쇠 사다리(1F 달빛 정원): 출발 줄을 골라 열쇠를 가진 양에게 간다. */
function LadderMission({ difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const eff = effectiveFails(failures, difficulty);
  const easy = isEasy(difficulty);
  const [seed] = useState(newSeed);
  const [attempt, setAttempt] = useState(0);
  const round = useMemo(() => ladderRound(mulberry32(seed + attempt * 7919), eff), [seed, attempt, eff]);
  const [picked, setPicked] = useState<number | null>(null);
  const [cursor, setCursor] = useState(1);
  const [drawn, setDrawn] = useState(false);
  const later = useLater();
  const busy = useRef(false);

  const lanes = round.ladder.lanes;
  const rows = round.ladder.rows.length;
  const laneX = (i: number) => 50 + (i * (W - 100)) / (lanes - 1);
  const rowY = (r: number) => TOP + (r * (BOTTOM - TOP)) / rows;

  const choose = (lane: number) => {
    if (busy.current) return;
    busy.current = true;
    setPicked(lane);
    const ok = traceLadder(round.ladder, lane).end === round.keyEnd;
    // 선이 그려지는 동안 기다린 뒤 결과를 알린다.
    requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)));
    later(reducedMotion ? 600 : 1900, () => {
      if (ok) onSuccess();
      else {
        onFail();
        setPicked(null);
        setDrawn(false);
        setAttempt((a) => a + 1);
        busy.current = false;
      }
    });
  };

  useActions({
    onPress: (a) => {
      if (busy.current) return;
      if (a === "left") setCursor((c) => Math.max(0, c - 1));
      if (a === "right") setCursor((c) => Math.min(lanes - 1, c + 1));
      if (a === "act" || a === "down") choose(Math.min(cursor, lanes - 1));
    },
  });

  const path = picked === null ? null : traceLadder(round.ladder, picked);
  const points = path?.points.map(([l, y]) => `${laneX(l)},${y === 0 ? TOP : y === rows ? BOTTOM : rowY(y)}`).join(" ");
  const length = path
    ? path.points.reduce((sum, p, i, arr) => {
        if (i === 0) return 0;
        const [l0, y0] = arr[i - 1];
        const yy = (y: number) => (y === 0 ? TOP : y === rows ? BOTTOM : rowY(y));
        return sum + Math.hypot(laneX(p[0]) - laneX(l0), yy(p[1]) - yy(y0));
      }, 0)
    : 0;
  const ended = path?.end;
  const status = picked === null ? "출발 줄을 골라요" : ended === round.keyEnd ? "열쇠 양을 찾았어요!" : "다른 양이었어요. 솜이: 다시!";
  const cursorLane = Math.min(cursor, lanes - 1);

  return (
    <Frame title="열쇠 사다리" status={status} keys="←/→ 줄 고르기 · Space/Enter 출발 · 또는 위의 동그라미를 누르세요">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label={`세로줄 ${lanes}개 사다리. 열쇠를 가진 양은 ${round.keyEnd + 1}번째 줄 아래에 있습니다.`}>
        {Array.from({ length: lanes }, (_, i) => (
          <line key={i} x1={laneX(i)} y1={TOP} x2={laneX(i)} y2={BOTTOM} className="stroke-muted-foreground" strokeWidth="3" strokeLinecap="round" />
        ))}
        {round.ladder.rows.flatMap((bridges, r) =>
          bridges.map((i) => (
            <line key={`${r}-${i}`} x1={laneX(i)} y1={rowY(r + 0.5)} x2={laneX(i + 1)} y2={rowY(r + 0.5)} className="stroke-muted-foreground" strokeWidth="3" strokeLinecap="round" />
          )),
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
        {Array.from({ length: lanes }, (_, i) => {
          const isWinner = easy && picked === null && i === round.winningStart;
          return (
            <g
              key={i}
              role="button"
              tabIndex={0}
              aria-label={`${i + 1}번째 줄에서 출발`}
              onClick={() => choose(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  choose(i);
                }
              }}
              className="cursor-pointer outline-none"
            >
              <circle cx={laneX(i)} cy={42} r={22} className={i === cursorLane && picked === null ? "fill-primary/20 stroke-primary" : "fill-card stroke-border"} strokeWidth="3" />
              <text x={laneX(i)} y={48} textAnchor="middle" className="fill-foreground text-[16px] font-semibold">
                {i + 1}
              </text>
              {isWinner ? <circle cx={laneX(i)} cy={42} r={27} fill="none" className="stroke-primary" strokeWidth="2" strokeDasharray="4 4" /> : null}
            </g>
          );
        })}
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
