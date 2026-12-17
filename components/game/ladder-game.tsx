"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { buildLadder, pickPrizes, prizeCount, traceLadder } from "@/lib/game/ladder";
import { randomRng } from "@/lib/game/rng";

import type { GameProps } from "./types";
import { useReducedMotion } from "./use-reduced-motion";

const LINES = 4;
const ROWS = 7;
const W = 240;
const H = 200;
const X = (line: number) => 30 + line * ((W - 60) / (LINES - 1));
const Y = (row: number) => 14 + ((row + 1) * (H - 28)) / (ROWS + 1);

export function LadderGame({ failedTries, onFinish }: GameProps) {
  const reduced = useReducedMotion();
  const { ladder, prizes } = useMemo(
    // A new board per mount; the rng is only read here, once.
    () => ({ ladder: buildLadder(LINES, ROWS, randomRng), prizes: pickPrizes(LINES, prizeCount(LINES, failedTries), randomRng) }),
    [failedTries],
  );
  const [start, setStart] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const trace = start === null ? null : traceLadder(ladder, start);
  const total = trace ? trace.path.length : 0;
  const finished = trace !== null && step >= total - 1;
  const won = trace ? prizes.has(trace.end) : false;

  function go(line: number) {
    if (start !== null) return;
    setStart(line);
    const t = traceLadder(ladder, line);
    if (reduced) {
      setStep(t.path.length - 1);
      timers.current.push(window.setTimeout(() => onFinish(prizes.has(t.end)), 1100));
      return;
    }
    t.path.forEach((_, i) => {
      timers.current.push(window.setTimeout(() => setStep(i), i * 260));
    });
    timers.current.push(window.setTimeout(() => onFinish(prizes.has(t.end)), t.path.length * 260 + 900));
  }

  // Polyline of the walked part.
  const points = trace
    ? trace.path
        .slice(0, step + 1)
        .flatMap((p, i, arr) => {
          const y = p.row === -1 ? 8 : Y(p.row);
          const prev = arr[i - 1];
          const out: string[] = [];
          if (prev) out.push(`${X(prev.line)},${y}`);
          out.push(`${X(p.line)},${y}`);
          return out;
        })
        .concat(finished ? [`${X(trace.end)},${H - 8}`] : [])
        .join(" ")
    : "";

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <p className="text-sm">카드 칸이 <strong className="text-village-plum">{prizes.size}곳</strong> 숨어 있어요. 출발 줄을 골라요.</p>
      <div className="flex" style={{ width: W }}>
        {Array.from({ length: LINES }, (_, i) => (
          <div key={i} className="flex flex-1 justify-center">
            <Button size="sm" variant={start === i ? "default" : "outline"} disabled={start !== null} onClick={() => go(i)} aria-label={`${i + 1}번 줄에서 출발`} className="h-11 w-11 text-base">
              {i + 1}
            </Button>
          </div>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="사다리" className="max-h-[34dvh] w-auto">
        {Array.from({ length: LINES }, (_, i) => (
          <line key={i} x1={X(i)} x2={X(i)} y1={8} y2={H - 8} stroke="var(--village-gold)" strokeWidth={4} strokeLinecap="round" />
        ))}
        {ladder.rungs.flatMap((row, r) => row.map((i) => <line key={`${r}-${i}`} x1={X(i)} x2={X(i + 1)} y1={Y(r)} y2={Y(r)} stroke="var(--village-gold)" strokeWidth={4} strokeLinecap="round" />))}
        {points && <polyline points={points} fill="none" stroke="var(--village-plum)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
      <div className="flex" style={{ width: W }} aria-live="polite">
        {Array.from({ length: LINES }, (_, i) => {
          const reveal = finished || (start !== null && reduced);
          return (
            <span key={i} className="flex-1 text-center text-2xl">
              {reveal && trace ? (i === trace.end ? (prizes.has(i) ? "🎴" : "✖️") : prizes.has(i) ? "🎴" : "·") : "❔"}
            </span>
          );
        })}
      </div>
      <p className="h-5 text-sm font-semibold" aria-live="polite">{finished ? (won ? "카드 칸에 닿았어요!" : "아쉬워요, 빈 칸이에요") : ""}</p>
    </div>
  );
}
