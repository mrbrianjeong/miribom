"use client";

import { useState } from "react";
import { GiftIcon, RotateCcwIcon } from "lucide-react";

import { DiceGame } from "../game/dice-game";
import { LadderGame } from "../game/ladder-game";
import { RedLightGame } from "../game/redlight-game";
import { RopeGame } from "../game/rope-game";
import { RpsGame } from "../game/rps-game";
import { RunGame } from "../game/run-game";
import { GAMES, type GameId, type GameProps } from "../game/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SKIP_AFTER_FAILS } from "@/lib/game/rng";

import { Pager } from "../pager";
import { GuideFace } from "./guide-art";
import type { FortuneResult } from "../fortune/types";
import { buildCard } from "./village-cards";
import { type Building, type CardId, CARD_TAROT, GAME_OF_CARD, MAJOR_ARCANA, tarotSrc } from "./village-data";

function GameSwitch({ id, ...props }: GameProps & { id: GameId }) {
  switch (id) {
    case "rps":
      return <RpsGame {...props} />;
    case "dice":
      return <DiceGame {...props} />;
    case "ladder":
      return <LadderGame {...props} />;
    case "run":
      return <RunGame {...props} />;
    case "rope":
      return <RopeGame {...props} />;
    case "redlight":
      return <RedLightGame {...props} />;
  }
}

type Phase = "intro" | "play" | "lost" | "won" | "view";

type CardGameProps = {
  card: CardId;
  building: Building;
  result: FortuneResult;
  collected: boolean;
  onCollect: (card: CardId) => void;
};

/**
 * One card, one mini game. The card is handed over when the game is won. Losing never blocks anything:
 * the game can be started again at once, it gets a bit easier, and after a few misses the card can just be taken.
 */
export function CardGame({ card, building, result, collected, onCollect }: CardGameProps) {
  const [phase, setPhase] = useState<Phase>(collected ? "view" : "intro");
  const [fails, setFails] = useState(0);
  const [round, setRound] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);

  const game = GAMES[GAME_OF_CARD[card]];
  const content = buildCard(card, result);
  const art = { src: tarotSrc(CARD_TAROT[card]), alt: `${content.title} 카드의 타로 그림, ${MAJOR_ARCANA[CARD_TAROT[card]].ko}` };
  const canSkip = fails >= SKIP_AFTER_FAILS;

  function win() {
    onCollect(card);
    setPhase("won");
  }

  function finish(won: boolean) {
    if (won) win();
    else {
      setFails((n) => n + 1);
      setPhase("lost");
    }
  }

  const skip = canSkip && (
    <Button variant="ghost" onClick={win} className="h-11 text-sm">
      <GiftIcon data-icon="inline-start" />
      그냥 받기
    </Button>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <DialogHeader className="shrink-0 flex-row items-center gap-3 pr-10">
        <GuideFace guide={building.guide} index={phase === "won" ? 3 : phase === "lost" ? 0 : 1} className="size-12" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <DialogTitle className="truncate text-base">{content.title} 카드</DialogTitle>
          <DialogDescription className="flex items-center gap-1.5">
            <span aria-hidden>{game.emoji}</span>
            {game.name}
            {collected || phase === "won" || phase === "view" ? <Badge className="bg-village-gold/30 text-foreground">받음</Badge> : null}
          </DialogDescription>
        </div>
      </DialogHeader>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto overscroll-contain rounded-2xl bg-white/60 p-3 ring-1 ring-village-gold/60">
        {phase === "intro" && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/game/tarot/back.webp" alt="" className="h-36 w-auto rounded-md shadow-md motion-safe:animate-[village-bob_2.4s_ease-in-out_infinite]" />
            <p className="max-w-xs text-center text-sm/relaxed break-keep">{game.how}</p>
            <Button size="lg" className="h-12 w-44 text-base" onClick={() => setPhase("play")}>
              {game.emoji} 게임 시작
            </Button>
          </>
        )}

        {phase === "play" && (
          <div className="flex w-full flex-col items-center gap-2">
            <GameSwitch key={round} id={game.id} failedTries={fails} onFinish={finish} />
          </div>
        )}

        {phase === "lost" && (
          <>
            <p className="text-lg font-semibold">아쉬워요! 다시 해 볼까요?</p>
            <p className="text-center text-sm text-muted-foreground">
              {canSkip ? "여러 번 도전했어요. 한 번 더 해 보거나 그냥 받을 수 있어요." : "도전은 몇 번이든 괜찮아요. 할수록 조금씩 쉬워져요."}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                size="lg"
                className="h-12 text-base"
                onClick={() => {
                  setRound((n) => n + 1);
                  setPhase("play");
                }}
              >
                <RotateCcwIcon data-icon="inline-start" />
                다시 도전
              </Button>
              {skip}
            </div>
          </>
        )}

        {phase === "won" && (
          <>
            <p className="text-lg font-semibold">카드를 받았어요! 🎉</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art.src} alt={art.alt} className="h-44 w-auto rounded-md shadow-lg motion-safe:animate-[village-reveal_0.7s_ease-out]" />
            <Button size="lg" className="h-12 text-base" onClick={() => setPhase("view")}>
              카드 풀이 보기
            </Button>
          </>
        )}

        {phase === "view" && (
          <div className="flex size-full min-h-0 flex-col gap-2">
            <div className="flex shrink-0 items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art.src} alt={art.alt} className="h-20 w-auto rounded-md shadow-md" />
              <p className="text-sm text-muted-foreground">앞면은 풀이, 뒷면은 &lsquo;왜 이런 결과?&rsquo;예요.</p>
            </div>
            <Pager
              label={`${content.title} 카드 풀이`}
              index={pageIndex}
              onIndexChange={setPageIndex}
              pages={[
                ...content.pages.map((p, i) => ({ key: `f${i}`, label: p.label, content: <div className="p-1">{p.node}</div> })),
                {
                  key: "back",
                  label: "왜 이런 결과?",
                  content: (
                    <div className="flex flex-col gap-3 p-1">
                      <p className="text-sm font-medium">왜 이런 결과?</p>
                      {content.back.chips.length > 0 ? (
                        <ul className="flex flex-wrap gap-1.5">
                          {content.back.chips.map((chip) => (
                            <li key={chip}>
                              <Badge variant="outline">{chip}</Badge>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-muted-foreground">이 카드에는 따로 붙는 근거가 없어요.</p>
                      )}
                      {content.back.note && <p className="text-xs/relaxed text-muted-foreground">{content.back.note}</p>}
                    </div>
                  ),
                },
              ]}
            />
          </div>
        )}
      </div>

      {(phase === "intro" || phase === "play") && canSkip && <div className="flex justify-center">{skip}</div>}
    </div>
  );
}
