"use client";

import { LayersIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { MAJOR_ARCANA, TAROT_BASE, tarotSrc } from "./village-data";

type TarotAlbumProps = {
  /** Major arcana numbers that are open. */
  unlocked: ReadonlySet<number>;
  disabled: boolean;
};

/** Collection album of the 22 tarot pictures. Pure decoration: nothing here touches a reading. */
export function TarotAlbum({ unlocked, disabled }: TarotAlbumProps) {
  const count = disabled ? 0 : unlocked.size;
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" className="w-fit max-md:h-11 max-md:px-4 max-md:text-sm" />}>
        <LayersIcon data-icon="inline-start" />
        타로 도감 {count}/{MAJOR_ARCANA.length}
      </DialogTrigger>
      <DialogContent className="max-h-[88dvh] overflow-y-auto overscroll-contain bg-linear-to-b from-village-panel to-village-panel-soft ring-2 ring-village-gold/70 max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>타로 도감</DialogTitle>
          <DialogDescription>
            풀이 카드를 받으면 그림이 열리고, 건물의 카드를 모두 모으면 보너스 그림이 열려요. 그림은 꾸미기용이라 풀이 내용에는 영향이 없어요.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {MAJOR_ARCANA.map((card, no) => {
            const open = !disabled && unlocked.has(no);
            return (
              <li
                key={card.en}
                style={{ animationDelay: `${no * 35}ms` }}
                className="flex flex-col items-center gap-1 motion-safe:animate-[village-reveal_0.6s_ease-out_backwards]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={open ? tarotSrc(no) : `${TAROT_BASE}/back.webp`}
                  alt={open ? `${card.ko}, ${card.en}` : "아직 열리지 않은 카드"}
                  loading="lazy"
                  className={cn("aspect-[186/266] w-full rounded-lg", !open && "opacity-60 grayscale")}
                />
                <span className="text-center text-[0.6875rem] leading-tight text-foreground/80">{open ? card.ko : "?"}</span>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
