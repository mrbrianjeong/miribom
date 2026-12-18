"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { randomRng } from "@/lib/game/rng";
import { HOLES, initWhack, stepWhack, timeLeft, whackHit, whackTarget, type WhackState } from "@/lib/game/whack";

import { Hud, Pill, ResultBanner } from "./game-overlay";
import type { GameProps } from "./types";

// Numpad layout: 7 8 9 / 4 5 6 / 1 2 3 map to the nine holes, top-left first.
const KEY_TO_HOLE: Record<string, number> = { "7": 0, "8": 1, "9": 2, "4": 3, "5": 4, "6": 5, "1": 6, "2": 7, "3": 8 };

export function WhackGame({ failedTries, onFinish, member }: GameProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const at = useRef(4);
  const [hopKey, setHopKey] = useState(0);
  const [stand, setStand] = useState<{ l: number; t: number; h: number } | null>(null);
  const measure = useCallback(() => {
    const c = cells.current[at.current];
    if (c) setStand({ l: c.offsetLeft + c.offsetWidth * 0.3, t: c.offsetTop + c.offsetHeight * 0.98, h: c.offsetHeight * 0.62 });
  }, []);
  useEffect(() => {
    const g = gridRef.current;
    if (!g) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(g);
    return () => ro.disconnect();
  }, [measure]);
  const [snap, setSnap] = useState<WhackState>(() => initWhack());
  const sim = useRef<WhackState>(snap);
  const [phase, setPhase] = useState<"play" | "won" | "lost">("play");
  const finished = useRef(false);
  const target = whackTarget(failedTries);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!finished.current) {
        sim.current = stepWhack(sim.current, dt, failedTries, randomRng);
        if (sim.current.done) {
          finished.current = true;
          const won = sim.current.done === "win";
          setPhase(won ? "won" : "lost");
          window.setTimeout(() => onFinish(won), 1100);
        }
      }
      setSnap(sim.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [failedTries, onFinish]);

  function hit(i: number) {
    at.current = i;
    measure();
    setHopKey((n) => n + 1);
    sim.current = whackHit(sim.current, i);
  }

  const s = snap;
  return (
    <div
      ref={root}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key in KEY_TO_HOLE) hit(KEY_TO_HOLE[e.key]);
      }}
      aria-label={`솜이 잡기. 점수 ${s.score}/${target}. 숫자패드 모양의 1에서 9 키로 구멍을 눌러요`}
      className="relative flex size-full flex-col overflow-hidden rounded-2xl bg-linear-to-b from-sky-200 via-emerald-100 to-emerald-300 outline-none focus-visible:ring-4 focus-visible:ring-ring"
    >
      <Hud>
        <Pill>
          솜이 {s.score} / {target}
        </Pill>
        <Pill>{Math.ceil(timeLeft(s))}초</Pill>
      </Hud>
      <span aria-hidden className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle_at_20%_30%,rgba(255,255,255,.45)_2px,transparent_3px),radial-gradient(circle_at_70%_70%,rgba(255,170,205,.5)_2px,transparent_3px)] [background-size:96px_96px]" />
      <div ref={gridRef} className="relative grid min-h-0 flex-1 grid-cols-3 grid-rows-3 gap-[4%] p-[6%] pt-[16%]">
        {Array.from({ length: HOLES }, (_, i) => {
          const h = s.holes[i];
          const up = h.kind !== "none";
          return (
            <button
              key={i}
              ref={(el) => {
                cells.current[i] = el;
              }}
              type="button"
              aria-label={`${i + 1}번 구멍${h.kind === "sheep" ? ", 솜이" : h.kind === "cloud" ? ", 먹구름" : ""}`}
              onPointerDown={(e) => {
                e.preventDefault();
                hit(i);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  hit(i);
                }
              }}
              className="relative min-h-0 touch-manipulation outline-none select-none focus-visible:ring-4 focus-visible:ring-ring"
            >
              <span aria-hidden className="absolute inset-x-[2%] bottom-[8%] h-[32%] rounded-[50%] bg-[#2b1a0e] shadow-[inset_0_6px_8px_rgba(0,0,0,0.6)]" />
              <span aria-hidden className="absolute inset-x-[12%] top-0 bottom-[24%] overflow-hidden">
                <span
                  className="absolute inset-x-0 bottom-0 flex h-[88%] items-end justify-center transition-transform duration-100 ease-out motion-reduce:transition-none"
                  style={{ transform: up ? "translateY(0)" : "translateY(108%)" }}
                >
                  {h.kind === "cloud" || h.kind === "oops" ? (
                    <span className="mb-[6%] text-[min(19vw,84px)] leading-none drop-shadow-lg">🌩️</span>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src="/game/sprites/sheep.webp" alt="" draggable={false} className={`h-full w-auto object-contain drop-shadow-md transition-transform ${h.kind === "hit" ? "scale-90 brightness-125 saturate-150" : ""}`} />
                  )}
                </span>
              </span>
              <span aria-hidden className="absolute inset-x-[2%] bottom-[8%] h-[16%] rounded-b-[50%] bg-linear-to-b from-[#8a5a2b] to-[#5c3a1a] shadow-md" />
              <span aria-hidden className="absolute inset-x-[10%] bottom-[22%] h-[4%] rounded-full bg-[#9ccf6b]" />
              <span aria-hidden className="absolute bottom-[20%] left-[2%] text-xl leading-none">🌱</span>
              <span aria-hidden className="absolute right-[2%] bottom-[20%] text-xl leading-none">🌼</span>
              {h.kind === "hit" && <span aria-hidden className="absolute top-[2%] left-1/2 -translate-x-1/2 text-2xl font-extrabold text-amber-500 drop-shadow motion-safe:animate-[village-bob_0.3s_ease-out]">+1</span>}
              {h.kind === "oops" && <span aria-hidden className="absolute top-[2%] left-1/2 -translate-x-1/2 text-2xl font-extrabold text-red-600 drop-shadow">-1</span>}
            </button>
          );
        })}
        {stand && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-10 transition-[left,top] duration-150 ease-out motion-reduce:transition-none"
            style={{ left: stand.l, top: stand.t, height: stand.h, transform: "translate(-50%, -100%)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={hopKey}
              src={`/game/guides/${member}-cut.webp`}
              alt=""
              draggable={false}
              className="h-full w-auto drop-shadow-lg motion-safe:animate-[village-bob_0.3s_ease-out]"
            />
          </div>
        )}
      </div>
      {phase !== "play" && <ResultBanner outcome={phase} />}
    </div>
  );
}
