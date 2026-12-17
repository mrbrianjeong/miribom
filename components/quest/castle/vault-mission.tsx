"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { VAULT_TUMBLERS, initVault, pressVault, stepVault, vaultConfig, type VaultState } from "@/lib/quest/castle/vault";
import { Heart } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { useActions } from "./use-actions";
import { buzz, newSeed, useFinish, useFrameLoop } from "./use-frame-loop";

const W = 360;
const H = 400;
const R = 120;
const at = (p: number, r: number) => [Math.sin(p * Math.PI * 2) * r, -Math.cos(p * Math.PI * 2) * r] as const;

function arc(center: number, width: number, r: number) {
  const [x0, y0] = at(center - width / 2, r);
  const [x1, y1] = at(center + width / 2, r);
  return `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`;
}

/** M03B 금고 열기(3F 선택): 도는 바늘이 표시된 호 안에 있을 때 눌러 다이얼 3칸을 맞춘다. */
function VaultMission({ input, difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const cfg = vaultConfig(failures, difficulty, reducedMotion);
  const rng = useRef(mulberry32(newSeed()));
  const [first] = useState(() => initVault(mulberry32(newSeed())));
  const sim = useRef<VaultState>(first);
  const [view, setView] = useState<VaultState>(first);
  const finish = useFinish(onSuccess, onFail, reducedMotion);
  const ended = useRef(false);

  const press = () => {
    if (ended.current) return;
    const prev = sim.current;
    const s = pressVault(prev, rng.current, cfg);
    sim.current = s;
    setView(s);
    if (s.misses > prev.misses) buzz(50);
    if (s.status !== "playing") {
      ended.current = true;
      finish(s.status === "won" ? "success" : "fail");
    }
  };

  useActions(input, { onPress: (a) => (a === "left" || a === "right" ? undefined : press()) });
  useFrameLoop((dt) => {
    if (ended.current) return;
    sim.current = stepVault(sim.current, dt, cfg);
    setView(sim.current);
  });

  const [nx, ny] = at(view.needle, R - 14);
  const status = view.status === "won" ? "금고가 열렸어요!" : view.status === "lost" ? "다이얼이 잠겼어요. 다시!" : `다이얼 ${view.opened}/${VAULT_TUMBLERS} · 호 안에서 눌러요`;

  return (
    <Frame status={status}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="돌아가는 바늘이 표시된 호 안에 있을 때 누르는 금고 다이얼" onPointerDown={press}>
        {Array.from({ length: VAULT_TUMBLERS }, (_, i) => (
          <circle key={i} cx={W / 2 + (i - 1) * 40} cy="36" r="11" className={i < view.opened ? "fill-primary" : "fill-muted stroke-border"} strokeWidth="2" />
        ))}
        <g transform="translate(180 210)">
          <circle r={R + 18} className="fill-card stroke-border" strokeWidth="4" />
          <circle r={R} fill="none" className="stroke-muted" strokeWidth="14" />
          {Array.from({ length: 24 }, (_, i) => {
            const [x0, y0] = at(i / 24, R + 6);
            const [x1, y1] = at(i / 24, R + 14);
            return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} className="stroke-muted-foreground" strokeWidth="2" />;
          })}
          {view.status === "playing" ? <path d={arc(view.target, cfg.width, R)} fill="none" className="stroke-primary" strokeWidth="14" strokeLinecap="round" /> : null}
          <line x1="0" y1="0" x2={nx} y2={ny} className="stroke-foreground" strokeWidth="5" strokeLinecap="round" />
          <circle r="10" className="fill-foreground" />
        </g>
        {Array.from({ length: cfg.lives }, (_, i) => (
          <Heart key={i} x={W / 2 + (i - (cfg.lives - 1) / 2) * 28} y={385} full={i >= view.misses} size={1.2} />
        ))}
      </svg>
    </Frame>
  );
}

export default function VaultMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <VaultMission {...props} />
    </ClientOnly>
  );
}
