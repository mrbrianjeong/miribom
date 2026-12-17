"use client";

import { useEffect, useRef, useState } from "react";

import { JUMP_MS, ROPE_JUMPS_NEEDED, jumpClears, nextSweep, ropeNext, ropePeriodMs, ropePhase } from "@/lib/game/rope";

import type { GameProps } from "./types";

const LEAD_IN_MS = 1500;
const SWEEP_GRACE = 60;

export function RopeGame({ failedTries, onFinish }: GameProps) {
  const period = ropePeriodMs(failedTries);
  const [clears, setClears] = useState(0);
  const [phase, setPhase] = useState<"ready" | "running" | "done">("ready");
  const [outcome, setOutcome] = useState<"win" | "lose" | null>(null);
  const [jumping, setJumping] = useState(false);
  const rope = useRef<SVGPathElement>(null);
  const t0 = useRef(0);
  const lastJump = useRef<number | null>(null);
  const handled = useRef(0);
  const clearsRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  useEffect(() => {
    if (phase !== "running") return;
    let raf = 0;
    const loop = () => {
      const t = performance.now() - t0.current;
      // Rope: an arc whose height follows the phase; flat on the ground at 0.5.
      const h = 120 * ((1 + Math.cos(ropePhase(t, period) * 2 * Math.PI)) / 2);
      rope.current?.setAttribute("d", `M20 132 Q120 ${132 - 2 * h} 220 132`);
      // Judge each ground sweep once, after it has passed.
      let sweep = nextSweep(handled.current + 1, period);
      while (sweep + SWEEP_GRACE <= t) {
        if (sweep >= LEAD_IN_MS) {
          const lj = lastJump.current;
          const ok = lj !== null && jumpClears(lj, period) && Math.abs(nextSweep(lj - SWEEP_GRACE, period) - sweep) < 1;
          const next = ropeNext(clearsRef.current, ok);
          clearsRef.current = next.clears;
          setClears(next.clears);
          if (next.done) {
            setPhase("done");
            setOutcome(next.done);
            timers.current.push(window.setTimeout(() => onFinish(next.done === "win"), 900));
            return;
          }
        }
        handled.current = sweep;
        sweep = nextSweep(handled.current + 1, period);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, period, onFinish]);

  function press() {
    if (phase === "done") return;
    if (phase === "ready") {
      t0.current = performance.now();
      handled.current = 0;
      setPhase("running");
      return;
    }
    lastJump.current = performance.now() - t0.current;
    setJumping(true);
    timers.current.push(window.setTimeout(() => setJumping(false), JUMP_MS));
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-sm">
        줄을 <strong className="text-base text-village-plum">{ROPE_JUMPS_NEEDED}번</strong> 넘으세요 · 지금 {clears}번
      </p>
      <svg viewBox="0 0 240 150" className="h-auto max-h-[30dvh] w-full max-w-xs" role="img" aria-label="돌아가는 줄넘기 줄과 점프하는 친구">
        <rect x={0} y={132} width={240} height={6} rx={3} fill="var(--village-gold)" />
        <path ref={rope} d="M20 132 Q120 -30 220 132" fill="none" stroke="var(--village-plum)" strokeWidth={5} strokeLinecap="round" />
        <g style={{ transform: jumping ? "translateY(-46px)" : "translateY(0)", transition: `transform ${JUMP_MS / 2}ms ease-out` }} className="motion-reduce:[transition:none]">
          <text x={120} y={128} textAnchor="middle" fontSize={34}>🧍</text>
        </g>
      </svg>
      <button
        type="button"
        disabled={phase === "done"}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          e.preventDefault();
          press();
        }}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            press();
          }
        }}
        className="h-20 w-48 touch-manipulation rounded-3xl bg-primary text-xl font-bold text-primary-foreground shadow-md outline-none select-none active:scale-95 focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-60"
      >
        {phase === "ready" ? "눌러서 시작" : phase === "done" ? (outcome === "win" ? "성공!" : "걸렸어요") : "점프!"}
      </button>
      <p className="h-4 text-xs text-muted-foreground">{phase === "running" ? "줄이 땅에 닿기 직전에 눌러요" : ""}</p>
    </div>
  );
}
