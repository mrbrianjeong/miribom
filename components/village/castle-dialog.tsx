"use client";

import Link from "next/link";
import { CheckIcon, PencilLineIcon } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CASTLES } from "@/lib/game/world3d";

import type { FortuneResult } from "../fortune/types";
import { GAMES } from "../game/types";
import { buildCard } from "./village-cards";
import { type CardId, CARD_TAROT, GAME_OF_CARD, MAJOR_ARCANA, type VillageAccess, tarotSrc } from "./village-data";

type Props = {
  castleId: string | null;
  access: VillageAccess;
  result?: FortuneResult;
  collected: ReadonlySet<CardId>;
  inputHref: string;
  onOpenCard: (card: CardId) => void;
  onClose: () => void;
};

/** What you find after walking through a castle gate: its cards, each one a mini game. */
export function CastleDialog({ castleId, access, result, collected, inputHref, onOpenCard, onClose }: Props) {
  const castle = CASTLES.find((c) => c.id === castleId) ?? null;
  const ready = access === "ready" && result !== undefined;
  return (
    <Dialog open={castle !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-3 bg-linear-to-b from-village-panel to-village-panel-soft p-4 ring-2 ring-village-gold/70 sm:max-w-md">
        {castle && (
          <>
            <DialogHeader>
              <DialogTitle>🏰 {castle.name}</DialogTitle>
              <DialogDescription>{castle.blurb}</DialogDescription>
            </DialogHeader>
            {ready ? (
              <ul className="flex flex-col gap-2">
                {(castle.cards as CardId[]).map((card) => {
                  const got = collected.has(card);
                  const content = buildCard(card, result);
                  const game = GAMES[GAME_OF_CARD[card]];
                  return (
                    <li key={card}>
                      <button
                        type="button"
                        onClick={() => onOpenCard(card)}
                        className="flex min-h-16 w-full items-center gap-3 rounded-xl bg-white/80 p-2 text-left ring-1 ring-village-gold/60 transition active:scale-[0.98]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={got ? tarotSrc(CARD_TAROT[card]) : "/game/tarot/back.webp"}
                          alt={got ? `${content.title} 카드, ${MAJOR_ARCANA[CARD_TAROT[card]].ko}` : ""}
                          className="h-14 w-auto rounded shadow"
                        />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm font-semibold">{content.title}</span>
                          <span className="text-xs text-muted-foreground">
                            {game.emoji} {game.name}
                          </span>
                        </span>
                        <span className="flex items-center gap-1 text-xs font-semibold text-village-plum">
                          {got ? (
                            <>
                              <CheckIcon className="size-4" />풀이 보기
                            </>
                          ) : (
                            "게임 시작"
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm/relaxed break-keep">
                  {access === "guest" ? "로그인하면 이 성의 카드를 게임으로 받을 수 있어요." : "생년월일을 입력하면 이 성의 카드를 받을 수 있어요."}
                </p>
                <Link href={inputHref} className={buttonVariants({ size: "lg" }) + " h-11 text-base font-semibold"}>
                  <PencilLineIcon data-icon="inline-start" />
                  {access === "guest" ? "로그인하고 시작하기" : "생년월일 입력하기"}
                </Link>
              </div>
            )}
            <Button variant="ghost" onClick={onClose} className="h-11">
              들판으로 돌아가기
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
