"use client";

import { useEffect, useRef, useState } from "react";

import { randomRng } from "@/lib/game/rng";
import { type RedLightState, startRedLight, stepRedLight } from "@/lib/game/redlight";

import type { GameProps } from "./types";

const LIGHT_TEXT = { green: "초록불! 달려요", chant: "무궁화 꽃이 피었습니...", red: "빨간불! 멈춰요" } as const;
const LIGHT_BG = { green: "bg-emerald-500", chant: "bg-amber-400", red: "bg-red-500" } as const;

export function RedLightGame({ failedTries, onFinish }: GameProps) {
  const [state, setState] = useState<RedLightState | null>(null);
  const [holding, setHolding] = useState(false);
  const holdRef = useRef(false);
  const stateRef = useRef<RedLightState | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const running = state !== null && !state.done;

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const prev = stateRef.current!;
      const next = stepRedLight(prev, dt, holdRef.current, randomRng, failedTries);
      stateRef.current = next;
      setState(next);
      if (next.done) {
        timers.current.push(window.setTimeout(() => onFinish(next.done === "win"), 900));
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, failedTries, onFinish]);

  function setHold(value: boolean) {
    holdRef.current = value;
    setHolding(value);
    if (value && stateRef.current === null) {
      const first = startRedLight(randomRng, failedTries);
      stateRef.current = first;
      setState(first);
    }
  }

  const light = state?.light ?? "green";
  const pos = state?.pos ?? 0;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className={`flex h-10 w-full max-w-sm items-center justify-center rounded-full px-3 text-sm font-semibold text-white ${LIGHT_BG[light]}`} aria-live="polite">
        {state?.done ? (state.done === "win" ? "도착! 성공이에요" : "움직임을 들켰어요") : state ? LIGHT_TEXT[light] : "버튼을 누르고 있으면 출발해요"}
      </div>
      <div className="relative h-16 w-full max-w-sm rounded-2xl bg-white/80 ring-2 ring-village-gold/70" role="progressbar" aria-label="달린 거리" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pos * 100)}>
        <span className="absolute inset-y-0 right-2 flex items-center text-2xl" aria-hidden>🏁</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/game/sprites/sheep.webp" alt="" aria-hidden className="absolute top-1/2 h-11 w-auto -translate-y-1/2" style={{ left: `calc(${pos * 78}% + 6px)` }} />
      </div>
      <button
        type="button"
        disabled={Boolean(state?.done)}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          setHold(true);
        }}
        onPointerUp={() => setHold(false)}
        onPointerCancel={() => setHold(false)}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            if (!e.repeat) setHold(true);
          }
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") setHold(false);
        }}
        onBlur={() => setHold(false)}
        onContextMenu={(e) => e.preventDefault()}
        className={`h-24 w-52 touch-none rounded-3xl text-xl font-bold shadow-md outline-none select-none focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-60 ${holding ? "scale-95 bg-village-plum text-white" : "bg-primary text-primary-foreground"}`}
      >
        {holding ? "달리는 중!" : "누르고 있기"}
      </button>
    </div>
  );
}
