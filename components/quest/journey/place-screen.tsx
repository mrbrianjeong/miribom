"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, CheckIcon, FootprintsIcon, ListIcon, LockIcon } from "lucide-react";

import { useReducedMotion } from "@/components/game/use-reduced-motion";

import { buttonVariants } from "@/components/ui/button";
import { FLOOR_LABEL, highestUnlockedFloor, isFloorCleared, isFloorUnlocked, isPlaceUnlocked, missionsAt, type MissionMeta } from "@/lib/quest/places";
import { hasCard, setPlace } from "@/lib/quest/progress";
import type { FloorId, PlaceId } from "@/lib/quest/types";
import { cn } from "@/lib/utils";

import { STOP_BY_PLACE } from "./journey-model";
import { tarotInfo } from "./tarot-info";
import { useQuestProgress } from "./use-journey";

// three.js loads only when the castle is opened; the other places never pay for it.
const CastleWalk = dynamic(() => import("@/components/game/castle-walk").then((m) => m.CastleWalk), {
  ssr: false,
  loading: () => <p className="grid size-full place-items-center text-sm text-muted-foreground">성문을 여는 중…</p>,
});

/** A place with its missions: castle floors, the rooftop, the harbor or the mine. Bonus missions are marked "보너스". */
export function PlaceScreen({ place }: { place: PlaceId }) {
  const stop = STOP_BY_PLACE[place];
  const router = useRouter();
  const { progress, settings, ready, update } = useQuestProgress();
  const osReduced = useReducedMotion();
  const [listMode, setListMode] = useState(false);
  const owned = progress.cards;
  const list = missionsAt(place);
  const placeOpen = isPlaceUnlocked(place, owned);

  // The castle is walked in first person; the list stays as the fallback (no WebGL, or by choice).
  const walking = place === "castle" && placeOpen && !listMode && ready;
  const floor = Math.min(progress.floor, highestUnlockedFloor(owned)) as FloorId;
  const locked = useMemo(() => {
    const s = new Set<string>();
    if (!isFloorCleared(floor, owned)) s.add("stairs-up");
    return s;
  }, [floor, owned]);
  const done = useMemo(() => new Set(missionsAt("castle", floor).filter((m) => hasCard(progress, m.award)).map((m) => `${m.optional ? "bonus" : "mission"}:${m.id}`)), [floor, progress]);

  function isOpen(m: MissionMeta): boolean {
    if (!placeOpen) return false;
    return place === "castle" && m.floor ? isFloorUnlocked(m.floor, owned) : true;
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
          {place === "castle" && placeOpen && (
            <button
              type="button"
              onClick={() => setListMode((v) => !v)}
              className={buttonVariants({ variant: "outline", size: "sm" }) + " ml-auto h-9"}
            >
              {walking ? <ListIcon data-icon="inline-start" /> : <FootprintsIcon data-icon="inline-start" />}
              {walking ? "목록으로 보기" : "걸어 다니기"}
            </button>
          )}
        </header>
        {walking ? (
          <div className="relative min-h-0 flex-1">
            <CastleWalk
              floor={floor}
              locked={locked}
              done={done}
              reducedMotion={osReduced || settings.reducedMotion}
              onMission={(id) => router.push(`/journey/mission/${id}`)}
              onFloor={(f) => update((p) => setPlace(p, "castle", f))}
              onRoof={() => router.push("/journey/place/rooftop")}
              onNoGl={() => setListMode(true)}
            />
          </div>
        ) : place === "castle" && !ready ? (
          <div className="min-h-0 flex-1" />
        ) : (
        <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl bg-village-panel p-2 ring-2 ring-village-gold/70">
          {list.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">이곳의 미션은 아직 준비 중이에요.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-2 md:grid-cols-3" aria-label={`${stop.label} 미션`}>
              {list.map((m) => {
                const done = hasCard(progress, m.award);
                const open = isOpen(m);
                const card = tarotInfo(m.award);
                const body = (
                  <>
                    <span className="flex items-center justify-between gap-1 text-[0.6875rem] text-muted-foreground">
                      <span>
                        {m.floor ? `${m.floor}층 ${FLOOR_LABEL[m.floor]}` : stop.label}
                        {m.optional && " · 보너스"}
                      </span>
                      {done ? <CheckIcon aria-hidden className="size-3.5 text-primary" /> : !open ? <LockIcon aria-hidden className="size-3.5" /> : null}
                    </span>
                    <span className="text-sm font-semibold">{m.title}</span>
                    <span className="line-clamp-2 text-xs text-muted-foreground">{m.brief}</span>
                    <span className="text-[0.6875rem]">{done ? `${card.ko} 카드 받음` : "카드 1장"}</span>
                  </>
                );
                const cls = "flex min-h-24 flex-col gap-0.5 rounded-xl bg-card p-2.5 text-left ring-1 ring-border";
                return (
                  <li key={m.id}>
                    {!open ? (
                      <div aria-disabled className={cn(cls, "opacity-60")}>
                        {body}
                      </div>
                    ) : (
                      <Link href={`/journey/mission/${m.id}`} className={cn(cls, "hover:ring-village-gold focus-visible:outline-2 focus-visible:outline-ring", done && "bg-muted/40")}>
                        {body}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        )}
      </div>
    </main>
  );
}

