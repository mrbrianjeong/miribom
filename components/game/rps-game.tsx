"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { HANDS, HAND_EMOJI, HAND_LABEL, type Hand, type Outcome, RPS_LIVES, RPS_NEED, judge, nextRps, opponentHand } from "@/lib/game/rps";
import { randomRng } from "@/lib/game/rng";

import type { GameProps } from "./types";

const OUTCOME_TEXT: Record<Outcome, string> = { win: "이겼어요!", lose: "졌어요", draw: "비겼어요. 다시!" };

export function RpsGame({ onFinish }: GameProps) {
  const [score, setScore] = useState({ wins: 0, losses: 0 });
  const [round, setRound] = useState<{ mine: Hand; theirs: Hand; outcome: Outcome } | null>(null);
  const [done, setDone] = useState<"win" | "lose" | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function play(mine: Hand) {
    if (round || done) return;
    const theirs = opponentHand(randomRng());
    const outcome = judge(mine, theirs);
    const next = nextRps(score, outcome);
    setRound({ mine, theirs, outcome });
    timer.current = window.setTimeout(() => {
      setScore({ wins: next.wins, losses: next.losses });
      setRound(null);
      if (next.done) {
        setDone(next.done);
        timer.current = window.setTimeout(() => onFinish(next.done === "win"), 700);
      }
    }, 900);
  }

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        내 승리 {score.wins}/{RPS_NEED} · 남은 기회 {RPS_LIVES - score.losses}
      </p>
      <div className="flex h-28 items-center justify-center gap-6 text-6xl" aria-live="polite">
        {round ? (
          <>
            <span aria-label={`내 손 ${HAND_LABEL[round.mine]}`}>{HAND_EMOJI[round.mine]}</span>
            <span className="text-base font-semibold">{OUTCOME_TEXT[round.outcome]}</span>
            <span aria-label={`솜이의 손 ${HAND_LABEL[round.theirs]}`} className="-scale-x-100">{HAND_EMOJI[round.theirs]}</span>
          </>
        ) : (
          <span className="text-base text-muted-foreground">{done ? (done === "win" ? "카드를 받을 수 있어요!" : "아쉬워요") : "무엇을 낼까요?"}</span>
        )}
      </div>
      <div className="flex gap-3">
        {HANDS.map((hand) => (
          <Button key={hand} variant="outline" disabled={Boolean(round || done)} onClick={() => play(hand)} className="h-20 w-24 flex-col gap-1 text-3xl">
            <span aria-hidden>{HAND_EMOJI[hand]}</span>
            <span className="text-sm font-medium">{HAND_LABEL[hand]}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
