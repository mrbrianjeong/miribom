"use client";

import { STEM_INFO } from "@/lib/saju/knowledge/core";
import { buildDestinyLayers } from "@/lib/quest/destiny";
import { tarotCard } from "@/lib/quest/tarot";
import type { TarotId } from "@/lib/quest/types";
import type { FortuneResult } from "@/components/fortune/types";

import { CardDetail } from "./card-detail";

type GuardianCardProps = {
  result: FortuneResult;
  ownedCards: TarotId[];
  className?: string;
};

/**
 * 내 일간 오행에 어울리는 수호 카드. 카드를 아직 못 받았어도 어떤 카드인지는 미리 소개한다
 * (소개는 풀이가 아니라 모으는 재미를 위한 안내다).
 */
export function GuardianCard({ result, ownedCards, className }: GuardianCardProps) {
  const { guardian } = buildDestinyLayers(result);
  const day = result.natal.pillars.find((p) => p.position === "일") ?? result.natal.pillars[0];
  const info = STEM_INFO[day.stem.char];
  const owned = ownedCards.includes(guardian);
  const card = tarotCard(guardian);
  return (
    <section aria-label="나의 수호 카드" className={className ?? "flex min-h-0 flex-1 flex-col gap-2"}>
      <p className="shrink-0 rounded-xl bg-village-panel px-3 py-2 text-sm leading-snug text-foreground">
        내 일간은 <strong>{info.hangul}({info.stem})</strong>, {info.element}의 기운이에요. 이 기운과 가장 가까운 수호 카드는 <strong>{card.ko}</strong>예요.
        {owned ? " 이미 곁에 있는 카드예요." : " 모으러 가는 길의 길잡이로 삼아 보세요."}
      </p>
      <CardDetail id={guardian} dayElement={info.element} />
    </section>
  );
}
