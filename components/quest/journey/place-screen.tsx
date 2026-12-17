"use client";

import Link from "next/link";
import { ArrowLeftIcon, CheckIcon, LockIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import type { MissionDef, PlaceId } from "@/lib/quest/types";

import { hasCard, missionsOf, STOP_BY_PLACE, stopIndex } from "./journey-model";
import { tarotInfo } from "./tarot-info";
import { useMissions, useQuestProgress } from "./use-journey";

/** A place with its missions: castle floors, the rooftop, the harbor or the mine. */
export function PlaceScreen({ place }: { place: PlaceId }) {
  const stop = STOP_BY_PLACE[place];
  const { loading, missions } = useMissions();
  const { progress } = useQuestProgress();
  const list = missionsOf(place, missions);
  const reached = stopIndex(progress.place) >= stopIndex(place);

  function openState(m: MissionDef): "done" | "open" | "locked" {
    if (hasCard(progress, m.award)) return "done";
    if (!reached) return "locked";
    if (place === "castle" && m.floor && m.floor > progress.floor) return "locked";
    return "open";
  }

  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2">
        <header className="flex shrink-0 items-center gap-2">
          <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" }) + " h-9"}>
            <ArrowLeftIcon data-icon="inline-start" />
            여정 지도
          </Link>
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate font-heading text-lg font-semibold">{stop.label}</h1>
            <p className="truncate text-xs text-muted-foreground">{stop.blurb}</p>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl bg-village-panel p-2 ring-2 ring-village-gold/70">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <Spinner />
            </div>
          ) : list.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">이곳의 미션은 아직 준비 중이에요.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-2 md:grid-cols-3" aria-label={`${stop.label} 미션`}>
              {list.map((m) => {
                const state = openState(m);
                const card = tarotInfo(m.award);
                const body = (
                  <>
                    <span className="flex items-center justify-between gap-1 text-[0.6875rem] text-muted-foreground">
                      {m.floor ? `${m.floor}층` : stop.label}
                      {state === "done" ? <CheckIcon aria-hidden className="size-3.5 text-primary" /> : state === "locked" ? <LockIcon aria-hidden className="size-3.5" /> : null}
                    </span>
                    <span className="text-sm font-semibold">{m.title}</span>
                    <span className="line-clamp-2 text-xs text-muted-foreground">{m.brief}</span>
                    <span className="text-[0.6875rem]">{state === "done" ? `${card.ko} 카드 받음` : "카드 1장"}</span>
                  </>
                );
                const cls = "flex min-h-24 flex-col gap-0.5 rounded-xl bg-card p-2.5 text-left ring-1 ring-border";
                return (
                  <li key={m.id}>
                    {state === "locked" ? (
                      <div aria-disabled className={cn(cls, "opacity-60")}>
                        {body}
                      </div>
                    ) : (
                      <Link href={`/journey/mission/${m.id}`} className={cn(cls, "hover:ring-village-gold focus-visible:outline-2 focus-visible:outline-ring", state === "done" && "bg-muted/40")}>
                        {body}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
