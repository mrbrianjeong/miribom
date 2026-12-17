"use client";

import { useState } from "react";
import { LayersIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { Pager } from "../pager";

import { MAJOR_ARCANA, TAROT_BASE, tarotSrc } from "./village-data";

type TarotAlbumProps = {
  /** Major arcana numbers that are open. */
  unlocked: ReadonlySet<number>;
  disabled: boolean;
};

/** Collection album of the 22 tarot pictures. Pure decoration: nothing here touches a reading. */
const PAGE_SIZE = 8;

export function TarotAlbum({ unlocked, disabled }: TarotAlbumProps) {
  const [page, setPage] = useState(0);
  const count = disabled ? 0 : unlocked.size;
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" className="w-fit max-md:h-11 max-md:px-4 max-md:text-sm" />}>
        <LayersIcon data-icon="inline-start" />
        타로 도감 {count}/{MAJOR_ARCANA.length}
      </DialogTrigger>
      <DialogContent className="flex h-[min(34rem,88dvh)] flex-col gap-3 bg-linear-to-b from-village-panel to-village-panel-soft ring-2 ring-village-gold/70 max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>타로 도감</DialogTitle>
          <DialogDescription>
            미니게임으로 카드를 받으면 그림이 열리고, 건물의 카드를 모두 모으면 보너스 그림이 열려요. 꾸미기용이라 풀이에는 영향이 없어요.
          </DialogDescription>
        </DialogHeader>
        <Pager
          label="타로 도감"
          index={page}
          onIndexChange={setPage}
          pages={Array.from({ length: Math.ceil(MAJOR_ARCANA.length / PAGE_SIZE) }, (_, p) => ({
            key: `p${p}`,
            label: `${p * PAGE_SIZE + 1}~${Math.min(MAJOR_ARCANA.length, (p + 1) * PAGE_SIZE)}번`,
            content: (
              <ul className="grid grid-cols-4 gap-2">
                {MAJOR_ARCANA.slice(p * PAGE_SIZE, (p + 1) * PAGE_SIZE).map((card, i) => {
                  const no = p * PAGE_SIZE + i;
                  const open = !disabled && unlocked.has(no);
                  return (
                    <li key={card.en} className="flex flex-col items-center gap-1">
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
            ),
          }))}
        />
      </DialogContent>
    </Dialog>
  );
}
