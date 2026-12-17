"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import {
  DESCENTS,
  ROOF_SPOTS,
  hintLevel,
  hintSpot,
  initRoof,
  inspectSpot,
  moveRoofCursor,
  unsearchedHidden,
  type Descent,
  type RoofState,
} from "@/lib/quest/castle/roof";
import { Sheep } from "./art";
import BalloonMission from "./balloon-mission";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { useActions } from "./use-actions";
import { newSeed, useFrameLoop, useLater } from "./use-frame-loop";
import UmbrellaMission from "./umbrella-mission";
import ZiplineMission from "./zipline-mission";

const W = 360;
const H = 420;
const sx = (x: number) => 20 + x * (W - 40);
const sy = (y: number) => 30 + y * (H - 80);

const DESCENT_LABEL: Record<Descent, string> = { zipline: "집라인 손잡이", umbrella: "접힌 우산", balloon: "풍선 다발" };
const DESCENT_ICON: Record<Descent, string> = { zipline: "🪢", umbrella: "☂️", balloon: "🎈" };

export type RoofProps = MissionProps & {
  /** 어떤 이동 수단으로 내려가기로 했는지 알려 준다(진행 저장용, 선택). */
  onDescent?: (descent: Descent) => void;
  /** 이미 정해진 이동 수단으로 바로 내려가려면 넘긴다(다시 가기). */
  initialDescent?: Descent;
};

/** 옥상: 숨은 이동 도구를 찾고(20초 힌트, 40초 전체 반짝임), 찾은 것으로 내려가는 미션을 이어서 한다. */
function RoofMission(props: RoofProps) {
  const { reducedMotion, onDescent, initialDescent } = props;
  const [descent, setDescent] = useState<Descent | null>(initialDescent ?? null);
  const [seed] = useState(newSeed);
  const [first] = useState(() => initRoof(mulberry32(seed)));
  const roof = useRef<RoofState>(first);
  const [view, setView] = useState<RoofState>(first);
  const [cursor, setCursor] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const clock = useRef(0);
  const later = useLater();

  const inspect = (id: string) => {
    const already = roof.current.found !== null;
    const s = inspectSpot(roof.current, id);
    roof.current = s;
    setView(s);
    if (s.found && !already) {
      const tool = s.found;
      later(reducedMotion ? 500 : 1300, () => {
        setDescent(tool);
        onDescent?.(tool);
      });
    }
  };

  useActions({
    onPress: (a) => {
      if (descent) return;
      if (a === "act") inspect(ROOF_SPOTS[cursor].id);
      else setCursor((c) => moveRoofCursor(c, a));
    },
  });

  useFrameLoop((dt) => {
    clock.current += dt;
    if (Math.floor(clock.current) !== Math.floor(elapsed)) setElapsed(clock.current);
  }, descent === null);

  if (descent) {
    const common = { ...props };
    if (descent === "zipline") return <ZiplineMission {...common} />;
    if (descent === "umbrella") return <UmbrellaMission {...common} />;
    return <BalloonMission {...common} />;
  }

  const level = view.found ? 0 : hintLevel(elapsed);
  const pointAt = level >= 1 ? hintSpot(view, cursor) : null;
  const hiddenLeft = unsearchedHidden(view);
  const last = view.lastResult;
  const lastLabel = last ? ROOF_SPOTS.find((p) => p.id === last.spot)?.label : null;
  const status = view.found
    ? `${DESCENT_LABEL[view.found]}을 찾았어요!`
    : level === 2
      ? "솜이: 반짝이는 곳을 살펴봐요!"
      : level === 1
        ? "솜이가 어딘가를 가리켜요"
        : last
          ? `${lastLabel}에는 아무것도 없어요`
          : "내려가는 길을 찾아봐요 (3가지가 숨어 있어요)";

  return (
    <Frame title="성 꼭대기" status={status} keys="방향키로 물건 고르기 · Enter로 살펴보기 · 직접 눌러도 됩니다">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="group" aria-label="옥상. 굴뚝, 깃발, 화분, 양, 환기구, 바람개비를 살펴볼 수 있습니다.">
        <rect width={W} height={H} className="fill-sky-100 dark:fill-sky-950" />
        <path d={`M0 ${H} V120 Q${W / 2} 70 ${W} 120 V${H}Z`} className="fill-muted stroke-border" strokeWidth="3" />
        {DESCENTS.map((d, i) => (
          <text key={d} x={30 + i * 40} y="36" className="text-[20px]" opacity={view.found === d ? 1 : 0.4}>
            {DESCENT_ICON[d]}
          </text>
        ))}
        {ROOF_SPOTS.map((p, i) => {
          const hidden = p.id in view.hidden;
          const inspected = view.inspected.includes(p.id);
          const glimmer = level === 2 && hidden && !inspected && !reducedMotion;
          const glow = level === 2 && hidden && !inspected;
          return (
            <g
              key={p.id}
              transform={`translate(${sx(p.x)} ${sy(p.y)})`}
              role="button"
              tabIndex={-1}
              aria-label={`${p.label} 살펴보기${glow ? ", 반짝이는 곳" : ""}`}
              onPointerDown={() => {
                setCursor(i);
                inspect(p.id);
              }}
              className="cursor-pointer"
            >
              <circle r="30" fill="transparent" />
              {i === cursor ? <circle r="30" fill="none" className="stroke-primary" strokeWidth="2.5" strokeDasharray="5 4" /> : null}
              {glow ? <circle r="26" fill="oklch(0.92 0.14 90)" opacity="0.55" className={glimmer ? "animate-pulse" : ""} /> : null}
              <SpotArt id={p.id} />
              <text y="42" textAnchor="middle" className="fill-foreground text-[12px] font-semibold">
                {p.label}
              </text>
              {inspected ? (
                <text y="-24" textAnchor="middle" className="fill-muted-foreground text-[14px]">
                  {view.hidden[p.id] ? DESCENT_ICON[view.hidden[p.id]] : "·"}
                </text>
              ) : null}
            </g>
          );
        })}
        {pointAt ? (
          <g transform={`translate(${sx(ROOF_SPOTS.find((p) => p.id === pointAt)!.x) - 44} ${sy(ROOF_SPOTS.find((p) => p.id === pointAt)!.y) - 8})`}>
            <Sheep scale={0.9} />
            <path d="M18 -2 H34 m-6 -6 l6 6 l-6 6" fill="none" className="stroke-primary" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : null}
        <text x={W / 2} y={H - 10} textAnchor="middle" className="fill-muted-foreground text-[12px]">
          찾지 못한 도구 {hiddenLeft.length}곳
        </text>
      </svg>
    </Frame>
  );
}

function SpotArt({ id }: { id: string }) {
  switch (id) {
    case "chimney":
      return (
        <g>
          <rect x="-12" y="-24" width="24" height="40" className="fill-card stroke-foreground" strokeWidth="2" />
          <rect x="-15" y="-28" width="30" height="7" className="fill-muted-foreground stroke-foreground" strokeWidth="2" />
        </g>
      );
    case "flag":
      return (
        <g>
          <line x1="-6" y1="-30" x2="-6" y2="20" className="stroke-foreground" strokeWidth="3" />
          <polygon points="-6,-30 22,-22 -6,-12" className="fill-primary stroke-foreground" strokeWidth="1.5" />
        </g>
      );
    case "planter":
      return (
        <g>
          <path d="M-16 -2 H16 L11 18 H-11Z" fill="oklch(0.65 0.12 50)" className="stroke-foreground" strokeWidth="2" />
          <circle cx="-6" cy="-12" r="8" fill="oklch(0.7 0.15 145)" />
          <circle cx="6" cy="-14" r="9" fill="oklch(0.7 0.15 145)" />
        </g>
      );
    case "sheep":
      return <Sheep scale={1.2} />;
    case "vent":
      return (
        <g>
          <path d="M-18 14 V-4 A18 18 0 0 1 18 -4 V14Z" className="fill-muted-foreground/50 stroke-foreground" strokeWidth="2" />
          <line x1="-12" y1="2" x2="12" y2="2" className="stroke-foreground" strokeWidth="2" />
          <line x1="-12" y1="9" x2="12" y2="9" className="stroke-foreground" strokeWidth="2" />
        </g>
      );
    default:
      return (
        <g>
          <line x1="0" y1="-6" x2="0" y2="22" className="stroke-foreground" strokeWidth="3" />
          <polygon points="-16,-8 0,-14 16,-8 0,-2" className="fill-card stroke-foreground" strokeWidth="2" />
        </g>
      );
  }
}

export default function RoofMissionRoot(props: RoofProps) {
  return (
    <ClientOnly>
      <RoofMission {...props} />
    </ClientOnly>
  );
}
