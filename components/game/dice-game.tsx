"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { diceTarget, diceWins, rollDie } from "@/lib/game/dice";
import { randomRng } from "@/lib/game/rng";

import type { GameProps } from "./types";
import { useReducedMotion } from "./use-reduced-motion";

const FACE = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

export function DiceGame({ failedTries, onFinish }: GameProps) {
  const reduced = useReducedMotion();
  const [dice, setDice] = useState<[number, number]>([1, 1]);
  const [phase, setPhase] = useState<"ready" | "rolling" | "done">("ready");
  const [won, setWon] = useState(false);
  const timers = useRef<number[]>([]);
  const target = diceTarget(failedTries);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  function roll() {
    if (phase !== "ready") return;
    const a = rollDie(randomRng);
    const b = rollDie(randomRng);
    const finish = () => {
      setDice([a, b]);
      const ok = diceWins(a, b, failedTries);
      setWon(ok);
      setPhase("done");
      timers.current.push(window.setTimeout(() => onFinish(ok), 1100));
    };
    if (reduced) {
      finish();
      return;
    }
    setPhase("rolling");
    const spin = window.setInterval(() => setDice([rollDie(randomRng), rollDie(randomRng)]), 70);
    timers.current.push(
      window.setTimeout(() => {
        window.clearInterval(spin);
        finish();
      }, 800),
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="text-sm">
        눈의 합이 <strong className="text-base text-village-plum">{target}</strong> 이상이면 성공!
      </p>
      <div className="flex gap-4 text-8xl leading-none select-none" aria-live="polite">
        {dice.map((n, i) => (
          <span key={i} role="img" aria-label={`주사위 ${n}`} className={phase === "rolling" ? "motion-safe:animate-[village-hop_0.15s_ease-in-out_infinite]" : ""}>
            {FACE[n - 1]}
          </span>
        ))}
      </div>
      <p className="h-6 text-base font-semibold" aria-live="polite">
        {phase === "done" ? `합 ${dice[0] + dice[1]} · ${won ? "성공!" : "아쉬워요"}` : ""}
      </p>
      <Button size="lg" onClick={roll} disabled={phase !== "ready"} className="h-14 w-48 text-base">
        🎲 주사위 굴리기
      </Button>
    </div>
  );
}
