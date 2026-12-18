"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, RotateCcwIcon } from "lucide-react";

import { CatchGame } from "@/components/game/catch-game";
import { FlappyGame } from "@/components/game/flappy-game";
import { StackGame } from "@/components/game/stack-game";
import { type GameId, GAMES } from "@/components/game/types";
import { useMember } from "@/components/game/use-member";
import { WhackGame } from "@/components/game/whack-game";
import type { MemberId } from "@/components/game/member";
import { Button, buttonVariants } from "@/components/ui/button";
import { SKIP_AFTER_FAILS } from "@/lib/game/rng";

const GAME_IDS = Object.keys(GAMES) as GameId[];

function Game({ id, member, failedTries, onFinish }: { id: GameId; member: MemberId; failedTries: number; onFinish: (won: boolean) => void }) {
  const props = { member, failedTries, onFinish };
  if (id === "flappy") return <FlappyGame {...props} />;
  if (id === "catch") return <CatchGame {...props} />;
  if (id === "whack") return <WhackGame {...props} />;
  return <StackGame {...props} />;
}

/**
 * 마을 놀이터: 타로 카드 22장은 이미 미션에 하나씩 배정되어 있어서, 이곳의 게임은 카드를 주지 않고
 * 언제든 다시 도전해 즐기는 보너스다. 이기든 지든 다시 하거나 다른 게임을 고를 수 있다.
 */
export function PlayScreen() {
  const [member] = useMember();
  const [game, setGame] = useState<GameId | null>(null);
  const [round, setRound] = useState(0);
  const [fails, setFails] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);

  function pick(id: GameId | null) {
    setGame(id);
    setFails(0);
    setResult(null);
    setRound((r) => r + 1);
  }

  function finish(won: boolean) {
    setResult(won);
    if (!won) setFails((f) => f + 1);
  }

  function again() {
    setResult(null);
    setRound((r) => r + 1);
  }

  const info = game ? GAMES[game] : null;

  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2">
        <header className="flex shrink-0 items-center gap-2">
          {game ? (
            <Button variant="ghost" size="sm" className="h-9" onClick={() => pick(null)}>
              <ArrowLeftIcon data-icon="inline-start" />
              게임 고르기
            </Button>
          ) : (
            <Link href="/journey/village" className={buttonVariants({ variant: "ghost", size: "sm" }) + " h-9"}>
              <ArrowLeftIcon data-icon="inline-start" />
              마을
            </Link>
          )}
          <h1 className="font-heading text-lg font-semibold">{info ? `${info.emoji} ${info.name}` : "마을 놀이터"}</h1>
        </header>

        {!game || !info ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <p className="px-1 pb-2 text-sm text-muted-foreground">카드는 주지 않는 보너스 게임이에요. 실패해도 몇 번이든 다시 해요.</p>
            <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {GAME_IDS.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => pick(id)} className="flex min-h-24 w-full flex-col gap-1 rounded-xl bg-village-panel p-3 text-left ring-1 ring-village-gold/60">
                    <span className="text-base font-semibold">
                      {GAMES[id].emoji} {GAMES[id].name}
                    </span>
                    <span className="text-xs text-muted-foreground">{GAMES[id].goal}</span>
                    <span className="text-[0.6875rem] text-muted-foreground">{GAMES[id].controls}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <div className="relative mx-auto min-h-0 w-full flex-1" style={{ maxWidth: `calc((100dvh - 9rem) * ${info.aspect})` }}>
              <Game key={`${game}-${round}`} id={game} member={member ?? "may"} failedTries={fails} onFinish={finish} />
            </div>
            {result !== null && (
              <div className="flex shrink-0 items-center gap-2" role="status">
                <span className="min-w-0 flex-1 text-sm font-semibold">
                  {result ? "해냈어요!" : fails >= SKIP_AFTER_FAILS ? "조금 쉬워졌어요. 다시 해 봐요." : "아쉬워요, 한 번 더!"}
                </span>
                <Button size="lg" className="h-11" onClick={again}>
                  <RotateCcwIcon data-icon="inline-start" />
                  다시 하기
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
