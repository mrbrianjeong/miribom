"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { isEasy } from "@/lib/quest/castle/common";
import { initUmbrella, stepUmbrella, umbrellaConfig, type UmbrellaCfg, type UmbrellaState } from "@/lib/quest/castle/umbrella";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { LeftRightPad, Pad } from "./pad";
import { useActions } from "./use-actions";
import { newSeed, useFrameLoop, useLater } from "./use-frame-loop";

const W = 360;
const H = 420;
const TOP = 30;
const GROUND = 380;
const px = (x: number) => 10 + x * (W - 20);
const py = (y: number) => TOP + y * (GROUND - TOP);

/** T2 우산 낙하: 누르는 동안 우산이 펼쳐진다. 상승 기류는 펼쳐서 타고 난기류는 접어서 지나가 표식에 내린다. */
function UmbrellaMission({ difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const easy = isEasy(difficulty);
  const makeCfg = (f: number): UmbrellaCfg => umbrellaConfig(mulberry32(newSeed()), f, difficulty);
  const [firstCfg] = useState(() => makeCfg(failures));
  const cfgRef = useRef(firstCfg);
  const [cfg, setCfg] = useState(firstCfg);
  const [first] = useState(initUmbrella);
  const sim = useRef<UmbrellaState>(first);
  const [view, setView] = useState<UmbrellaState>(first);
  const toggled = useRef(false);
  const ended = useRef(false);
  const later = useLater();

  const { held, press, release } = useActions({
    onPress: (a) => {
      if ((a === "act" || a === "up") && easy) toggled.current = !toggled.current;
    },
  });

  useFrameLoop((dt) => {
    if (ended.current) return;
    const h = held.current;
    const open = easy ? toggled.current : h.has("act") || h.has("up");
    const dir = h.has("left") && !h.has("right") ? -1 : h.has("right") && !h.has("left") ? 1 : 0;
    const s = stepUmbrella(sim.current, { open, dir }, dt, cfgRef.current);
    sim.current = s;
    setView(s);
    if (s.status === "playing") return;
    ended.current = true;
    later(reducedMotion ? 500 : 1400, () => {
      if (s.status === "won") onSuccess();
      else {
        onFail();
        const next = makeCfg(failures + 1);
        cfgRef.current = next;
        setCfg(next);
        sim.current = initUmbrella();
        toggled.current = false;
        ended.current = false;
        setView(sim.current);
      }
    });
  });

  const status =
    view.status === "won"
      ? "사뿐히 착지!"
      : view.status === "lost"
        ? view.reason === "tooFast"
          ? "너무 빨랐어요. 다시!"
          : "표식에서 벗어났어요. 다시!"
        : view.open
          ? "우산 펼침 ☂"
          : "우산 접음";

  return (
    <Frame
      title="우산 낙하"
      status={status}
      keys={easy ? "Space(또는 ↑)로 펼치기/접기 · ←/→ 방향" : "Space(또는 ↑)를 누르는 동안 펼침 · ←/→ 방향"}
      controls={
        <>
          <LeftRightPad press={press} release={release} />
          <Pad label={easy ? "우산 펼치기/접기" : "우산 펼치기 (누르고 있기)"} className="flex-[2]" onDown={() => press("act")} onUp={() => release("act")}>
            ☂ {easy ? "펼치기/접기" : "누르는 동안 펼침"}
          </Pad>
        </>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="우산을 타고 내려가 착지 표식에 내리는 화면">
        <rect width={W} height={H} className="fill-sky-100 dark:fill-sky-950" />
        {cfg.zones.map((z, i) => {
          const x0 = z.kind === "turbulence" ? 0 : px(z.x - z.w / 2);
          const w = z.kind === "turbulence" ? W : (px(z.x + z.w / 2) - x0);
          return (
            <g key={i}>
              <rect x={x0} y={py(z.y0)} width={w} height={py(z.y1) - py(z.y0)} rx="10" fill={z.kind === "updraft" ? "oklch(0.8 0.14 150)" : "oklch(0.72 0.01 250)"} opacity="0.35" />
              {z.kind === "updraft"
                ? [0.25, 0.5, 0.75].map((f) => (
                    <path key={f} d={`M${x0 + w * f} ${py(z.y1) - 8} v-${py(z.y1) - py(z.y0) - 16} m-6 10 l6 -10 l6 10`} fill="none" stroke="oklch(0.5 0.14 150)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  ))
                : [0.2, 0.5, 0.8].map((f) => (
                    <path key={f} d={`M${W * f - 22} ${(py(z.y0) + py(z.y1)) / 2} q11 -12 22 0 t22 0`} fill="none" stroke="oklch(0.45 0.01 250)" strokeWidth="3" strokeLinecap="round" />
                  ))}
              <text x={x0 + 6} y={py(z.y0) + 14} className="fill-foreground/70 text-[11px] font-semibold">
                {z.kind === "updraft" ? "상승 기류: 펼치기" : "난기류: 접기"}
              </text>
            </g>
          );
        })}
        {/* 지면과 착지 표식 */}
        <rect x="0" y={GROUND} width={W} height={H - GROUND} className="fill-muted" />
        <rect x={px(cfg.targetX - cfg.halfW)} y={GROUND - 4} width={px(cfg.targetX + cfg.halfW) - px(cfg.targetX - cfg.halfW)} height="10" rx="5" className="fill-primary" />
        <text x={px(cfg.targetX)} y={GROUND + 24} textAnchor="middle" className="fill-primary text-[12px] font-bold">
          착지
        </text>
        {/* 우산을 든 아이 */}
        <g transform={`translate(${px(view.x)} ${py(view.y)})`}>
          {view.open ? (
            <>
              <path d="M-30 -22 Q0 -54 30 -22 Q15 -28 0 -22 Q-15 -28 -30 -22Z" className="fill-primary stroke-foreground" strokeWidth="2" />
              <line x1="0" y1="-24" x2="0" y2="2" className="stroke-foreground" strokeWidth="2" />
            </>
          ) : (
            <path d="M-3 -42 L0 -50 L3 -42 L3 0 L-3 0Z" className="fill-primary stroke-foreground" strokeWidth="1.5" />
          )}
          <circle cx="0" cy="8" r="7" className="fill-card stroke-foreground" strokeWidth="2" />
          <line x1="0" y1="15" x2="0" y2="32" className="stroke-foreground" strokeWidth="3.5" strokeLinecap="round" />
          <g transform="translate(0 32)">
            <line x1="0" y1="0" x2="0" y2="13" className="stroke-foreground" strokeWidth="3" strokeLinecap="round" transform={`rotate(${Math.sin(view.t * (view.open ? 3 : 9)) * (view.open ? 14 : 24)})`} />
            <line x1="0" y1="0" x2="0" y2="13" className="stroke-foreground" strokeWidth="3" strokeLinecap="round" transform={`rotate(${-Math.sin(view.t * (view.open ? 3 : 9)) * (view.open ? 14 : 24)})`} />
          </g>
        </g>
      </svg>
    </Frame>
  );
}

export default function UmbrellaMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <UmbrellaMission {...props} />
    </ClientOnly>
  );
}
