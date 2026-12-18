"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, FootprintsIcon, PauseIcon } from "lucide-react";

import type { FortuneResult } from "@/components/fortune/types";
import { useReducedMotion } from "@/components/game/use-reduced-motion";
import { Button } from "@/components/ui/button";
import { buildDestinyLayers } from "@/lib/quest/destiny";
import { ELEMENT_TINT, tarotCard } from "@/lib/quest/tarot";
import { STEM_INFO } from "@/lib/saju/knowledge/core";
import { cn } from "@/lib/utils";

import { CardDetail } from "./card-detail";
import styles from "./destiny.module.css";

const W = 360;
const H = 300;
/** 지도 위 열두 달의 자리. 세 줄을 뱀처럼 오간다. */
const POINTS: { x: number; y: number }[] = Array.from({ length: 12 }, (_, i) => {
  const row = Math.floor(i / 4);
  const col = i % 4;
  return { x: 45 + (row % 2 === 0 ? col : 3 - col) * 90, y: 50 + row * 100 };
});

type Terrain = "길" | "징검다리" | "별자리";
const terrainOf = (i: number): Terrain => (i < 4 ? "길" : i < 8 ? "징검다리" : "별자리");

type Pt = { x: number; y: number };

/** 두 점을 잇는 곡선의 조절점. 세로로 이어지는 구간은 바깥으로 휘어 길이 굽이치게 한다. */
function control(a: Pt, b: Pt): Pt {
  const vertical = a.x === b.x;
  return { x: (a.x + b.x) / 2 + (vertical ? (a.x > W / 2 ? 30 : -30) : 0), y: (a.y + b.y) / 2 + (vertical ? 0 : 10) };
}

function segmentPath(a: Pt, b: Pt): string {
  const c = control(a, b);
  return `M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`;
}

function quad(a: Pt, b: Pt, t: number): Pt {
  const c = control(a, b);
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

type JourneyMapProps = {
  result: FortuneResult;
  className?: string;
};

/**
 * 입춘달부터 열두 달을 길, 징검다리, 별자리로 이어 걸어가는 지도.
 * 점을 누르거나 방향키로 한 달씩 걷고, "걸어 보기"로 처음부터 끝까지 자동으로 걸을 수 있다.
 */
export function JourneyMap({ result, className }: JourneyMapProps) {
  const { journey } = buildDestinyLayers(result);
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const [walking, setWalking] = useState(false);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const last = journey.length - 1;
  const day = result.natal.pillars.find((p) => p.position === "일") ?? result.natal.pillars[0];

  useEffect(() => {
    if (!walking) return;
    const t = setInterval(() => {
      setAt((v) => {
        if (v >= last) {
          setWalking(false);
          return v;
        }
        return v + 1;
      });
    }, reduced ? 1800 : 1300);
    return () => clearInterval(t);
  }, [walking, last, reduced]);

  const go = (n: number, focus = false) => {
    const v = Math.max(0, Math.min(last, n));
    setAt(v);
    if (focus) refs.current[v]?.focus();
  };
  const slot = journey[at];
  const here = POINTS[at];

  return (
    <section aria-label="월별 미래 여정" className={cn("flex min-h-0 flex-1 flex-col gap-2 lg:flex-row lg:gap-4", className)}>
      <div className="flex shrink-0 flex-col gap-1.5 lg:w-1/2 lg:justify-center">
        <div
          className="relative mx-auto overflow-hidden rounded-2xl bg-linear-to-b from-[#7e68c8] to-[#b7a3ec] ring-2 ring-village-gold/70"
          style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, 34rem, calc(44dvh * ${W / H}))` }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowDown") {
              e.preventDefault();
              go(at + 1, true);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
              e.preventDefault();
              go(at - 1, true);
            } else if (e.key === "Home") {
              e.preventDefault();
              go(0, true);
            } else if (e.key === "End") {
              e.preventDefault();
              go(last, true);
            }
          }}
        >
          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden>
            {Array.from({ length: 14 }, (_, i) => (
              <circle key={i} cx={(i * 83) % W} cy={(i * 47 + 20) % H} r={1.2} fill="#fff" className={reduced ? undefined : styles.twinkle} style={{ ["--i" as string]: i % 5, opacity: 0.6 }} />
            ))}
            {POINTS.slice(0, -1).map((a, i) => {
              const b = POINTS[i + 1];
              const terrain = terrainOf(i);
              const walked = i < at;
              const d = segmentPath(a, b);
              if (terrain === "길") {
                return (
                  <g key={i}>
                    <path d={d} stroke="#fff6dc" strokeWidth="11" strokeLinecap="round" fill="none" opacity="0.9" />
                    <path d={d} stroke={walked ? "#e8c25f" : "#c9b48a"} strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" fill="none" />
                  </g>
                );
              }
              if (terrain === "징검다리") {
                return (
                  <g key={i}>
                    {[0.28, 0.5, 0.72].map((t) => {
                      const p = quad(a, b, t);
                      return <ellipse key={t} cx={p.x} cy={p.y} rx="9" ry="6" fill={walked ? "#f2d98a" : "#efe7ff"} stroke="#b9a2ec" strokeWidth="1.4" />;
                    })}
                  </g>
                );
              }
              const mid = quad(a, b, 0.5);
              return (
                <g key={i}>
                  <path d={d} stroke={walked ? "#ffe9a8" : "#ffffff"} strokeWidth="1.8" strokeDasharray="2 5" strokeLinecap="round" fill="none" opacity={walked ? 1 : 0.75} />
                  <path
                    d={`M${mid.x} ${mid.y - 5}L${mid.x + 1.6} ${mid.y - 1.6}L${mid.x + 5} ${mid.y}L${mid.x + 1.6} ${mid.y + 1.6}L${mid.x} ${mid.y + 5}L${mid.x - 1.6} ${mid.y + 1.6}L${mid.x - 5} ${mid.y}L${mid.x - 1.6} ${mid.y - 1.6}Z`}
                    fill="#ffe9a8"
                  />
                </g>
              );
            })}
          </svg>

          <div role="group" aria-label="열두 달" className="absolute inset-0">
            {journey.map((s, i) => {
              const p = POINTS[i];
              const tint = ELEMENT_TINT[tarotCard(s.card).element];
              return (
                <button
                  key={s.position}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  type="button"
                  tabIndex={i === at ? 0 : -1}
                  aria-current={i === at ? "step" : undefined}
                  aria-label={`${s.position}, ${tarotCard(s.card).ko} 카드, ${terrainOf(i)}`}
                  onClick={() => go(i)}
                  className={cn(
                    "absolute flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-sm font-bold text-[#3b2a6b] outline-none ring-2 transition-transform focus-visible:ring-4 focus-visible:ring-white",
                    i === at ? "z-10 scale-125 ring-white" : "ring-village-gold/80",
                    i === at && !reduced && styles.pulse,
                  )}
                  style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%`, background: tint.fill }}
                >
                  {s.position.replace("월", "")}
                </button>
              );
            })}
            {/* 걷는 표식 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/game/sprites/sheep.webp"
              alt=""
              aria-hidden
              className={cn("pointer-events-none absolute z-20 size-9 -translate-x-1/2 -translate-y-[115%] object-contain", !reduced && styles.bob)}
              style={{ left: `${(here.x / W) * 100}%`, top: `${(here.y / H) * 100}%`, transition: reduced ? "none" : "left .7s cubic-bezier(.4,0,.2,1), top .7s cubic-bezier(.4,0,.2,1)" }}
            />
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-center gap-1.5" aria-label="길 종류">
          {(["길", "징검다리", "별자리"] as Terrain[]).map((t) => (
            <span key={t} className={cn("rounded-full px-2 py-0.5 text-[0.6875rem]", terrainOf(at) === t ? "bg-village-plum text-white" : "bg-village-panel text-foreground/80")}>
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2" aria-live="polite">
        <CardDetail key={slot.card + slot.position} id={slot.card} slot={slot} dayElement={STEM_INFO[day.stem.char].element} brief className="flex-none lg:flex-1" />
        <div className="mt-auto flex shrink-0 items-center justify-between gap-2">
          <Button variant="outline" size="sm" className="h-10 min-w-20" disabled={at === 0} onClick={() => go(at - 1)}>
            <ChevronLeftIcon data-icon="inline-start" />
            이전 달
          </Button>
          <Button variant="secondary" size="sm" className="h-10" onClick={() => (walking ? setWalking(false) : (at >= last && setAt(0), setWalking(true)))}>
            {walking ? <PauseIcon data-icon="inline-start" /> : <FootprintsIcon data-icon="inline-start" />}
            {walking ? "멈추기" : "걸어 보기"}
          </Button>
          <Button variant="outline" size="sm" className="h-10 min-w-20" disabled={at === last} onClick={() => go(at + 1)}>
            다음 달
            <ChevronRightIcon data-icon="inline-end" />
          </Button>
        </div>
      </div>
    </section>
  );
}
