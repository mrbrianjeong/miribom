"use client";

import { useState } from "react";
import { LockIcon } from "lucide-react";

import type { FortuneResult } from "@/components/fortune/types";
import { Progress } from "@/components/ui/progress";
import { DESTINY_UNLOCK, isLayerOpen, type DestinyLayerId } from "@/lib/quest/destiny";
import type { TarotId } from "@/lib/quest/types";
import { cn } from "@/lib/utils";

import { DestinyAltar } from "./destiny-altar";
import { GuardianCard } from "./guardian-card";
import { JourneyMap } from "./journey-map";
import { TarotBack } from "./tarot-art";
import { TrioSpread } from "./trio-spread";

export type DestinyTab = "guardian" | "trio" | "journey" | "altar";

const TABS: { id: DestinyTab; label: string }[] = [
  { id: "guardian", label: "수호 카드" },
  { id: "trio", label: "세 장 펼침" },
  { id: "journey", label: "월별 여정" },
  { id: "altar", label: "운명의 제단" },
];

type DestinyRevealProps = {
  result: FortuneResult;
  /** 지금까지 모은 타로 카드. 엔진과 저장소에 기대지 않고 props로만 받는다. */
  ownedCards: TarotId[];
  initialTab?: DestinyTab;
  /** 제단의 두루마리가 펼쳐진 순간. */
  onAltarComplete?: () => void;
  className?: string;
};

/**
 * 운명 층. 카드가 0장이어도 일반 풀이는 따로 항상 열려 있고, 여기서는 모은 카드 수에 따라
 * 수호 카드(항상) → 세 장 펼침(3장) → 월별 여정(8장) → 운명의 제단(22장) 순으로 열린다.
 */
export function DestinyReveal({ result, ownedCards, initialTab = "guardian", onAltarComplete, className }: DestinyRevealProps) {
  const collected = new Set(ownedCards).size;
  const [tab, setTab] = useState<DestinyTab>(initialTab);
  const layer = tab === "guardian" ? null : (tab as DestinyLayerId);
  const locked = layer !== null && !isLayerOpen(layer, collected);

  return (
    <div className={cn("flex h-full min-h-0 flex-1 flex-col gap-2", className)}>
      <div className="flex shrink-0 items-center gap-2">
        <Progress value={(collected / DESTINY_UNLOCK.altar) * 100} aria-label="모은 카드" className="flex-1 gap-0" />
        <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">모은 카드 {collected}/{DESTINY_UNLOCK.altar}</span>
      </div>
      <div
        role="tablist"
        aria-label="운명 층"
        className="grid shrink-0 grid-cols-4 gap-1 rounded-xl bg-village-panel p-1"
        onKeyDown={(e) => {
          const i = TABS.findIndex((t) => t.id === tab);
          const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
          if (n === null) return;
          e.preventDefault();
          const t = TABS[(n + TABS.length) % TABS.length];
          setTab(t.id);
          requestAnimationFrame(() => document.getElementById(`destiny-tab-${t.id}`)?.focus());
        }}
      >
        {TABS.map((t) => {
          const l = t.id === "guardian" ? null : (t.id as DestinyLayerId);
          const isLocked = l !== null && !isLayerOpen(l, collected);
          return (
            <button
              key={t.id}
              id={`destiny-tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              aria-controls="destiny-panel"
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1 rounded-lg px-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-village-plum max-sm:text-[0.6875rem]",
                tab === t.id ? "bg-village-plum text-white" : "text-foreground/80 hover:bg-village-panel-soft",
              )}
            >
              {isLocked && <LockIcon className="size-3 shrink-0" aria-label="잠김" />}
              {t.label}
            </button>
          );
        })}
      </div>
      <div id="destiny-panel" role="tabpanel" aria-labelledby={`destiny-tab-${tab}`} className="flex min-h-0 flex-1 flex-col">
        {tab === "guardian" && <GuardianCard result={result} ownedCards={ownedCards} />}
        {tab === "trio" && !locked && <TrioSpread result={result} />}
        {tab === "journey" && !locked && <JourneyMap result={result} />}
        {tab === "altar" && <DestinyAltar result={result} ownedCards={ownedCards} onComplete={onAltarComplete} />}
        {locked && layer !== "altar" && <LockedLayer layer={layer} collected={collected} />}
      </div>
    </div>
  );
}

const LAYER_TEXT: Record<Exclude<DestinyLayerId, "altar">, { title: string; what: string }> = {
  trio: { title: "세 장 펼침", what: "지난 흐름, 지금, 다가오는 흐름을 카드 세 장으로 읽어 줘요." },
  journey: { title: "월별 여정", what: "열두 달을 길과 징검다리, 별자리로 이어 걸으며 달마다 카드를 만나요." },
};

function LockedLayer({ layer, collected }: { layer: Exclude<DestinyLayerId, "altar">; collected: number }) {
  const need = DESTINY_UNLOCK[layer];
  const { title, what } = LAYER_TEXT[layer];
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-2xl bg-village-panel p-4 text-center">
      <div className="flex items-end gap-2" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className={cn("w-14 opacity-80 sm:w-20", i === 1 && "-translate-y-2")}>
            <TarotBack />
          </div>
        ))}
      </div>
      <p className="font-heading text-base font-semibold text-foreground">{title}은 카드 {need}장부터 열려요</p>
      <p className="text-sm leading-snug text-foreground/80">{what}</p>
      <p className="text-xs text-muted-foreground">지금 {collected}장 · {Math.max(0, need - collected)}장 더 모으면 열려요. 일반 풀이는 카드와 상관없이 언제나 볼 수 있어요.</p>
    </div>
  );
}
