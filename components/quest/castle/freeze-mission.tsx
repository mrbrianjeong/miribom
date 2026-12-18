"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { freezeConfig, initFreeze, stepFreeze, type FreezeState } from "@/lib/quest/castle/freeze";
import { Sheep, Walker } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { useActions } from "./use-actions";
import { newSeed, useFinish, useFrameLoop } from "./use-frame-loop";

const W = 360;
const H = 400;
/** 들키면 걸어온 길의 절반으로 돌아가고, 이만큼 들키면 이번 도전은 실패다. */
const MAX_CAUGHT = 3;

export type FreezeVariant = "dance" | "throne";

/** M04 얼음 춤(4F 별빛 연회장), M04B 빈 옥좌: 누르는 동안 걷고, 불이 켜지면 멈춘다. */
export function FreezeMission({ input, difficulty, failures, reducedMotion, onSuccess, onFail, variant = "dance" }: MissionProps & { variant?: FreezeVariant }) {
  const throne = variant === "throne";
  const base = freezeConfig(failures, difficulty, reducedMotion);
  // 옥좌는 길고 불이 더 자주 켜진다.
  const cfg = throne ? { ...base, speed: 0.085, goMin: 0.9, goMax: 2.0, freezeMin: 1.1, freezeMax: 1.9 } : base;
  const [seed] = useState(newSeed);
  const rng = useRef(mulberry32(seed));
  const [first] = useState(() => initFreeze(mulberry32(seed + 1), cfg));
  const sim = useRef<FreezeState>(first);
  const [view, setView] = useState<FreezeState>(first);
  const [walking, setWalking] = useState(false);
  const ended = useRef(false);
  const finish = useFinish(onSuccess, onFail, reducedMotion);
  const { isDown } = useActions(input);

  useFrameLoop((dt) => {
    if (ended.current) return;
    const holding = isDown("act") || isDown("right");
    const s = stepFreeze(sim.current, holding, dt, rng.current, cfg);
    sim.current = s;
    setView(s);
    setWalking(holding && s.phase !== "freeze" && s.status === "playing");
    if (s.status === "won") {
      ended.current = true;
      finish("success", 900);
    } else if (s.caught >= MAX_CAUGHT) {
      ended.current = true;
      finish("fail", 900);
    }
  });

  const px = 64 + view.pos * 250;
  const warn = view.phase === "warn";
  const freeze = view.phase === "freeze";
  const blink = warn && !reducedMotion ? Math.floor(view.left * 8) % 2 === 0 : warn;
  const goal = throne ? "옥좌" : "메이";
  const status =
    view.status === "won" ? `${goal}에 도착!` : view.caught >= MAX_CAUGHT ? "너무 많이 들켰어요. 다시!" : freeze ? "멈춰요!" : warn ? "곧 불이 켜져요" : `걸어요 · 들킨 횟수 ${view.caught}/${MAX_CAUGHT}`;

  return (
    <Frame status={status} stageClass={freeze ? "bg-primary/10" : undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label={`바닥을 걸어 ${goal}에 가는 화면. 샹들리에가 켜지면 멈춥니다.`}>
        <g transform="translate(180 20)">
          <line x1="0" y1="-20" x2="0" y2="20" className="stroke-foreground" strokeWidth="2" />
          <path d="M-50 40 Q0 10 50 40 L40 52 L-40 52Z" className="fill-card stroke-foreground" strokeWidth="2" />
          {[-34, -12, 12, 34].map((x) => (
            <g key={x}>
              <rect x={x - 3} y="26" width="6" height="14" className="fill-card stroke-foreground" strokeWidth="1.2" />
              <ellipse cx={x} cy="20" rx={freeze ? 9 : 5} ry={freeze ? 14 : 8} fill="oklch(0.9 0.17 90)" opacity={freeze ? 1 : blink ? 0.9 : 0.25} />
            </g>
          ))}
          {freeze ? (
            <>
              <circle r="70" cy="40" fill="oklch(0.95 0.12 90)" opacity="0.35" />
              <text x="0" y="120" textAnchor="middle" className="fill-primary text-[34px] font-bold">
                멈춰!
              </text>
            </>
          ) : null}
          {warn ? (
            <text x="0" y="110" textAnchor="middle" className="fill-muted-foreground text-[22px] font-semibold">
              {blink ? "곧…" : ""}
            </text>
          ) : null}
        </g>
        <rect x="10" y="280" width="340" height="14" rx="7" className="fill-border" />
        <rect x="10" y="280" width={Math.max(14, 340 * view.pos)} height="14" rx="7" className="fill-primary/60" />
        <Walker x={px} y={260} phase={view.pos * 120} amp={walking ? 1 : 0} armsUp={freeze} />
        <g transform="translate(330 252)">
          {throne ? (
            <>
              <rect x="-14" y="-34" width="28" height="48" rx="4" className="fill-primary/40 stroke-foreground" strokeWidth="2" />
              <rect x="-18" y="6" width="36" height="14" rx="3" className="fill-primary/60 stroke-foreground" strokeWidth="2" />
            </>
          ) : (
            <>
              <circle cx="0" cy="-30" r="11" className="fill-primary/30 stroke-foreground" strokeWidth="2" />
              <path d="M-12 28 L0 -18 L12 28Z" className="fill-primary/50 stroke-foreground" strokeWidth="2" />
            </>
          )}
          <text x="0" y="48" textAnchor="middle" className="fill-foreground text-[12px] font-semibold">
            {goal}
          </text>
        </g>
        <Sheep x={px - 34} y={278} scale={0.7} />
        <text x="180" y="340" textAnchor="middle" className="fill-muted-foreground text-[13px]">
          불이 켜지면 발을 멈춰요 · 들키면 절반만 돌아가요
        </text>
      </svg>
    </Frame>
  );
}

export default function FreezeMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <FreezeMission {...props} />
    </ClientOnly>
  );
}
