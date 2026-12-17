"use client";

import { LockIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { BuildingArt } from "./building-art";
import { BUILDINGS, type Building, type BuildingId, SOMI, SPRITE_BASE } from "./village-data";

export type BuildingStatus = {
  collected: number;
  total: number;
  locked: boolean;
};

type VillageSceneProps = {
  status: Record<BuildingId, BuildingStatus>;
  /** What 솜이 says in the plaza. */
  somiLine: string;
  /** Building the visitor is nudged towards (pulsing ring). */
  hint: BuildingId | null;
  onSelect: (id: BuildingId) => void;
};

function Sprite({ file, className, alt = "" }: { file: string; className?: string; alt?: string }) {
  // Tiny pre-sized webp sprites; next/image optimisation would add nothing.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={file.startsWith("/") ? file : `${SPRITE_BASE}/${file}`} alt={alt} draggable={false} className={cn("select-none", className)} />;
}

function BuildingButton({
  building,
  status,
  hinted,
  onSelect,
}: {
  building: Building;
  status: BuildingStatus;
  hinted: boolean;
  onSelect: (id: BuildingId) => void;
}) {
  const done = status.collected === status.total;
  const label = status.locked
    ? `${building.name}, 카드 ${building.unlockCards}장을 모으면 열려요`
    : `${building.name}, ${building.topic}, 카드 ${status.collected}/${status.total}`;

  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => onSelect(building.id)}
      style={
        {
          "--mx": `${building.phone.x}%`,
          "--my": `${building.phone.y}%`,
          "--x": `${building.pc.x}%`,
          "--y": `${building.pc.y}%`,
        } as React.CSSProperties
      }
      className={cn(
        "group absolute top-(--my) left-(--mx) flex w-[30%] max-w-40 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-2xl p-1 outline-none md:top-(--y) md:left-(--x) md:w-[17%] md:max-w-36",
        "focus-visible:ring-2 focus-visible:ring-ring/60",
        status.locked && "opacity-70 saturate-50",
      )}
    >
      <span
        className={cn(
          "relative block w-full rounded-2xl transition-transform motion-safe:group-hover:-translate-y-1 motion-safe:group-active:scale-95",
          hinted && "motion-safe:animate-[village-pulse-ring_1.6s_ease-out_infinite]",
        )}
      >
        <BuildingArt id={building.id} />
        {status.locked && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-7 items-center justify-center rounded-full bg-background/90 shadow-sm">
              <LockIcon aria-hidden className="size-3.5" />
            </span>
          </span>
        )}
      </span>
      <span className="flex w-max items-center gap-1 rounded-full bg-card/95 px-2 py-0.5 text-[0.6875rem] font-medium shadow-sm ring-1 ring-foreground/10">
        <span className="whitespace-nowrap">{building.name}</span>
        {!status.locked && (
          <span
            aria-hidden
            className={cn("shrink-0 tabular-nums", done ? "text-primary" : "text-muted-foreground")}
          >
            {done ? "✓" : `${status.collected}/${status.total}`}
          </span>
        )}
      </span>
    </button>
  );
}

/** Plaza lines from the centre to each building. Two coordinate sets: phone and PC. */
function Roads() {
  const common = "stroke-village-path";
  return (
    <>
      <svg aria-hidden className="absolute inset-0 size-full md:hidden">
        {BUILDINGS.map((b) => (
          <line key={b.id} x1="50%" y1="52%" x2={`${b.phone.x}%`} y2={`${b.phone.y}%`} strokeWidth="16" strokeLinecap="round" className={common} />
        ))}
      </svg>
      <svg aria-hidden className="absolute inset-0 hidden size-full md:block">
        {BUILDINGS.map((b) => (
          <line key={b.id} x1="50%" y1="52%" x2={`${b.pc.x}%`} y2={`${b.pc.y}%`} strokeWidth="22" strokeLinecap="round" className={common} />
        ))}
      </svg>
    </>
  );
}

export function VillageScene({ status, somiLine, hint, onSelect }: VillageSceneProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 rounded-2xl bg-card p-2 pr-4 ring-1 ring-foreground/10">
        <Sprite file={SOMI.src} alt={SOMI.alt} className="size-12 shrink-0" />
        <p aria-live="polite" className="text-sm/relaxed">
          <span className="mr-1.5 font-medium">{SOMI.name}</span>
          {somiLine}
        </p>
      </div>
      <div className="relative mx-auto aspect-[10/14] w-full max-w-3xl overflow-hidden rounded-3xl bg-[linear-gradient(to_bottom,var(--village-sky),var(--village-grass)_16%)] ring-1 ring-foreground/10 md:aspect-[16/10]">
      <Roads />

      {/* Plaza */}
      <div aria-hidden className="absolute top-[52%] left-1/2 aspect-square w-[40%] max-w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-village-path ring-8 ring-village-path/50" />
      <Sprite file="fountain.webp" className="pointer-events-none absolute top-[57%] left-1/2 w-[16%] max-w-24 -translate-x-1/2 md:w-[12%]" />

      {/* Decorations */}
      <Sprite file="tree.webp" className="pointer-events-none absolute top-[46%] left-[3%] w-[16%] max-w-24" />
      <Sprite file="tree.webp" className="pointer-events-none absolute top-[48%] right-[3%] w-[14%] max-w-20 -scale-x-100" />
      <Sprite file="lamp.webp" className="pointer-events-none absolute top-[40%] left-[36%] hidden w-[4%] md:block" />
      <Sprite file="lamp.webp" className="pointer-events-none absolute top-[40%] right-[36%] hidden w-[4%] md:block" />
      <Sprite file="planter.webp" className="pointer-events-none absolute top-[2%] left-[4%] w-[14%] max-w-24" />
      <Sprite file="bookshelf.webp" className="pointer-events-none absolute top-[2%] right-[5%] hidden w-[7%] md:block" />
      <Sprite file="telescope.webp" className="pointer-events-none absolute top-[84%] left-[3%] hidden w-[8%] md:block" />

      {/* 솜이 stands in the plaza; what 솜이 says is in the strip above the map. */}
      <Sprite
        file={SOMI.src}
        className="pointer-events-none absolute top-[36%] left-1/2 w-[19%] max-w-20 -translate-x-1/2 md:w-[11%] motion-safe:animate-[village-bob_3s_ease-in-out_infinite]"
      />

      {BUILDINGS.map((building) => (
        <BuildingButton
          key={building.id}
          building={building}
          status={status[building.id]}
          hinted={hint === building.id}
          onSelect={onSelect}
        />
      ))}
      </div>
    </div>
  );
}
