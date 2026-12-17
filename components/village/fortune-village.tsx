"use client";

import { useMemo, useRef, useState } from "react";

import { ScrollTextIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";

import { EntertainmentNotice, FortuneResultView } from "../fortune/fortune-result-view";
import { PremiumPanel, type PremiumConfig } from "../premium/premium-panel";
import type { FortuneHistoryItem, FortuneResult, SaveStatus } from "../fortune/types";
import { BuildingRoom, type VillageAccess } from "./building-room";
import { VillageHud } from "./village-hud";
import { type BuildingStatus } from "./village-scene";
import { VillageMap } from "./village-map";
import { ALL_CARDS, BUILDING_BY_ID, BUILDING_TAROT, BUILDINGS, type BuildingId, CARD_TAROT } from "./village-data";
import { signatureOf, useCollection } from "./village-progress";

type FortuneVillageProps = {
  access: VillageAccess;
  result?: FortuneResult;
  save?: SaveStatus;
  /** localStorage key for card progress. null keeps progress in memory (acquaintance results). */
  storageKey?: string | null;
  history?: FortuneHistoryItem[];
  /** Where to enter or change the birth info. */
  inputHref?: string;
  saveRetryHref?: string;
  /** Result shown in place on the input page: "다시 입력" returns to the form. */
  onRestart?: () => void;
  /** Premium reading button. Omitted for guests and when no result is shown. */
  premium?: PremiumConfig;
  /** "list" opens the full result first (right after a calculation); the village is one tap away. */
  initialView?: "village" | "list";
  /** Extra content under the map (guests see the how-to here). */
  children?: React.ReactNode;
};

function somiLineFor(access: VillageAccess, collected: number, total: number, name: string): string {
  if (access === "guest") return "메에~ 미리봄 마을에 어서 와요! 건물을 눌러 볼까요?";
  if (access === "needs-input") return "메에~ 먼저 생년월일을 알려 주면 건물이 열려요!";
  if (collected === 0) return `${name}님, 도서관부터 가 봐요. 메에~`;
  if (collected >= total) return "모든 카드를 모았어요! 메에~";
  return `카드를 ${collected}장 모았어요. 계속 둘러봐요!`;
}

export function FortuneVillage({
  access,
  result,
  save = "saved",
  storageKey = null,
  history,
  inputHref = "/fortune",
  saveRetryHref,
  onRestart,
  premium,
  initialView = "village",
  children,
}: FortuneVillageProps) {
  const [selected, setSelected] = useState<BuildingId | null>(null);
  const [sheetDrag, setSheetDrag] = useState(0);
  const dragStart = useRef<number | null>(null);
  const [view, setView] = useState<"village" | "list">(initialView);
  const [remaining, setRemaining] = useState<number | null>(premium?.credits?.remaining ?? null);

  const signature = useMemo(
    () => signatureOf(result ? result.natal.pillars.map((p) => `${p.stem.char}${p.branch.char}`).join("") : ""),
    [result],
  );
  const { collected, collect } = useCollection(access === "ready" ? storageKey : null, signature);

  const total = ALL_CARDS.length;
  const ready = access === "ready" && result !== undefined;
  const collectedCount = ready ? collected.size : 0;
  const name = result?.subject.name ?? "";

  const status = useMemo(() => {
    const map = {} as Record<BuildingId, BuildingStatus>;
    for (const b of BUILDINGS) {
      const got = b.cards.filter((c) => collected.has(c)).length;
      map[b.id] = {
        collected: ready ? got : 0,
        total: b.cards.length,
        locked: ready && collectedCount < b.unlockCards,
      };
    }
    return map;
  }, [collected, collectedCount, ready]);

  const completed = useMemo(
    () => new Set(BUILDINGS.filter((b) => ready && b.cards.every((c) => collected.has(c))).map((b) => b.id)),
    [collected, ready],
  );

  const tarot = useMemo(() => {
    const open = new Set<number>();
    for (const c of collected) open.add(CARD_TAROT[c]);
    for (const id of completed) for (const n of BUILDING_TAROT[id]) open.add(n);
    return open;
  }, [collected, completed]);

  const panelCredits = premium?.credits && remaining !== null ? { granted: premium.credits.granted, remaining } : null;
  // Result screen: the premium reading is right there under the free one.
  const premiumPanel =
    premium && access === "ready" && result ? (
      <PremiumPanel source={premium.source} credits={panelCredits} onRemainingChange={setRemaining} result={result} />
    ) : null;
  // Village home: a short card that leads to it.
  const homePremium =
    premium && access === "ready" && result ? (
      <PremiumPanel
        source={premium.source}
        credits={panelCredits}
        onRemainingChange={setRemaining}
        onOpen={() => {
          setView("list");
          window.setTimeout(() => document.getElementById("premium")?.scrollIntoView?.({ block: "start" }), 60);
        }}
      />
    ) : null;

  if (view === "list" && result) {
    return (
      <FortuneResultView
        state={{ status: "ready", result, save }}
        inputHref={inputHref}
        saveRetryHref={saveRetryHref}
        onRestart={onRestart}
        premiumSlot={premiumPanel}
        onBack={() => {
          setView("village");
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  const dayElement =
    result?.natal.pillars.find((p) => p.position === "일")?.stem.element ?? null;
  const hint: BuildingId | null = ready && collectedCount === 0 ? "library" : null;
  const room = selected ? BUILDING_BY_ID[selected] : null;

  return (
    <main className="flex flex-1 justify-center px-4 py-6 md:py-10">
      <div className="flex w-full max-w-3xl flex-col gap-4 md:max-w-5xl">
        <VillageMap
          title={ready ? `${name}님의 미리봄 마을` : "미리봄 마을"}
          badge="2027 정미년 · 재미로 보는 운세"
          status={status}
          somiLine={somiLineFor(access, collectedCount, total, name)}
          hint={hint}
          onSelect={setSelected}
        />

        {ready && (
          <Button
            size="lg"
            onClick={() => {
              setView("list");
              window.scrollTo({ top: 0 });
            }}
            className="h-12 w-full text-base font-semibold"
          >
            <ScrollTextIcon data-icon="inline-start" />
            내 사주 결과 보기
          </Button>
        )}

        <VillageHud
          collected={collectedCount}
          total={total}
          completed={completed}
          dayElement={ready ? dayElement : null}
          disabled={!ready}
          tarot={tarot}
        />

        {homePremium}
        {children}
        <EntertainmentNotice />
      </div>

      <Dialog open={room !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent
          showCloseButton={false}
          style={{ transform: sheetDrag ? `translateY(${sheetDrag}px)` : undefined, transition: sheetDrag ? "none" : undefined }}
          className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden bg-linear-to-b from-village-panel to-village-panel-soft p-0 ring-2 ring-village-gold/70 max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-2xl"
        >
          {/* The grip and the close button stay put while the room scrolls under them. Pull the grip down to close. */}
          <div
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest("button")) return;
              dragStart.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (dragStart.current !== null) setSheetDrag(Math.max(0, e.clientY - dragStart.current));
            }}
            onPointerUp={() => {
              const close = sheetDrag > 80;
              dragStart.current = null;
              setSheetDrag(0);
              if (close) setSelected(null);
            }}
            onPointerCancel={() => {
              dragStart.current = null;
              setSheetDrag(0);
            }}
            className="relative flex h-11 shrink-0 touch-none items-center justify-center sm:h-10"
          >
            <span aria-hidden className="h-1.5 w-12 rounded-full bg-village-gold/70 sm:hidden" />
            <DialogClose render={<Button variant="ghost" size="icon" className="absolute top-1 right-2 size-10" />}>
              <XIcon />
              <span className="sr-only">Close</span>
            </DialogClose>
          </div>
          <div key={selected} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-6">

          {room && (
            <BuildingRoom
              building={room}
              access={access}
              name={name}
              result={result ?? null}
              collected={collected}
              missingToUnlock={Math.max(0, room.unlockCards - collectedCount)}
              onCollect={collect}
              save={save}
              saveRetryHref={saveRetryHref}
              history={history}
              inputHref={inputHref}
              onRestart={onRestart}
              onShowList={() => {
                setSelected(null);
                setView("list");
                window.scrollTo({ top: 0 });
              }}
            />
          )}
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
