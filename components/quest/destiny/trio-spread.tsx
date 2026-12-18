"use client";

import { useRef, useState } from "react";

import type { FortuneResult } from "@/components/fortune/types";
import { useReducedMotion } from "@/components/game/use-reduced-motion";
import { buildDestinyLayers } from "@/lib/quest/destiny";
import { STEM_INFO } from "@/lib/saju/knowledge/core";
import { cn } from "@/lib/utils";

import { CardDetail } from "./card-detail";
import styles from "./destiny.module.css";
import { TarotArt } from "./tarot-art";

type TrioSpreadProps = {
  result: FortuneResult;
  className?: string;
};

/** 지난 흐름, 지금, 다가오는 흐름. 카드 세 장을 고르면 그 칸의 풀이가 아래에 나온다. */
export function TrioSpread({ result, className }: TrioSpreadProps) {
  const { trio } = buildDestinyLayers(result);
  const reduced = useReducedMotion();
  const [sel, setSel] = useState(1);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const day = result.natal.pillars.find((p) => p.position === "일") ?? result.natal.pillars[0];
  const slot = trio[sel];

  const move = (next: number) => {
    const n = (next + trio.length) % trio.length;
    setSel(n);
    refs.current[n]?.focus();
  };

  return (
    <section aria-label="세 장 펼침" className={cn("flex min-h-0 flex-1 flex-col gap-2", className)}>
      <div role="radiogroup" aria-label="카드 세 장" className="grid shrink-0 grid-cols-3 gap-2 px-1 sm:mx-auto sm:w-full sm:max-w-xl">
        {trio.map((s, i) => (
          <button
            key={s.position}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={i === sel}
            tabIndex={i === sel ? 0 : -1}
            onClick={() => setSel(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                move(i + 1);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                move(i - 1);
              }
            }}
            className="flex flex-col items-center gap-1 rounded-xl p-1 outline-none focus-visible:ring-2 focus-visible:ring-village-plum"
          >
            <div
              className={cn("w-full max-w-[7.5rem] transition-transform", !reduced && styles.flipIn, i === sel ? "-translate-y-1 drop-shadow-lg" : "opacity-80")}
              style={{ ["--i" as string]: i }}
            >
              <TarotArt id={s.card} />
            </div>
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", i === sel ? "bg-village-plum text-white" : "bg-village-panel text-foreground")}>{s.position}</span>
          </button>
        ))}
      </div>
      <CardDetail key={slot.card} id={slot.card} slot={slot} dayElement={STEM_INFO[day.stem.char].element} art="none" hidePosition />
    </section>
  );
}
