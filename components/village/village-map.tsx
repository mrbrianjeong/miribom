"use client";

import { LockIcon, SparklesIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

import { BUILDINGS, type BuildingId, SOMI } from "./village-data";
import type { BuildingStatus } from "./village-scene";

/** Where each building sits on the town illustration, in % of the image. */
const PIN: Record<BuildingId, { x: number; y: number }> = {
  library: { x: 39, y: 47 },
  observatory: { x: 51.5, y: 27 },
  home: { x: 32, y: 24 },
  shop: { x: 67, y: 33 },
  atelier: { x: 79.5, y: 52 },
  cafe: { x: 15, y: 50 },
};

type VillageMapProps = {
  status: Record<BuildingId, BuildingStatus>;
  somiLine: string;
  hint: BuildingId | null;
  onSelect: (id: BuildingId) => void;
};

/** The town as an illustration with tappable building pins. */
export function VillageMap({ status, somiLine, hint, onSelect }: VillageMapProps) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 rounded-2xl bg-card p-2 pr-4 ring-1 ring-foreground/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SOMI.src} alt={SOMI.alt} draggable={false} className="size-12 shrink-0" />
        <p aria-live="polite" className="text-sm/relaxed">
          <span className="mr-1.5 font-medium">{SOMI.name}</span>
          {somiLine}
        </p>
      </div>

      <div ref={scroller} className="overflow-x-auto overscroll-x-contain rounded-3xl ring-1 ring-foreground/10">
        <div className="relative min-w-[760px] md:min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/game/scenes/town.webp"
            alt="벚꽃이 핀 언덕 위의 미리봄 마을. 도서관, 전망대, 공방, 카페 같은 건물이 보여요."
            draggable={false}
            className="block aspect-[1600/713] w-full select-none"
          />
          {BUILDINGS.map((b) => {
            const st = status[b.id];
            const done = st.collected === st.total;
            const label = st.locked
              ? `${b.name}, 카드 ${b.unlockCards}장을 모으면 열려요`
              : `${b.name}, ${b.topic}, 카드 ${st.collected}/${st.total}`;
            return (
              <button
                key={b.id}
                type="button"
                aria-label={label}
                onClick={() => onSelect(b.id)}
                style={{ left: `${PIN[b.id].x}%`, top: `${PIN[b.id].y}%` }}
                className={cn(
                  "absolute flex min-h-10 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-neutral-800 shadow-md ring-2 ring-white outline-none",
                  "transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-ring motion-reduce:transition-none",
                  hint === b.id && "motion-safe:animate-[village-pulse-ring_1.6s_ease-out_infinite]",
                  st.locked && "opacity-80",
                )}
              >
                {st.locked ? <LockIcon aria-hidden className="size-3.5" /> : hint === b.id ? <SparklesIcon aria-hidden className="size-3.5 text-primary" /> : null}
                <span className="whitespace-nowrap">{b.name}</span>
                <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", done ? "bg-primary text-primary-foreground" : "bg-neutral-100 text-neutral-600")}>
                  {st.collected}/{st.total}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">건물 이름을 누르면 안내 친구를 만날 수 있어요. 지도를 옆으로 밀어 볼 수도 있어요.</p>
    </div>
  );
}
