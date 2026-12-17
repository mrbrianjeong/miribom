"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { clamp } from "@/lib/quest/castle/common";
import { initRhythm, pressRhythm, rhythmConfig, stepRhythm, type RhythmState } from "@/lib/quest/castle/rhythm";
import { Heart } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { Pad } from "./pad";
import { useActions } from "./use-actions";
import { buzz, useFrameLoop, useLater } from "./use-frame-loop";

const W = 360;
const H = 400;

/** M05 리듬 붓질(5F 색채 공방): 박자 고리가 가운데에 닿는 순간 붓질한다. */
function RhythmMission({ difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const cfg = rhythmConfig(failures, difficulty);
  const [first] = useState(() => initRhythm(cfg));
  const sim = useRef<RhythmState>(first);
  const [view, setView] = useState<RhythmState>(first);
  const ended = useRef(false);
  const later = useLater();

  const settle = (s: RhythmState) => {
    if (s.status === "playing" || ended.current) return;
    ended.current = true;
    later(reducedMotion ? 400 : 1100, () => {
      if (s.status === "won") onSuccess();
      else {
        onFail();
        sim.current = initRhythm(rhythmConfig(failures + 1, difficulty));
        ended.current = false;
        setView(sim.current);
      }
    });
  };

  const { press, release } = useActions({
    onPress: (a) => {
      if (a === "left" || a === "right") return;
      if (ended.current) return;
      const s = pressRhythm(sim.current, cfg);
      if (s.judged?.kind === "miss" && s.judged !== sim.current.judged) buzz(40);
      sim.current = s;
      setView(s);
      settle(s);
    },
  });

  useFrameLoop((dt) => {
    if (ended.current) return;
    const s = stepRhythm(sim.current, dt, cfg);
    sim.current = s;
    setView(s);
    settle(s);
  });

  const lead = clamp((view.nextBeat - view.t) / view.period, 0, 1.2);
  const ring = 26 + 120 * lead;
  const fresh = view.judged && view.t - view.judged.at < 0.35 ? view.judged.kind : null;
  const status =
    view.status === "won"
      ? "벽화 완성!"
      : view.status === "lost"
        ? "물감이 번졌어요. 다시!"
        : fresh === "hit"
          ? "좋아요!"
          : fresh === "miss"
            ? "아쉬워요"
            : `연속 ${view.streak}/${cfg.need}`;
  const tiles = Array.from({ length: cfg.need }, (_, i) => i);

  return (
    <Frame
      title="리듬 붓질"
      status={status}
      keys="고리가 가운데 원에 닿을 때 Space/Enter 또는 클릭"
      controls={
        <Pad label="붓질" className="h-16 text-lg" onDown={() => press("act")} onUp={() => release("act")}>
          🖌️ 붓질!
        </Pad>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="박자 고리가 가운데 원에 닿을 때 붓질하는 화면">
        <rect x="30" y="24" width="300" height="120" rx="10" className="fill-card stroke-border" strokeWidth="3" />
        {tiles.map((i) => (
          <rect
            key={i}
            x={40 + i * 35.5}
            y="34"
            width="30"
            height="100"
            rx="6"
            className={i < view.streak ? "fill-primary/70" : "fill-muted"}
            style={i < view.streak ? undefined : undefined}
          />
        ))}
        <g transform="translate(180 250)">
          <circle r="132" fill="none" className="stroke-border" strokeWidth="1.5" strokeDasharray="3 6" />
          <circle r="26" className={fresh === "hit" ? "fill-primary/40 stroke-primary" : "fill-card stroke-foreground"} strokeWidth="3" />
          <circle r={ring} fill="none" className={lead < cfg.window / view.period + 0.02 ? "stroke-primary" : "stroke-foreground/60"} strokeWidth="5" />
          <text y="7" textAnchor="middle" className="fill-foreground text-[20px]">
            🖌️
          </text>
        </g>
        {Array.from({ length: cfg.lives }, (_, i) => (
          <Heart key={i} x={150 + i * 30} y={392} full={i >= view.misses} size={1.4} />
        ))}
      </svg>
    </Frame>
  );
}

export default function RhythmMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <RhythmMission {...props} />
    </ClientOnly>
  );
}
