"use client";

import { useEffect, useRef, useState } from "react";

import { RUN_SECONDS, runGoal, runProgress, runWins } from "@/lib/game/run";

import type { GameProps } from "./types";

export function RunGame({ failedTries, onFinish }: GameProps) {
  const goal = runGoal(failedTries);
  const [taps, setTaps] = useState(0);
  const [left, setLeft] = useState(RUN_SECONDS);
  const [phase, setPhase] = useState<"ready" | "running" | "done">("ready");
  const tapsRef = useRef(0);
  const startedAt = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (phase !== "running") return;
    const tick = window.setInterval(() => {
      const remain = Math.max(0, RUN_SECONDS - (performance.now() - startedAt.current) / 1000);
      setLeft(remain);
      if (remain <= 0) {
        window.clearInterval(tick);
        setPhase("done");
        const ok = runWins(tapsRef.current, goal);
        timers.current.push(window.setTimeout(() => onFinish(ok), 900));
      }
    }, 100);
    return () => window.clearInterval(tick);
  }, [phase, goal, onFinish]);

  function tap() {
    if (phase === "done") return;
    if (phase === "ready") {
      startedAt.current = performance.now();
      setPhase("running");
    }
    tapsRef.current += 1;
    setTaps(tapsRef.current);
    if (runWins(tapsRef.current, goal)) {
      setPhase("done");
      timers.current.push(window.setTimeout(() => onFinish(true), 900));
    }
  }

  const p = runProgress(taps, goal);
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="text-sm">
        <strong className="text-base text-village-plum">{RUN_SECONDS}초</strong> 안에 <strong className="text-base text-village-plum">{goal}번</strong> 누르면 결승선!
      </p>
      <div className="relative h-14 w-full max-w-sm rounded-full bg-white/80 ring-2 ring-village-gold/70" role="progressbar" aria-label="달린 거리" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(taps, goal)}>
        <span className="absolute inset-y-0 right-2 flex items-center text-2xl" aria-hidden>🏁</span>
        <span className="absolute top-1/2 text-3xl transition-[left] duration-100 motion-reduce:transition-none" style={{ left: `calc(${p * 78}% + 8px)`, transform: "translateY(-50%)" }} aria-hidden>
          🏃
        </span>
      </div>
      <p className="text-sm tabular-nums text-muted-foreground" aria-live="off">
        남은 시간 {left.toFixed(1)}초 · {taps}/{goal}
      </p>
      <button
        type="button"
        disabled={phase === "done"}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          e.preventDefault();
          tap();
        }}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            tap();
          }
        }}
        className="h-24 w-48 touch-manipulation rounded-3xl bg-primary text-xl font-bold text-primary-foreground shadow-md outline-none select-none active:scale-95 focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-60"
      >
        {phase === "ready" ? "눌러서 출발!" : phase === "done" ? (runWins(taps, goal) ? "도착!" : "시간 끝") : "달려라!"}
      </button>
    </div>
  );
}
