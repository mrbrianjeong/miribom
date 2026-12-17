"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { timeStretch } from "@/lib/quest/castle/common";
import { ZIP_LANES, initZip, moveLane, setLane, stepZip, zipConfig, type ZipCfg, type ZipState } from "@/lib/quest/castle/zipline";
import { Bird, Heart } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { LeftRightPad } from "./pad";
import { useActions } from "./use-actions";
import { buzz, newSeed, useFrameLoop, useLater } from "./use-frame-loop";

const W = 360;
const H = 420;
const PLAYER_Y = 330;
const FAR_Y = 70;
const laneX = (l: number) => 90 + l * 90;

/** T1 집라인 활강: 줄 위 3개 레인을 옮겨 가며 새와 깃발을 피한다. */
function ZiplineMission({ difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const makeCfg = (f: number): ZipCfg => zipConfig(mulberry32(newSeed()), f, difficulty, reducedMotion);
  const [firstCfg] = useState(() => makeCfg(failures));
  const cfgRef = useRef<ZipCfg>(firstCfg);
  const [cfg, setCfg] = useState<ZipCfg>(firstCfg);
  const [first] = useState(() => initZip(firstCfg));
  const sim = useRef<ZipState>(first);
  const [view, setView] = useState<ZipState>(first);
  const ended = useRef(false);
  const later = useLater();
  const lead = 1.8 * timeStretch(reducedMotion);

  const { press, release } = useActions({
    onPress: (a) => {
      if (ended.current) return;
      if (a === "left") sim.current = moveLane(sim.current, -1);
      if (a === "right") sim.current = moveLane(sim.current, 1);
    },
  });

  useFrameLoop((dt) => {
    if (ended.current) return;
    const prev = sim.current;
    const s = stepZip(prev, dt, cfgRef.current);
    sim.current = s;
    setView(s);
    if (s.hits > prev.hits) buzz(60);
    if (s.status === "playing") return;
    ended.current = true;
    later(reducedMotion ? 400 : 1200, () => {
      if (s.status === "won") onSuccess();
      else {
        onFail();
        const next = makeCfg(failures + 1);
        cfgRef.current = next;
        setCfg(next);
        sim.current = initZip(next);
        ended.current = false;
        setView(sim.current);
      }
    });
  });

  const visible = cfg.obstacles.filter((o) => !view.resolved.includes(o.id) && o.t - view.t < lead && o.t - view.t > -0.3);
  const yOf = (o: { t: number }) => PLAYER_Y - ((o.t - view.t) / lead) * (PLAYER_Y - FAR_Y);
  const progress = Math.min(1, view.t / cfg.duration);
  const status =
    view.status === "won" ? "항구에 도착!" : view.status === "lost" ? "손잡이를 놓쳤어요. 다시!" : `보석 ${view.gems} · 남은 길 ${Math.round((1 - progress) * 100)}%`;

  return (
    <Frame
      title="집라인 활강"
      status={status}
      keys="←/→(A/D)로 레인 옮기기 · 화면의 좌우를 눌러도 됩니다"
      controls={<LeftRightPad press={press} release={release} />}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-full w-full touch-none"
        role="img"
        aria-label="집라인 활강. 새와 깃발을 피해 3개 레인 중 하나로 움직입니다."
        onPointerDown={(e) => {
          if (ended.current) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const rel = (e.clientX - rect.left) / rect.width;
          sim.current = setLane(sim.current, rel * ZIP_LANES - 0.5);
        }}
      >
        <rect width={W} height={H} className="fill-sky-100 dark:fill-sky-950" />
        {[0.2, 0.55, 0.8].map((p, i) => (
          <ellipse
            key={i}
            cx={(p * W + view.t * (reducedMotion ? 0 : 8 + i * 4)) % (W + 80) - 40}
            cy={60 + i * 70}
            rx="38"
            ry="12"
            className="fill-card"
            opacity="0.8"
          />
        ))}
        {Array.from({ length: ZIP_LANES }, (_, l) => (
          <line key={l} x1={W / 2 + (laneX(l) - W / 2) * 0.35} y1={FAR_Y - 20} x2={laneX(l)} y2={H - 30} className="stroke-muted-foreground/70" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />
        ))}
        {visible.map((o) => {
          const y = yOf(o);
          const k = 0.45 + 0.55 * ((y - FAR_Y) / (PLAYER_Y - FAR_Y));
          const x = W / 2 + (laneX(o.lane) - W / 2) * (0.35 + 0.65 * ((y - FAR_Y) / (PLAYER_Y - FAR_Y)));
          if (o.kind === "gem") {
            return <polygon key={o.id} transform={`translate(${x} ${y}) scale(${k})`} points="0,-12 10,0 0,12 -10,0" fill="oklch(0.78 0.14 200)" className="stroke-foreground/60" strokeWidth="1.5" />;
          }
          if (o.kind === "flag") {
            return (
              <g key={o.id} transform={`translate(${x} ${y}) scale(${k})`}>
                <line x1="0" y1="-30" x2="0" y2="14" className="stroke-foreground" strokeWidth="3" />
                <polygon points="0,-30 28,-22 0,-12" className="fill-primary stroke-foreground" strokeWidth="1.5" />
              </g>
            );
          }
          const warning = o.t - view.t <= cfg.warn;
          return (
            <g key={o.id}>
              {warning ? (
                <g transform={`translate(${laneX(o.lane)} ${PLAYER_Y + 40})`}>
                  <polygon points="0,-14 14,10 -14,10" className="fill-destructive/80 stroke-foreground" strokeWidth="1.5" />
                  <text y="7" textAnchor="middle" className="fill-primary-foreground text-[13px] font-bold">
                    !
                  </text>
                </g>
              ) : null}
              <Bird x={x} y={y} scale={k * 1.1} />
            </g>
          );
        })}
        {/* 손잡이를 쥔 아이 */}
        <g transform={`translate(${W / 2 + (laneX(view.x) - W / 2)} ${PLAYER_Y})`} opacity={view.invuln > 0 && Math.floor(view.t * 10) % 2 === 0 ? 0.35 : 1}>
          <line x1="0" y1="-110" x2="0" y2="-34" className="stroke-foreground" strokeWidth="3" />
          <rect x="-14" y="-38" width="28" height="6" rx="3" className="fill-foreground" />
          <circle cx="0" cy="-8" r="9" className="fill-card stroke-foreground" strokeWidth="2" />
          <line x1="0" y1="1" x2="0" y2="26" className="stroke-foreground" strokeWidth="4" strokeLinecap="round" />
          <line x1="0" y1="8" x2="-9" y2="-30" className="stroke-foreground" strokeWidth="3" strokeLinecap="round" />
          <line x1="0" y1="8" x2="9" y2="-30" className="stroke-foreground" strokeWidth="3" strokeLinecap="round" />
          <g transform="translate(0 26)">
            <line x1="0" y1="0" x2="0" y2="17" className="stroke-foreground" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${Math.sin(view.t * 6) * 18 + (view.lane - view.x) * 30})`} />
            <line x1="0" y1="0" x2="0" y2="17" className="stroke-foreground" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${-Math.sin(view.t * 6) * 18 + (view.lane - view.x) * 30})`} />
          </g>
        </g>
        {Array.from({ length: cfg.hearts }, (_, i) => (
          <Heart key={i} x={20 + i * 22} y={20} full={i < view.hearts} />
        ))}
        <rect x="20" y={H - 14} width={W - 40} height="6" rx="3" className="fill-border" />
        <rect x="20" y={H - 14} width={(W - 40) * progress} height="6" rx="3" className="fill-primary" />
      </svg>
    </Frame>
  );
}

export default function ZiplineMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <ZiplineMission {...props} />
    </ClientOnly>
  );
}
