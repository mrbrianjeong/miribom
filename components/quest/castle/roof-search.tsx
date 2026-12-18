"use client";

import { useRef, useState } from "react";
import type { ActionSource, MissionDifficulty } from "@/lib/quest/types";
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
import { ClientOnly } from "./client-only";
import { Frame, SKY_STAGE } from "./frame";
import { useActions } from "./use-actions";
import { newSeed, useFrameLoop, useLater } from "./use-frame-loop";

const W = 360;
const H = 420;
const sx = (x: number) => 20 + x * (W - 40);
const sy = (y: number) => 30 + y * (H - 80);

export const DESCENT_LABEL: Record<Descent, string> = { zipline: "집라인 손잡이", umbrella: "접힌 우산", balloon: "풍선 다발" };
export const DESCENT_ICON: Record<Descent, string> = { zipline: "🪢", umbrella: "☂️", balloon: "🎈" };
/** 찾은 이동 수단 → 그 수단의 미션 id. */
export const DESCENT_MISSION: Record<Descent, string> = { zipline: "t1-zipline", umbrella: "t2-umbrella", balloon: "t3-balloon" };

export type RoofSearchProps = {
  input: ActionSource;
  difficulty: MissionDifficulty;
  reducedMotion: boolean;
  /** 처음 오는 판이면 숨은 곳이 처음부터 은은히 반짝인다(기본 true). */
  faint?: boolean;
  /** 이동 도구를 찾았을 때(찾은 뒤 잠깐 보여 주고) 한 번 알린다. */
  onFound: (descent: Descent) => void;
};

/**
 * 옥상 탐색 장면. 미션이 아니라 이동 수단을 정하는 장면이라 카드는 주지 않는다.
 * 12초가 지나면 솜이가 가까운 곳을 가리키고, 30초가 지나면 숨은 곳이 모두 크게 반짝인다.
 * 찾은 뒤에는 셸이 `DESCENT_MISSION[descent]` 미션(t1, t2, t3)을 이어 연다.
 */
function RoofSearch({ input, difficulty, reducedMotion, faint = true, onFound }: RoofSearchProps) {
  const [first] = useState(() => initRoof(mulberry32(newSeed())));
  const roof = useRef<RoofState>(first);
  const [view, setView] = useState<RoofState>(first);
  const [cursor, setCursor] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const clock = useRef(0);
  const later = useLater();
  // 쉬운 모드는 힌트가 반으로 빨라진다.
  const speed = difficulty === "easy" ? 2 : 1;

  const inspect = (id: string) => {
    const already = roof.current.found !== null;
    const s = inspectSpot(roof.current, id);
    roof.current = s;
    setView(s);
    if (s.found && !already) {
      const tool = s.found;
      later(reducedMotion ? 500 : 1300, () => onFound(tool));
    }
  };

  useActions(input, {
    onPress: (a) => {
      if (roof.current.found) return;
      if (a === "act") inspect(ROOF_SPOTS[cursor].id);
      else setCursor((c) => moveRoofCursor(c, a));
    },
  });

  useFrameLoop((dt) => {
    clock.current += dt * speed;
    if (Math.floor(clock.current) !== Math.floor(elapsed)) setElapsed(clock.current);
  }, view.found === null);

  const level = view.found ? 0 : hintLevel(elapsed);
  const pointAt = level >= 1 ? hintSpot(view, cursor) : null;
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
          : "내려가는 길을 찾아봐요 (방향키·행동, 또는 눌러서)";
  const hiddenLeft = unsearchedHidden(view).length;

  return (
    <Frame status={status} stageClass={SKY_STAGE}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="group" aria-label="옥상. 굴뚝, 깃발, 화분, 양, 환기구, 바람개비를 살펴볼 수 있습니다.">
        <path d={`M0 ${H} V120 Q${W / 2} 70 ${W} 120 V${H}Z`} className="fill-muted stroke-border" strokeWidth="3" />
        {DESCENTS.map((d, i) => (
          <text key={d} x={30 + i * 40} y="36" className="text-[20px]" opacity={view.found === d ? 1 : 0.4}>
            {DESCENT_ICON[d]}
          </text>
        ))}
        {ROOF_SPOTS.map((p, i) => {
          const hidden = p.id in view.hidden;
          const inspected = view.inspected.includes(p.id);
          const strong = level === 2 && hidden && !inspected;
          const soft = faint && !strong && hidden && !inspected;
          return (
            <g
              key={p.id}
              transform={`translate(${sx(p.x)} ${sy(p.y)})`}
              role="button"
              tabIndex={-1}
              aria-label={`${p.label} 살펴보기${strong ? ", 반짝이는 곳" : ""}`}
              onPointerDown={() => {
                setCursor(i);
                inspect(p.id);
              }}
              className="cursor-pointer"
            >
              <circle r="30" fill="transparent" />
              {i === cursor ? <circle r="30" fill="none" className="stroke-primary" strokeWidth="2.5" strokeDasharray="5 4" /> : null}
              {strong ? <circle r="26" fill="oklch(0.92 0.14 90)" opacity="0.6" className={reducedMotion ? "" : "animate-pulse"} /> : null}
              {soft ? <circle r="22" fill="oklch(0.95 0.1 90)" opacity="0.28" className={reducedMotion ? "" : "animate-pulse"} /> : null}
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
          찾지 못한 도구 {hiddenLeft}곳
        </text>
      </svg>
    </Frame>
  );
}

export default function RoofSearchRoot(props: RoofSearchProps) {
  return (
    <ClientOnly>
      <RoofSearch {...props} />
    </ClientOnly>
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
