"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { isEasy } from "@/lib/quest/castle/common";
import {
  SCALE_NEED_HITS,
  initScale,
  nearZone,
  nextScaleAttempt,
  releaseFill,
  scaleConfig,
  startFill,
  stepScale,
  type ScaleState,
} from "@/lib/quest/castle/scale";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { Pad } from "./pad";
import { useActions } from "./use-actions";
import { buzz, newSeed, useFrameLoop, useLater } from "./use-frame-loop";

const W = 360;
const H = 420;
const G_TOP = 40;
const G_H = 340;

/** M03 저울 맞추기(3F 보물방): 금화를 쌓다가 표시 구간 안에서 놓는다. 3번 맞히면 금고가 열린다. */
function ScaleMission({ difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const easy = isEasy(difficulty);
  const cfg = scaleConfig(failures, difficulty);
  const [seed] = useState(newSeed);
  const rng = useRef(mulberry32(seed));
  const [first] = useState(() => initScale(mulberry32(seed + 1), cfg));
  const sim = useRef<ScaleState>(first);
  const [view, setView] = useState<ScaleState>(first);
  const near = useRef(false);
  const later = useLater();

  const commit = (s: ScaleState) => {
    sim.current = s;
    setView(s);
  };

  const { press, release } = useActions({
    onPress: (a) => {
      if (a === "act" || a === "up" || a === "down") commit(startFill(sim.current));
    },
    onRelease: (a) => {
      if (a === "act" || a === "up" || a === "down") handleResult(releaseFill(sim.current));
    },
  });

  function handleResult(s: ScaleState) {
    commit(s);
    if (s.phase !== "result") return;
    if (s.lastResult === "miss") buzz(80);
    if (s.status === "won") later(reducedMotion ? 300 : 1000, onSuccess);
    else {
      if (s.lastResult === "miss") onFail();
      later(reducedMotion ? 300 : 1000, () => commit(nextScaleAttempt(sim.current, rng.current, scaleConfig(failures, difficulty))));
    }
  }

  useFrameLoop((dt) => {
    const prev = sim.current;
    if (prev.phase !== "filling") return;
    const s = stepScale(prev, dt, cfg);
    if (s.phase === "result") {
      handleResult(s);
      return;
    }
    const isNear = nearZone(s);
    if (easy && isNear && !near.current) buzz(30);
    near.current = isNear;
    commit(s);
  });

  const levelY = G_TOP + G_H * (1 - view.level);
  const zoneTop = G_TOP + G_H * (1 - view.zone.hi);
  const zoneH = G_H * (view.zone.hi - view.zone.lo);
  const filling = view.phase === "filling";
  const status =
    view.phase === "result"
      ? view.status === "won"
        ? "금고가 열렸어요!"
        : view.lastResult === "hit"
          ? "딱 맞아요!"
          : "금화가 쏟아졌어요. 다시!"
      : filling
        ? easy && nearZone(view)
          ? "곧이에요… 놓으세요!"
          : "쌓는 중…"
        : "누르고 있으면 금화가 쌓여요";

  return (
    <Frame
      title="저울 맞추기"
      status={`${status} (${view.hits}/${SCALE_NEED_HITS})`}
      keys="Space/Enter를 누르고 있으면 쌓이고, 표시 구간 안에서 놓으세요"
      controls={
        <Pad label="금화 쌓기 (누르고 있기)" className="h-16 text-lg" onDown={() => press("act")} onUp={() => release("act")}>
          🪙 누르고 있기
        </Pad>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="금화 무게 게이지. 표시된 구간 안에서 놓아야 합니다.">
        <rect x="70" y={G_TOP} width="56" height={G_H} rx="10" className="fill-card stroke-border" strokeWidth="3" />
        <rect
          x="64"
          y={zoneTop}
          width="68"
          height={zoneH}
          rx="4"
          className={easy && filling && nearZone(view) ? "fill-primary/50 stroke-primary" : "fill-primary/25 stroke-primary"}
          strokeWidth="2.5"
          strokeDasharray="6 3"
        />
        <text x="140" y={zoneTop + zoneH / 2 + 5} className="fill-primary text-[14px] font-semibold">
          ◀ 여기!
        </text>
        <rect x="74" y={levelY} width="48" height={G_TOP + G_H - levelY} rx="6" className="fill-foreground/70" style={{ transition: "none" }} />
        <line x1="62" x2="134" y1={levelY} y2={levelY} className="stroke-foreground" strokeWidth="3" />
        {/* 금화 더미와 저울 */}
        <g transform="translate(260 300)">
          <rect x="-60" y="62" width="120" height="10" rx="5" className="fill-muted-foreground/60" />
          <polygon points="0,62 -14,100 14,100" className="fill-muted-foreground/60" />
          {Array.from({ length: Math.round(view.level * 12) }, (_, i) => (
            <ellipse key={i} cx={((i % 3) - 1) * 6} cy={56 - i * 5} rx="22" ry="6" fill="oklch(0.82 0.16 88)" className="stroke-foreground/50" strokeWidth="1.2" />
          ))}
        </g>
        {/* 금고 자물쇠 3개 */}
        {Array.from({ length: SCALE_NEED_HITS }, (_, i) => (
          <g key={i} transform={`translate(${210 + i * 44} 70)`}>
            <rect x="-16" y="-4" width="32" height="26" rx="5" className={i < view.hits ? "fill-primary" : "fill-card stroke-border"} strokeWidth="2" />
            <path d={i < view.hits ? "M-8 -4 V-12 A8 8 0 0 1 8 -12" : "M-8 -4 V-10 A8 8 0 0 1 8 -10 V-4"} fill="none" className="stroke-foreground" strokeWidth="3" />
            <text x="0" y="14" textAnchor="middle" className={i < view.hits ? "fill-primary-foreground text-[12px] font-bold" : "fill-muted-foreground text-[12px]"}>
              {i < view.hits ? "열림" : "잠김"}
            </text>
          </g>
        ))}
        {view.phase === "result" && view.lastResult === "miss" ? (
          <text x="260" y="230" textAnchor="middle" className="fill-destructive text-[40px]">
            🪙🪙🪙
          </text>
        ) : null}
      </svg>
    </Frame>
  );
}

export default function ScaleMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <ScaleMission {...props} />
    </ClientOnly>
  );
}
