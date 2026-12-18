"use client";

import { useState } from "react";
import { ChevronLeftIcon } from "lucide-react";

import { Pager } from "@/components/pager";
import { Button } from "@/components/ui/button";
import { TAROT_CARDS, tarotCard } from "@/lib/quest/tarot";
import { TAROT_IDS, type TarotId } from "@/lib/quest/types";
import type { Element } from "@/lib/saju/knowledge/core";
import { cn } from "@/lib/utils";

import { CardDetail } from "./card-detail";
import { TarotArt, TarotSilhouette } from "./tarot-art";

export const ALBUM_PAGE_SIZE = 8;

type TarotAlbumProps = {
  ownedCards: TarotId[];
  /** 있으면 도감에서 내 수호 카드에 표시를 붙이고, 카드 상세에 내 일간과의 오행 연결을 보여 준다. */
  guardian?: TarotId;
  dayElement?: Element;
  /** 처음에 열어 둘 카드(예: 방금 받은 카드). */
  initialCard?: TarotId;
  onClose?: () => void;
  className?: string;
};

/** 타로 도감: 22장을 8장씩 넘겨 보고, 카드를 누르면 상세가 열린다. 미획득 카드는 실루엣이다. */
export function TarotAlbum({ ownedCards, guardian, dayElement, initialCard, onClose, className }: TarotAlbumProps) {
  const owned = new Set(ownedCards);
  const [page, setPage] = useState(initialCard ? Math.floor(TAROT_IDS.indexOf(initialCard) / ALBUM_PAGE_SIZE) : 0);
  const [detail, setDetail] = useState<TarotId | null>(initialCard && owned.has(initialCard) ? initialCard : null);
  const pageCount = Math.ceil(TAROT_CARDS.length / ALBUM_PAGE_SIZE);

  if (detail) {
    const open = owned.has(detail);
    const card = tarotCard(detail);
    return (
      <section
        aria-label={`${open ? card.ko : "미획득 카드"} 상세`}
        className={cn("flex min-h-0 flex-1 flex-col gap-2", className)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setDetail(null);
        }}
      >
        <div className="flex shrink-0 items-center justify-between">
          <Button variant="ghost" size="sm" className="h-9" onClick={() => setDetail(null)} autoFocus>
            <ChevronLeftIcon data-icon="inline-start" />
            도감으로
          </Button>
          <span className="text-xs text-muted-foreground tabular-nums">
            {card.no}번 · {open ? card.ko : "?"}
          </span>
        </div>
        {open ? (
          <CardDetail id={detail} dayElement={dayElement} />
        ) : (
          <div className="flex min-h-0 flex-1 items-center gap-4 rounded-2xl bg-village-panel p-4">
            <div className="w-24 shrink-0 sm:w-36">
              <TarotSilhouette no={card.no} />
            </div>
            <p className="text-sm leading-relaxed text-foreground">
              아직 만나지 못한 카드예요. {card.element}의 기운이 어렴풋이 느껴져요. 여정에서 미션을 해내면 만날 수 있어요.
            </p>
          </div>
        )}
      </section>
    );
  }

  return (
    <section aria-label="타로 도감" className={cn("flex min-h-0 flex-1 flex-col gap-2", className)}>
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold text-foreground">
          타로 도감 <span className="text-sm font-normal text-muted-foreground tabular-nums">{owned.size}/{TAROT_IDS.length}</span>
        </h2>
        {onClose && (
          <Button variant="ghost" size="sm" className="h-9" onClick={onClose}>
            닫기
          </Button>
        )}
      </div>
      <Pager
        label="타로 도감"
        index={page}
        onIndexChange={setPage}
        pages={Array.from({ length: pageCount }, (_, p) => {
          const start = p * ALBUM_PAGE_SIZE;
          const slice = TAROT_CARDS.slice(start, start + ALBUM_PAGE_SIZE);
          return {
            key: `p${p}`,
            label: `${start}~${start + slice.length - 1}번`,
            fill: true,
            content: (
              <ul className="grid h-full grid-cols-4 content-start gap-x-2 gap-y-3 pt-1">
                {slice.map((c) => {
                  const open = owned.has(c.id);
                  return (
                    <li key={c.id} className="flex min-w-0 justify-center">
                      <button
                        type="button"
                        onClick={() => setDetail(c.id)}
                        aria-label={open ? `${c.no}번 ${c.ko}${guardian === c.id ? ", 내 수호 카드" : ""}` : `${c.no}번 아직 만나지 못한 카드`}
                        className="relative flex flex-col items-center gap-1 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-village-plum"
                        style={{ width: "min(100%, 21dvh)" }}
                      >
                        {open ? <TarotArt id={c.id} hideName /> : <TarotSilhouette no={c.no} />}
                        {open && guardian === c.id && <span className="absolute -top-1 right-0 rounded-full bg-village-gold px-1.5 text-[0.625rem] font-bold text-[#3b2a6b]">수호</span>}
                        <span className="text-center text-[0.6875rem] leading-tight text-foreground/80">{open ? c.ko : "?"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ),
          };
        })}
      />
    </section>
  );
}
