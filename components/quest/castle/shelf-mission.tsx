"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { ELEMENT_KO } from "@/lib/quest/castle/books";
import { initSeq, pickSeq, sequenceConfig, stepSeq, type SeqState } from "@/lib/quest/castle/sequence";
import { ELEMENT_COLOR, ElementShape, Heart } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { useActions } from "./use-actions";
import { newSeed, useFinish, useFrameLoop } from "./use-frame-loop";

const W = 360;
const H = 400;
const shelfX = (i: number) => 36 + i * 72;

/** M02B 비밀 서가(2F 선택): 불이 켜지는 책장 순서를 기억해서 그대로 누른다. */
function ShelfMission({ input, difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const cfg = sequenceConfig(failures, difficulty, reducedMotion);
  const [first] = useState(() => initSeq(mulberry32(newSeed()), cfg));
  const sim = useRef<SeqState>(first);
  const [view, setView] = useState<SeqState>(first);
  const [cursor, setCursor] = useState(2);
  const finish = useFinish(onSuccess, onFail, reducedMotion);
  const ended = useRef(false);

  const pick = (i: number) => {
    if (ended.current || sim.current.phase !== "input") return;
    const s = pickSeq(sim.current, i, cfg);
    sim.current = s;
    setView(s);
    if (s.phase === "won" || s.phase === "lost") {
      ended.current = true;
      finish(s.phase === "won" ? "success" : "fail");
    }
  };

  useActions(input, {
    onPress: (a) => {
      if (a === "left") setCursor((c) => Math.max(0, c - 1));
      if (a === "right") setCursor((c) => Math.min(4, c + 1));
      if (a === "act") pick(cursor);
    },
  });

  useFrameLoop((dt) => {
    if (sim.current.phase !== "show") return;
    sim.current = stepSeq(sim.current, dt, cfg);
    setView(sim.current);
  });

  const status =
    view.phase === "show"
      ? "불이 켜지는 순서를 기억해요"
      : view.phase === "input"
        ? `같은 순서로 눌러요 (${view.got}/${view.seq.length})`
        : view.phase === "won"
          ? "비밀 서가가 열렸어요!"
          : "서가가 닫혔어요. 다시!";

  return (
    <Frame status={status}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="오행 책장 5개. 불이 켜진 순서를 기억해 같은 순서로 누릅니다.">
        {view.seq.map((_, i) => (
          <circle key={i} cx={W / 2 + (i - (view.seq.length - 1) / 2) * 28} cy="40" r="9" className={i < view.got ? "fill-primary" : "fill-muted stroke-border"} strokeWidth="2" />
        ))}
        {ELEMENT_KO.map((name, i) => {
          const lit = view.lit === i;
          return (
            <g key={name} role="button" tabIndex={-1} aria-label={`${name} 책장`} onPointerDown={() => (setCursor(i), pick(i))} className="cursor-pointer">
              <rect
                x={shelfX(i) - 31}
                y="140"
                width="62"
                height="150"
                rx="10"
                className={lit ? "stroke-primary" : i === cursor && view.phase === "input" ? "fill-card stroke-primary" : "fill-card stroke-border"}
                style={lit ? { fill: ELEMENT_COLOR[i] } : undefined}
                strokeWidth={lit ? 5 : 3}
              />
              <g transform={`translate(${shelfX(i)} 200)`} style={{ color: lit ? "oklch(0.25 0.02 50)" : ELEMENT_COLOR[i] }}>
                <ElementShape element={i} size={lit ? 17 : 13} />
              </g>
              <text x={shelfX(i)} y="262" textAnchor="middle" className="fill-foreground text-[18px] font-bold">
                {name}
              </text>
              {lit ? <text x={shelfX(i)} y="130" textAnchor="middle" className="fill-primary text-[16px] font-bold">▼</text> : null}
            </g>
          );
        })}
        {Array.from({ length: cfg.lives }, (_, i) => (
          <Heart key={i} x={W / 2 + (i - (cfg.lives - 1) / 2) * 30} y={350} full={i >= view.mistakes} size={1.4} />
        ))}
      </svg>
    </Frame>
  );
}

export default function ShelfMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <ShelfMission {...props} />
    </ClientOnly>
  );
}
