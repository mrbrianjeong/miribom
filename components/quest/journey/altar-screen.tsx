"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import type { FortuneResult } from "@/components/fortune/types";
import { DestinyAltar } from "@/components/quest/destiny/destiny-altar";
import { buttonVariants } from "@/components/ui/button";

import { useQuestProgress } from "./use-journey";

/**
 * Final reveal. The destiny workstream's altar decides what the owned cards open, and the
 * general reading stays one tap away whatever the card count.
 */
export function AltarScreen({ result }: { result: FortuneResult }) {
  const { progress } = useQuestProgress();
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2">
        <header className="flex shrink-0 items-center gap-2">
          <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" }) + " h-9"}>
            <ArrowLeftIcon data-icon="inline-start" />
            여정 지도
          </Link>
          <h1 className="font-heading text-lg font-semibold">운명의 제단</h1>
          <Link href="/fortune/result" className={buttonVariants({ variant: "outline", size: "sm" }) + " ml-auto h-9"}>
            풀이 보기
          </Link>
        </header>
        <DestinyAltar result={result} ownedCards={progress.cards} className="min-h-0 flex-1" />
      </div>
    </main>
  );
}
