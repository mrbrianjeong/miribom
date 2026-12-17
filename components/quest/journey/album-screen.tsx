"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { TarotAlbum } from "@/components/quest/destiny/tarot-album";
import { buttonVariants } from "@/components/ui/button";

import { useQuestProgress } from "./use-journey";

/** 도감: the destiny workstream's album (8 cards a page, card detail), fed with the saved cards. */
export function AlbumScreen() {
  const { progress } = useQuestProgress();
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2">
        <header className="flex shrink-0 items-center gap-2">
          <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" }) + " h-9"}>
            <ArrowLeftIcon data-icon="inline-start" />
            여정 지도
          </Link>
          <h1 className="font-heading text-lg font-semibold">타로 도감</h1>
        </header>
        <TarotAlbum ownedCards={progress.cards} className="min-h-0 flex-1" />
      </div>
    </main>
  );
}
