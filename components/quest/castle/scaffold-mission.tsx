"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { initPendulum, pendulumConfig, stepPendulum, type PendulumState } from "@/lib/quest/castle/pendulum";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { useActions } from "./use-actions";
import { useFinish, useFrameLoop } from "./use-frame-loop";

const W = 360;
const H = 400;

/** M05B 거꾸로 비계(5F 선택): 거꾸로 매달린 붓을 좌우로 받쳐 균형을 잡는다. 기울기 센서도 같은 값으로 들어온다. */
function ScaffoldMission({ input, difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const cfg = pendulumConfig(failures, difficulty, reducedMotion);
  const [first] = useState(initPendulum);
  const sim = useRef<PendulumState>(first);
  const [view, setView] = useState<PendulumState>(first);
  const finish = useFinish(onSuccess, onFail, reducedMotion);
  const ended = useRef(false);
  const { tilt } = useActions(input);

  useFrameLoop((dt) => {
    if (ended.current) return;
    const s = stepPendulum(sim.current, tilt(), dt, cfg);
    sim.current = s;
    setView(s);
    if (s.status !== "playing") {
      ended.current = true;
      finish(s.status === "won" ? "success" : "fail");
    }
  });

  const deg = view.angle * 40;
  const left = Math.max(0, cfg.duration - view.t);
  const status = view.status === "won" ? "붓이 안 떨어졌어요!" : view.status === "lost" ? "붓이 떨어졌어요. 다시!" : `균형을 잡아요 · ${Math.ceil(left)}초`;

  return (
    <Frame status={status}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="거꾸로 매달린 붓의 균형을 좌우 입력으로 잡는 화면">
        <rect x="30" y="40" width="300" height="14" rx="7" className="fill-muted-foreground/60" />
        <g transform={`translate(180 54) rotate(${deg})`}>
          <line x1="0" y1="0" x2="0" y2="200" className="stroke-foreground" strokeWidth="5" strokeLinecap="round" />
          <path d="M-12 200 Q0 250 12 200Z" className="fill-primary stroke-foreground" strokeWidth="2" />
        </g>
        <g transform="translate(180 340)">
          <rect x="-110" y="-5" width="220" height="10" rx="5" className="fill-border" />
          <rect x="-110" y="-5" width="30" height="10" rx="5" className="fill-destructive/40" />
          <rect x="80" y="-5" width="30" height="10" rx="5" className="fill-destructive/40" />
          <circle cx={view.angle * 110} cy="0" r="9" className="fill-primary stroke-foreground" strokeWidth="2" />
        </g>
        <rect x="30" y="372" width="300" height="6" rx="3" className="fill-border" />
        <rect x="30" y="372" width={300 * Math.min(1, view.t / cfg.duration)} height="6" rx="3" className="fill-primary" />
      </svg>
    </Frame>
  );
}

export default function ScaffoldMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <ScaffoldMission {...props} />
    </ClientOnly>
  );
}
