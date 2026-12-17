"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import {
  BALLOON_COUNT,
  balloonConfig,
  initBalloon,
  pulseBalloon,
  stepBalloon,
  type BalloonCfg,
  type BalloonState,
} from "@/lib/quest/castle/balloon";
import { Bird } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { LeftRightPad, Pad } from "./pad";
import { useActions } from "./use-actions";
import { buzz, newSeed, useFrameLoop, useLater } from "./use-frame-loop";

const W = 360;
const H = 420;
const GROUND = 360;
const SKY = 60;
const BX = 96;
const PX_PER_SEC = 120;
const altY = (a: number) => GROUND - a * (GROUND - SKY);

/** T3 풍선 하강: 바람을 불어 높이를 지키며 지붕, 새, 굴뚝을 피해 광장에 내려간다. */
function BalloonMission({ difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const makeCfg = (f: number): BalloonCfg => balloonConfig(mulberry32(newSeed()), f, difficulty, reducedMotion);
  const [firstCfg] = useState(() => makeCfg(failures));
  const cfgRef = useRef(firstCfg);
  const [cfg, setCfg] = useState(firstCfg);
  const [first] = useState(initBalloon);
  const sim = useRef<BalloonState>(first);
  const [view, setView] = useState<BalloonState>(first);
  const ended = useRef(false);
  const later = useLater();

  const { held, press, release } = useActions({
    onPress: (a) => {
      if (ended.current || cfgRef.current.holdMode) return;
      if (a === "act" || a === "up") sim.current = pulseBalloon(sim.current, cfgRef.current);
    },
  });

  useFrameLoop((dt) => {
    if (ended.current) return;
    const h = held.current;
    const lift = cfgRef.current.holdMode && (h.has("act") || h.has("up"));
    const dir = h.has("left") && !h.has("right") ? -1 : h.has("right") && !h.has("left") ? 1 : 0;
    const prev = sim.current;
    const s = stepBalloon(prev, { lift, dir }, dt, cfgRef.current);
    sim.current = s;
    setView(s);
    if (s.hits > prev.hits) buzz(70);
    if (s.status === "playing") return;
    ended.current = true;
    later(reducedMotion ? 500 : 1300, () => {
      if (s.status === "won") onSuccess();
      else {
        onFail();
        const next = makeCfg(failures + 1);
        cfgRef.current = next;
        setCfg(next);
        sim.current = initBalloon();
        ended.current = false;
        setView(sim.current);
      }
    });
  });

  const arriving = view.t >= cfg.duration;
  const status =
    view.status === "won"
      ? "광장에 사뿐히 내렸어요!"
      : view.status === "lost"
        ? "풍선이 모두 터졌어요. 다시!"
        : arriving
          ? "광장이에요. 천천히 내려가요"
          : `풍선 ${view.balloons}/${BALLOON_COUNT} · 남은 길 ${Math.max(0, Math.round((1 - view.t / cfg.duration) * 100))}%`;
  const tilt = view.sway * 28;

  return (
    <Frame
      title="풍선 하강"
      status={status}
      keys={cfg.holdMode ? "Space(또는 ↑)를 누르고 있으면 올라가요 · ←/→ 균형" : "Space(또는 ↑)를 연타하면 올라가요 · ←/→ 균형"}
      controls={
        <>
          <LeftRightPad press={press} release={release} />
          <Pad label={cfg.holdMode ? "바람 불기 (누르고 있기)" : "바람 불기 (연타)"} className="flex-[2]" onDown={() => press("act")} onUp={() => release("act")}>
            🎈 {cfg.holdMode ? "누르면 올라가요" : "연타해서 올라가요"}
          </Pad>
        </>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="풍선을 타고 지붕과 새를 피해 내려가는 화면">
        <rect width={W} height={H} className="fill-sky-100 dark:fill-sky-950" />
        <rect y={GROUND} width={W} height={H - GROUND} className="fill-muted" />
        {cfg.obstacles
          .filter((o) => !view.resolved.includes(o.id) || o.t - view.t > -0.6)
          .map((o) => {
            const x = BX + (o.t - view.t) * PX_PER_SEC;
            if (x < -60 || x > W + 60) return null;
            if (o.kind === "bird") {
              return <Bird key={o.id} x={x} y={altY((o.lo + o.hi) / 2)} scale={1.3} />;
            }
            const top = altY(o.hi);
            return (
              <g key={o.id}>
                <rect x={x - 28} y={top} width="56" height={GROUND - top} className={o.kind === "roof" ? "fill-card stroke-foreground" : "fill-muted-foreground/60 stroke-foreground"} strokeWidth="2" />
                {o.kind === "roof" ? <polygon points={`${x - 34},${top} ${x},${top - 22} ${x + 34},${top}`} className="fill-primary/70 stroke-foreground" strokeWidth="2" /> : null}
                {o.kind === "chimney" ? <rect x={x - 32} y={top - 6} width="64" height="8" className="fill-foreground/70" /> : null}
              </g>
            );
          })}
        <g transform={`translate(${BX + (arriving ? 0 : 0)} ${altY(view.a)}) rotate(${tilt})`} opacity={view.invuln > 0 && Math.floor(view.t * 10) % 2 === 0 ? 0.35 : 1}>
          {Array.from({ length: view.balloons }, (_, i) => {
            const dx = (i - (view.balloons - 1) / 2) * 20;
            return (
              <g key={i}>
                <line x1={dx} y1="-34" x2="0" y2="8" className="stroke-foreground/70" strokeWidth="1.5" />
                <ellipse cx={dx} cy="-48" rx="14" ry="17" fill={["oklch(0.7 0.17 25)", "oklch(0.8 0.15 90)", "oklch(0.7 0.14 240)"][i % 3]} className="stroke-foreground/60" strokeWidth="1.5" />
              </g>
            );
          })}
          <circle cx="0" cy="14" r="7" className="fill-card stroke-foreground" strokeWidth="2" />
          <line x1="0" y1="21" x2="0" y2="38" className="stroke-foreground" strokeWidth="3.5" strokeLinecap="round" />
          <g transform="translate(0 38)">
            <line x1="0" y1="0" x2="0" y2="12" className="stroke-foreground" strokeWidth="3" strokeLinecap="round" transform={`rotate(${Math.sin(view.t * 4) * 16 + view.sway * 20})`} />
            <line x1="0" y1="0" x2="0" y2="12" className="stroke-foreground" strokeWidth="3" strokeLinecap="round" transform={`rotate(${-Math.sin(view.t * 4) * 16 + view.sway * 20})`} />
          </g>
          <line x1="0" y1="26" x2="-9" y2="16" className="stroke-foreground" strokeWidth="3" strokeLinecap="round" />
          <line x1="0" y1="26" x2="9" y2="16" className="stroke-foreground" strokeWidth="3" strokeLinecap="round" />
        </g>
        {/* 균형 막대 */}
        <g transform="translate(180 24)">
          <rect x="-90" y="-5" width="180" height="10" rx="5" className="fill-border" />
          <rect x="-90" y="-5" width="24" height="10" rx="5" className="fill-destructive/40" />
          <rect x="66" y="-5" width="24" height="10" rx="5" className="fill-destructive/40" />
          <circle cx={view.sway * 90} cy="0" r="8" className="fill-primary stroke-foreground" strokeWidth="2" />
          <text y="22" textAnchor="middle" className="fill-muted-foreground text-[11px]">
            균형
          </text>
        </g>
        {arriving ? (
          <g transform={`translate(${BX} ${GROUND + 12})`}>
            <rect x="-40" y="-4" width="80" height="8" rx="4" className="fill-primary" />
            <text y="24" textAnchor="middle" className="fill-primary text-[12px] font-bold">
              광장
            </text>
          </g>
        ) : null}
      </svg>
    </Frame>
  );
}

export default function BalloonMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <BalloonMission {...props} />
    </ClientOnly>
  );
}
