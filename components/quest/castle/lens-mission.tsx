"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { initLens, lensConfig, starAt, stepLens, type LensState } from "@/lib/quest/castle/lens";
import { StarShape } from "./art";
import { ClientOnly } from "./client-only";
import { Frame, NIGHT_STAGE } from "./frame";
import { useActions } from "./use-actions";
import { useFinish, useFrameLoop } from "./use-frame-loop";

const W = 360;
const H = 400;
const px = (x: number) => 20 + x * (W - 40);
const py = (y: number) => 20 + y * (H - 40);

/** M06B 먼 렌즈(6F 선택): 방향키로 렌즈를 옮겨 먼 별을 가운데에 두고, 행동을 누르고 있으면 초점이 맞는다. */
function LensMission({ input, difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const cfg = lensConfig(failures, difficulty);
  const [first] = useState(initLens);
  const sim = useRef<LensState>(first);
  const [view, setView] = useState<LensState>(first);
  const finish = useFinish(onSuccess, onFail, reducedMotion);
  const ended = useRef(false);
  const { isDown } = useActions(input);

  useFrameLoop((dt) => {
    if (ended.current) return;
    const dx = (isDown("right") ? 1 : 0) - (isDown("left") ? 1 : 0);
    const dy = (isDown("down") ? 1 : 0) - (isDown("up") ? 1 : 0);
    const s = stepLens(sim.current, { dx, dy, focusing: isDown("act") }, dt, cfg);
    sim.current = s;
    setView(s);
    if (s.status !== "playing") {
      ended.current = true;
      finish(s.status === "won" ? "success" : "fail");
    }
  });

  const star = starAt(view.t, cfg.drift);
  const blur = (1 - view.focus) * 5;
  const status = view.status === "won" ? "먼 별이 또렷해졌어요!" : view.status === "lost" ? "별을 놓쳤어요. 다시!" : `렌즈를 옮기고 행동을 눌러요 · 초점 ${Math.round(view.focus * 100)}%`;
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (ended.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const scale = Math.min(r.width / W, r.height / H);
    const ox = r.left + (r.width - W * scale) / 2;
    const oy = r.top + (r.height - H * scale) / 2;
    const x = Math.min(1, Math.max(0, ((e.clientX - ox) / scale - 20) / (W - 40)));
    const y = Math.min(1, Math.max(0, ((e.clientY - oy) / scale - 20) / (H - 40)));
    sim.current = { ...sim.current, x, y };
  };

  return (
    <Frame status={status} stageClass={NIGHT_STAGE}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full touch-none" role="img" aria-label="망원경 렌즈를 움직여 먼 별에 초점을 맞추는 화면" onPointerDown={move} onPointerMove={(e) => e.buttons && move(e)}>
        <rect width={W} height={H} fill="oklch(0.2 0.04 270)" />
        {Array.from({ length: 30 }, (_, i) => (
          <circle key={i} cx={(i * 83) % W} cy={(i * 47) % H} r={i % 4 === 0 ? 1.5 : 0.8} fill="oklch(0.95 0.02 90)" opacity="0.45" />
        ))}
        <g transform={`translate(${px(star.x)} ${py(star.y)})`} style={{ filter: `blur(${blur}px)` }}>
          <StarShape r={11} fill="oklch(0.92 0.14 90)" />
        </g>
        <g transform={`translate(${px(view.x)} ${py(view.y)})`}>
          <circle r={cfg.radius * (W - 40)} fill="none" stroke="oklch(0.9 0.05 250)" strokeWidth="3" />
          <circle r={cfg.radius * (W - 40) * view.focus} fill="oklch(0.9 0.14 90)" opacity="0.25" />
          <line x1="-8" x2="8" y1="0" y2="0" stroke="oklch(0.9 0.05 250)" strokeWidth="2" />
          <line y1="-8" y2="8" x1="0" x2="0" stroke="oklch(0.9 0.05 250)" strokeWidth="2" />
        </g>
        <rect x="20" y={H - 14} width={W - 40} height="6" rx="3" fill="oklch(0.35 0.03 270)" />
        <rect x="20" y={H - 14} width={(W - 40) * view.focus} height="6" rx="3" fill="oklch(0.9 0.14 90)" />
      </svg>
    </Frame>
  );
}

export default function LensMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <LensMission {...props} />
    </ClientOnly>
  );
}
