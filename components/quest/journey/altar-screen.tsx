"use client";

import { useEffect, useState, type ComponentType } from "react";
import Link from "next/link";
import { ArrowLeftIcon, ScrollTextIcon } from "lucide-react";

import type { FortuneResult } from "@/components/fortune/types";
import { buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

import type { DestinyAltarProps } from "@quest-optional/destiny-altar";

import { hasCard, TOTAL_CARDS } from "./journey-model";
import { tarotInfo } from "./tarot-info";
import { useQuestProgress } from "./use-journey";

const loadAltar = () => import("@quest-optional/destiny-altar") as Promise<AltarModule>;

type AltarModule = { DestinyAltar?: ComponentType<DestinyAltarProps> | null; default?: ComponentType<DestinyAltarProps> | null };

/** Final reveal. Uses the destiny workstream's component when it exists, otherwise a plain stand-in. */
export function AltarScreen({ result }: { result: FortuneResult }) {
  const { progress } = useQuestProgress();
  const [Altar, setAltar] = useState<ComponentType<DestinyAltarProps> | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    loadAltar()
      .then((m) => alive && setAltar(() => m.DestinyAltar ?? m.default ?? null))
      .catch(() => alive && setAltar(null));
    return () => {
      alive = false;
    };
  }, []);

  if (Altar === undefined) {
    return (
      <main className="flex min-h-0 flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }
  if (Altar) {
    return (
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">운명의 제단</h1>
        <Altar result={result} cards={progress.cards} />
      </main>
    );
  }

  const full = progress.cards.length >= TOTAL_CARDS;
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2">
        <header className="flex shrink-0 items-center gap-2">
          <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" }) + " h-9"}>
            <ArrowLeftIcon data-icon="inline-start" />
            여정 지도
          </Link>
          <h1 className="font-heading text-lg font-semibold">운명의 제단</h1>
        </header>
        <section className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-2xl bg-village-panel p-4 text-center ring-2 ring-village-gold/70">
          <p className="text-base font-medium">
            모은 카드 {progress.cards.length}/{TOTAL_CARDS}장
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {full ? "22장을 모두 모았어요. 운명 공개 연출은 곧 열려요." : "카드를 더 모을수록 운명 펼침이 풍부해져요. 지금 풀이는 언제든 볼 수 있어요."}
          </p>
          <ul className="flex max-h-32 flex-wrap justify-center gap-1 overflow-y-auto" aria-label="모은 카드">
            {progress.cards.filter((c) => hasCard(progress, c)).map((c) => (
              <li key={c} className="rounded-full bg-card px-2 py-0.5 text-xs ring-1 ring-village-gold/60">
                {tarotInfo(c).ko}
              </li>
            ))}
          </ul>
          <Link href="/fortune/result" className={buttonVariants({ size: "lg" }) + " h-11"}>
            <ScrollTextIcon data-icon="inline-start" />
            {result.subject.name}님의 풀이 보기
          </Link>
        </section>
      </div>
    </main>
  );
}
