"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTextIcon, SparklesIcon } from "lucide-react";

import type { FortuneResult } from "@/components/fortune/types";
import { useReducedMotion } from "@/components/game/use-reduced-motion";
import { Pager } from "@/components/pager";
import { Button } from "@/components/ui/button";
import { DESTINY_UNLOCK, buildDestinyLayers, isLayerOpen } from "@/lib/quest/destiny";
import { tarotCard } from "@/lib/quest/tarot";
import type { TarotId } from "@/lib/quest/types";
import { STEM_INFO, type Element } from "@/lib/saju/knowledge/core";
import { cn } from "@/lib/utils";

import { CardDetail } from "./card-detail";
import styles from "./destiny.module.css";
import { TarotArt, TarotSilhouette } from "./tarot-art";

type DestinyAltarProps = {
  result: FortuneResult;
  ownedCards: TarotId[];
  /** 카드 10장을 모두 올리고 두루마리가 펼쳐진 순간에 한 번 부른다. */
  onComplete?: () => void;
  className?: string;
};

const STAGE_SLOTS = 10;

/**
 * 운명의 제단. 22장을 모으면 열린다. 카드를 한 장씩 올릴 때마다 빛이 모이고,
 * 열 장이 모두 놓이면 두루마리가 펼쳐져 올해의 흐름을 한 장씩 읽을 수 있다.
 * 22장을 모으기 전에는 모은 만큼 제단에 빛이 차오르는 모습만 보여 준다.
 */
export function DestinyAltar({ result, ownedCards, onComplete, className }: DestinyAltarProps) {
  const reduced = useReducedMotion();
  const { altar } = buildDestinyLayers(result);
  const collected = new Set(ownedCards).size;
  const open = isLayerOpen("altar", collected);
  const [placed, setPlaced] = useState(0);
  const [view, setView] = useState<"stage" | "scroll">("stage");
  const [page, setPage] = useState(0);
  const done = useRef(false);
  const day = result.natal.pillars.find((p) => p.position === "일") ?? result.natal.pillars[0];

  const complete = placed >= STAGE_SLOTS;

  useEffect(() => {
    if (!open || !complete) return;
    const t = setTimeout(() => {
      setView("scroll");
      if (!done.current) {
        done.current = true;
        onComplete?.();
      }
    }, reduced ? 0 : 1300);
    return () => clearTimeout(t);
  }, [open, complete, reduced, onComplete]);

  const glow = open ? placed / STAGE_SLOTS : Math.min(collected / DESTINY_UNLOCK.altar, 1) * 0.5;
  const next = altar[placed];

  const reset = () => {
    setPlaced(0);
    setView("stage");
    setPage(0);
  };

  return (
    <section aria-label="운명의 제단" className={cn("flex min-h-0 flex-1 flex-col gap-2", className)}>
      {view === "scroll" && open ? (
        <ScrollView result={result} altar={altar} page={page} setPage={setPage} dayElement={STEM_INFO[day.stem.char].element} reduced={reduced} onBack={() => setView("stage")} onReset={reset} />
      ) : (
        <>
          <div className={cn("relative flex min-h-0 flex-1 flex-col justify-center gap-2 overflow-hidden rounded-2xl p-3 ring-2 ring-village-gold/70", styles.glow)} style={{ ["--glow" as string]: glow }}>
            <p className="pointer-events-none text-center text-xs text-white/90" aria-live="polite">
              {!open
                ? `카드를 ${DESTINY_UNLOCK.altar - collected}장 더 모으면 제단이 열려요. 지금까지 ${collected}/${DESTINY_UNLOCK.altar}장, 빛이 차오르고 있어요.`
                : complete
                  ? "열 장이 모두 놓였어요. 빛이 하나로 모이고 있어요…"
                  : placed === 0
                    ? "카드를 한 장씩 올릴 때마다 제단에 빛이 모여요."
                    : `'${altar[placed - 1].position}'에 ${tarotCard(altar[placed - 1].card).ko} 카드를 올렸어요.`}
            </p>
            <ol className="mx-auto grid w-full max-w-[34rem] grid-cols-5 gap-x-2 gap-y-2" aria-label="제단의 열 칸">
              {altar.map((s, i) => {
                const on = open && i < placed;
                return (
                  <li key={s.position} className="flex min-w-0 flex-col items-center gap-0.5">
                    <div className={cn("w-full max-w-[5.5rem]", on && !reduced && styles.dropIn)}>
                      {on ? <TarotArt id={s.card} hideName className="drop-shadow-[0_0_8px_rgba(255,226,140,0.9)]" /> : <TarotSilhouette no={i} className={cn("opacity-70", !open && !reduced && styles.twinkle)} />}
                    </div>
                    <span className={cn("text-center text-[0.625rem] leading-tight", on ? "font-semibold text-white" : "text-white/70")}>{s.position}</span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2">
            {open ? (
              <>
                <Button size="lg" className="h-11 min-w-40" disabled={complete} onClick={() => next && setPlaced((v) => v + 1)} autoFocus>
                  <SparklesIcon data-icon="inline-start" />
                  {complete ? "빛이 모이는 중" : `'${next.position}'에 카드 올리기`}
                </Button>
                {!complete && (
                  <Button variant="outline" size="lg" className="h-11" onClick={() => setPlaced(STAGE_SLOTS)}>
                    한 번에 올리기
                  </Button>
                )}
                {complete && (
                  <Button variant="outline" size="lg" className="h-11" onClick={() => setView("scroll")}>
                    <ScrollTextIcon data-icon="inline-start" />
                    두루마리 펼치기
                  </Button>
                )}
              </>
            ) : (
              <p className="text-center text-xs text-muted-foreground">일반 풀이는 카드와 상관없이 언제나 볼 수 있어요. 제단은 카드를 모두 모은 보상이에요.</p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function ScrollView({
  result,
  altar,
  page,
  setPage,
  dayElement,
  reduced,
  onBack,
  onReset,
}: {
  result: FortuneResult;
  altar: ReturnType<typeof buildDestinyLayers>["altar"];
  page: number;
  setPage: (n: number) => void;
  dayElement: Element;
  reduced: boolean;
  onBack: () => void;
  onReset: () => void;
}) {
  const { annual } = result;
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col gap-2 rounded-2xl bg-linear-to-b from-[#fff8e4] to-[#f6e8c2] p-3 ring-2 ring-village-gold", !reduced && styles.unroll)}>
      <h3 className="shrink-0 text-center font-heading text-base font-semibold text-[#5a3f86]">나의 운명 두루마리</h3>
      <Pager
        label="운명 두루마리"
        index={page}
        onIndexChange={setPage}
        dots={false}
        pages={[
          {
            key: "summary",
            label: "올해의 흐름",
            content: (
              <div className="flex flex-col gap-2 rounded-xl bg-white/60 p-3">
                <p className="text-xs font-semibold text-village-plum">
                  {annual.year}년 {annual.ganZhi}
                </p>
                <p className="text-sm leading-relaxed text-foreground">{annual.summary}</p>
                <p className="text-xs leading-snug text-muted-foreground">다음 장부터 제단에 올린 카드 열 장을 한 장씩 읽어 볼 수 있어요. 재미로 보는 이야기이니 가볍게 즐겨 주세요.</p>
              </div>
            ),
          },
          ...altar.map((s) => ({
            key: s.position,
            label: s.position,
            content: <CardDetail id={s.card} slot={s} dayElement={dayElement} brief />,
          })),
        ]}
      />
      <div className="flex shrink-0 justify-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          제단 보기
        </Button>
        <Button variant="ghost" size="sm" onClick={onReset}>
          다시 올려 보기
        </Button>
      </div>
    </div>
  );
}
