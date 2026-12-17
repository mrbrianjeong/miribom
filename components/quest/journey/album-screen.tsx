"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { TAROT_IDS } from "@/lib/quest/types";

import { hasCard } from "@/lib/quest/progress";

import { TOTAL_CARDS } from "./journey-model";
import { tarotInfo } from "./tarot-info";
import { useQuestProgress } from "./use-journey";

/** 도감: all 22 cards on one screen, the ones not found yet shown as a card back. */
export function AlbumScreen() {
  const { progress } = useQuestProgress();
  const count = progress.cards.length;

  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2">
        <header className="flex shrink-0 items-center gap-2">
          <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" }) + " h-9"}>
            <ArrowLeftIcon data-icon="inline-start" />
            여정 지도
          </Link>
          <h1 className="font-heading text-lg font-semibold">타로 도감</h1>
          <span className="ml-auto text-sm text-muted-foreground">
            {count}/{TOTAL_CARDS}장
          </span>
        </header>
        <Progress value={Math.round((count / TOTAL_CARDS) * 100)} aria-label="모은 타로 카드" className="shrink-0" />
        <ul className="grid min-h-0 flex-1 grid-cols-6 content-start gap-1.5 overflow-y-auto rounded-2xl bg-village-panel p-2 ring-2 ring-village-gold/70 md:grid-cols-11" aria-label="타로 카드 22장">
          {TAROT_IDS.map((id) => {
            const card = tarotInfo(id);
            const got = hasCard(progress, id);
            return (
              <li key={id} className="flex flex-col items-center gap-0.5">
                <div className={cn("relative aspect-3/4 w-full overflow-hidden rounded-md ring-1", got ? "ring-village-gold" : "bg-muted ring-border")}>
                  {got ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={card.src} alt={`${card.ko} 카드`} className="size-full object-contain" />
                  ) : (
                    <span aria-label="아직 못 찾은 카드" className="flex size-full items-center justify-center text-xs text-muted-foreground">
                      ?
                    </span>
                  )}
                </div>
                <span className="w-full truncate text-center text-[0.625rem] text-muted-foreground">{got ? card.ko : `No.${card.no}`}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
