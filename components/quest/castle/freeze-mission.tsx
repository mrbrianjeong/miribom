"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { freezeConfig, initFreeze, stepFreeze, type FreezeState } from "@/lib/quest/castle/freeze";
import { Sheep, Walker } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { Pad } from "./pad";
import { useActions } from "./use-actions";
import { newSeed, useFrameLoop, useLater } from "./use-frame-loop";

const W = 360;
const H = 400;

/** M04 얼음 춤(4F 별빛 연회장): 누르는 동안 걷고, 샹들리에가 환하게 켜지면 멈춘다. */
function FreezeMission({ difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const cfg = freezeConfig(failures, difficulty, reducedMotion);
  const [seed] = useState(newSeed);
  const rng = useRef(mulberry32(seed));
  const [first] = useState(() => initFreeze(mulberry32(seed + 1), cfg));
  const sim = useRef<FreezeState>(first);
  const [view, setView] = useState<FreezeState>(first);
  const [walking, setWalking] = useState(false);
  const ended = useRef(false);
  const later = useLater();
  const { held, press, release } = useActions();

  useFrameLoop((dt) => {
    if (ended.current) return;
    const prev = sim.current;
    const holding = held.current.has("act") || held.current.has("right");
    const s = stepFreeze(prev, holding, dt, rng.current, cfg);
    sim.current = s;
    setView(s);
    setWalking(holding && s.phase !== "freeze" && s.status === "playing");
    if (s.caught > prev.caught) onFail();
    if (s.status === "won") {
      ended.current = true;
      later(reducedMotion ? 300 : 900, onSuccess);
    }
  });

  const px = 64 + view.pos * 250;
  const warn = view.phase === "warn";
  const freeze = view.phase === "freeze";
  const blink = warn && !reducedMotion ? Math.floor(view.left * 8) % 2 === 0 : warn;
  const status = view.status === "won" ? "메이에게 도착!" : freeze ? "멈춰요!" : warn ? "곧 불이 켜져요" : "걸어요";

  return (
    <Frame
      title="얼음 춤"
      status={status}
      keys="Space/Enter(또는 →)를 누르고 있는 동안 걷고, 불이 켜지면 놓으세요"
      controls={
        <Pad label="걷기 (누르고 있는 동안)" className="h-16 text-lg" onDown={() => press("act")} onUp={() => release("act")}>
          👣 누르는 동안 걷기
        </Pad>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="연회장 바닥을 걸어 메이에게 가는 화면. 샹들리에가 켜지면 멈춥니다.">
        <rect width={W} height={H} className={freeze ? "fill-primary/15" : "fill-muted/30"} />
        {/* 샹들리에 */}
        <g transform="translate(180 20)">
          <line x1="0" y1="-20" x2="0" y2="20" className="stroke-foreground" strokeWidth="2" />
          <path d="M-50 40 Q0 10 50 40 L40 52 L-40 52Z" className="fill-card stroke-foreground" strokeWidth="2" />
          {[-34, -12, 12, 34].map((x) => (
            <g key={x}>
              <rect x={x - 3} y="26" width="6" height="14" className="fill-card stroke-foreground" strokeWidth="1.2" />
              <ellipse
                cx={x}
                cy="20"
                rx={freeze ? 9 : 5}
                ry={freeze ? 14 : 8}
                fill="oklch(0.9 0.17 90)"
                opacity={freeze ? 1 : blink ? 0.9 : 0.25}
              />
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
        {/* 걷는 이와 메이 */}
        <Walker x={px} y={260} phase={view.pos * 120} amp={walking ? 1 : 0} armsUp={freeze} />
        <g transform="translate(330 252)">
          <circle cx="0" cy="-30" r="11" className="fill-primary/30 stroke-foreground" strokeWidth="2" />
          <path d="M-12 28 L0 -18 L12 28Z" className="fill-primary/50 stroke-foreground" strokeWidth="2" />
          <text x="0" y="48" textAnchor="middle" className="fill-foreground text-[12px] font-semibold">
            메이
          </text>
        </g>
        <Sheep x={px - 34} y={278} scale={0.7} />
        <text x="180" y="340" textAnchor="middle" className="fill-muted-foreground text-[13px]">
          불이 켜지면 발을 멈춰요 · 들켜도 절반만 돌아가요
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
