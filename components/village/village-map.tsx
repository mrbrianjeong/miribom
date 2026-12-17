"use client";

import { LockIcon, SparklesIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { GUIDES } from "./guides";
import { Petals, PaperBoats, PaperPlane, Twinkles } from "./map-motion";
import { BUILDINGS, type BuildingId, SOMI } from "./village-data";
import type { BuildingStatus } from "./village-scene";

/**
 * Pin centres in % of the town picture. Each one sits on the picture's own English
 * caption so the Korean pin covers it.
 */
export const PIN: Record<BuildingId, { x: number; y: number }> = {
  library: { x: 38.9, y: 43.3 },
  observatory: { x: 59.2, y: 21.3 },
  home: { x: 33.2, y: 19.9 },
  shop: { x: 69.7, y: 16.7 },
  atelier: { x: 78.6, y: 45.1 },
  cafe: { x: 17.8, y: 59.3 },
};

/** Flat captions that cover the remaining English labels. */
export const PLACES = [
  { label: "중앙 광장", x: 53.5, y: 51.8 },
  { label: "항구", x: 93.3, y: 65.2 },
  { label: "종이비행기", x: 93, y: 18 },
];

const PLAZA = { x: 50, y: 82 };
/** The walker stands a little below the pin it belongs to. */
const stand = (id: BuildingId) => ({ x: PIN[id].x, y: Math.min(PIN[id].y + 11, 92) });
const WALK_MS = 1300;

/** Mini scene shown on the way to each building (frames cut from the movement sheet). */
const TRAVEL: Record<BuildingId, { file: string; frames: number; caption: string }> = {
  library: { file: "walk", frames: 3, caption: "광장을 가로질러 가요" },
  cafe: { file: "ladder", frames: 3, caption: "사다리를 올라가요" },
  observatory: { file: "stairs", frames: 3, caption: "계단을 올라가요" },
  shop: { file: "elevator", frames: 3, caption: "유리 엘리베이터를 타요" },
  atelier: { file: "boat", frames: 4, caption: "배를 타고 건너가요" },
  home: { file: "plane", frames: 3, caption: "종이비행기를 타고 날아가요" },
};

type VillageMapProps = {
  /** Title plate over the picture's own logo. */
  title: string;
  badge: string;
  status: Record<BuildingId, BuildingStatus>;
  somiLine: string;
  hint: BuildingId | null;
  onSelect: (id: BuildingId) => void;
};

/** The town as an illustration with tappable building pins and a little walker. */
export function VillageMap({ title, badge, status, somiLine, hint, onSelect }: VillageMapProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [at, setAt] = useState<{ x: number; y: number }>(PLAZA);
  const [walking, setWalking] = useState(false);
  const [facingLeft, setFacingLeft] = useState(false);
  const [travel, setTravel] = useState<BuildingId | null>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const go = (id: BuildingId) => {
    if (walking) return;
    const to = stand(id);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAt(to);
      onSelect(id);
      return;
    }
    setFacingLeft(to.x < at.x);
    setTravel(id);
    setWalking(true);
    setAt(to);
    timer.current = setTimeout(() => {
      setWalking(false);
      setTravel(null);
      onSelect(id);
    }, WALK_MS);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl ring-1 ring-foreground/10">
      <div ref={scroller} className="overflow-x-auto overscroll-x-contain">
        <div className="relative min-w-[760px] md:min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/game/scenes/town.webp"
            alt="벚꽃이 핀 언덕 위의 미리봄 마을. 도서관, 전망대, 공방, 카페 같은 건물이 보여요."
            draggable={false}
            className="block aspect-[1600/675] w-full select-none"
          />

          <Petals />
          <Twinkles />
          <PaperPlane />
          <PaperBoats />

          {GUIDES.filter((g) => g.building !== "plaza" && g.building !== "home").map((g) => {
            const pin = PIN[g.building as BuildingId];
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={g.id}
                src={g.src}
                alt=""
                aria-hidden
                draggable={false}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                className="pointer-events-none absolute z-[4] size-8 -translate-x-1/2 -translate-y-[165%] rounded-full bg-white object-cover object-top shadow ring-2 ring-village-gold motion-safe:animate-[village-float_2.2s_ease-in-out_infinite]"
              />
            );
          })}

          {PLACES.map((p) => (
            <span
              key={p.label}
              aria-hidden
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              className="pointer-events-none absolute min-w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-2.5 py-1 text-center text-[11px] font-medium whitespace-nowrap text-neutral-700 shadow"
            >
              {p.label}
            </span>
          ))}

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
                onClick={() => go(b.id)}
                style={{ left: `${PIN[b.id].x}%`, top: `${PIN[b.id].y}%` }}
                className={cn(
                  "absolute flex min-h-10 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-neutral-800 shadow-md ring-2 ring-village-gold outline-none",
                  "transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-ring motion-reduce:transition-none",
                  hint === b.id ? "motion-safe:animate-[village-pulse-ring_1.6s_ease-out_infinite]" : "motion-safe:animate-[village-float_3s_ease-in-out_infinite]",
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

          <span
            aria-hidden
            style={{ left: `${at.x}%`, top: `${at.y}%`, transitionDuration: `${WALK_MS}ms` }}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full transition-[left,top] ease-linear motion-reduce:transition-none"
          >
            <span
              style={{ backgroundImage: "url(/game/guides/walk.webp)", backgroundSize: "300% 100%", transform: facingLeft ? "scaleX(-1)" : undefined }}
              className={cn(
                "block h-[66px] w-[42px] rounded-2xl bg-white bg-no-repeat shadow-md ring-2 ring-village-gold",
                walking && "motion-safe:animate-[village-walk_0.45s_steps(3,jump-none)_infinite]",
              )}
            />
          </span>
        </div>
      </div>

      {travel && (
        <div role="status" className="pointer-events-none absolute top-1/2 left-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 motion-safe:animate-[village-pop_0.25s_ease-out]">
          <span
            aria-hidden
            style={{
              backgroundImage: `url(/game/travel/${TRAVEL[travel].file}.webp)`,
              backgroundSize: `${TRAVEL[travel].frames * 100}% 100%`,
              animation: `village-walk ${WALK_MS}ms steps(${TRAVEL[travel].frames}, jump-none) forwards`,
            }}
            className="block h-[118px] w-[170px] rounded-2xl bg-white bg-no-repeat shadow-lg ring-2 ring-village-gold"
          />
          <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-neutral-800 shadow ring-1 ring-village-gold/70">{TRAVEL[travel].caption}</span>
        </div>
      )}

      <div className="pointer-events-none absolute top-2 left-2 flex max-w-[78%] min-w-40 flex-col gap-1 rounded-2xl bg-white/90 px-3 py-2 md:min-h-[34%] md:min-w-[22%] shadow-md ring-2 ring-village-gold/80 md:top-3 md:left-3">
        <span className="w-fit rounded-full bg-village-plum px-2 py-0.5 text-[10px] font-semibold text-white max-sm:hidden">{badge}</span>
        <h1 className="font-heading text-base font-semibold tracking-tight text-balance text-neutral-900 md:text-xl">{title}</h1>
        <p className="text-[11px] text-neutral-600 max-sm:hidden">건물을 눌러 카드를 모아 보세요</p>
      </div>

      <div className="absolute inset-x-2 bottom-2 flex items-center gap-2 rounded-2xl bg-white/90 p-1.5 pr-3 shadow-md ring-2 ring-village-gold/80 md:inset-x-auto md:right-3 md:bottom-3 md:max-w-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SOMI.src} alt={SOMI.alt} draggable={false} className="size-9 shrink-0" />
        <p aria-live="polite" className="text-xs/snug text-neutral-800">
          <span className="mr-1 font-semibold">{SOMI.name}</span>
          {somiLine}
        </p>
      </div>
    </div>
  );
}
