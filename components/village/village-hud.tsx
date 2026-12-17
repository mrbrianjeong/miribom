import { AwardIcon, CoffeeIcon, CoinsIcon, HomeIcon, PaletteIcon, StarIcon, type LucideIcon } from "lucide-react";

import { Progress, ProgressLabel } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { Element } from "@/lib/saju/knowledge/core";

import { TarotAlbum } from "./tarot-album";
import { type BuildingId, SPRITE_BASE } from "./village-data";

const GEM_FILE: Record<Element, string> = {
  목: "gem_wood.webp",
  화: "gem_fire.webp",
  토: "gem_earth.webp",
  금: "gem_metal.webp",
  수: "gem_water.webp",
};

type Slot = { id: BuildingId; label: string; icon?: LucideIcon; gem?: Element };

/** Decorative rewards, one per building. They never feed back into the fortune values. */
function slotsFor(dayElement: Element | null): Slot[] {
  return [
    dayElement
      ? { id: "library", label: `${dayElement} 보석`, gem: dayElement }
      : { id: "library", label: "오행 보석", icon: StarIcon },
    { id: "shop", label: "행운 동전", icon: CoinsIcon },
    { id: "cafe", label: "인연 찻잔", icon: CoffeeIcon },
    { id: "observatory", label: "별빛", icon: StarIcon },
    { id: "atelier", label: "컬러 팔레트", icon: PaletteIcon },
    { id: "home", label: "집 열쇠", icon: HomeIcon },
  ];
}

type VillageHudProps = {
  collected: number;
  total: number;
  /** Buildings whose cards are all collected. */
  completed: ReadonlySet<BuildingId>;
  dayElement: Element | null;
  disabled: boolean;
  /** Major arcana numbers that are open in the tarot album. */
  tarot: ReadonlySet<number>;
};

export function VillageHud({ collected, total, completed, dayElement, disabled, tarot }: VillageHudProps) {
  const percent = total === 0 ? 0 : Math.round((collected / total) * 100);
  const slots = slotsFor(dayElement);
  const allDone = !disabled && collected === total;

  return (
    <section aria-label="수집 현황" className="flex shrink-0 flex-col gap-2 rounded-2xl bg-card p-2.5 ring-1 ring-foreground/10">
      <Progress value={percent}>
        <ProgressLabel>수집한 카드</ProgressLabel>
        <span className="ml-auto text-xs/relaxed text-muted-foreground tabular-nums">
          {collected}/{total}
        </span>
      </Progress>
      <div className="flex items-center gap-2">
        <ul aria-label="받은 보상 (꾸미기용, 누르는 버튼이 아니에요)" className="flex min-w-0 flex-1 items-center gap-1">
          {slots.map((slot) => {
            const earned = completed.has(slot.id);
            const Icon = slot.icon;
            return (
              <li key={slot.id} title={slot.label} className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", earned ? "bg-village-gold/25" : "bg-muted opacity-40")}>
                {slot.gem ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`${SPRITE_BASE}/${GEM_FILE[slot.gem]}`} alt="" className={cn("h-6 w-auto", !earned && "grayscale")} />
                ) : (
                  Icon && <Icon aria-hidden className="size-4" />
                )}
                <span className="sr-only">
                  {slot.label}
                  {earned ? ", 획득" : ", 아직 못 받음"}
                </span>
              </li>
            );
          })}
        </ul>
        <TarotAlbum unlocked={tarot} disabled={disabled} />
      </div>
      {allDone && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
          <AwardIcon aria-hidden className="size-4" />
          마을을 모두 둘러봤어요! 완주 배지를 받았어요.
        </p>
      )}
    </section>
  );
}
