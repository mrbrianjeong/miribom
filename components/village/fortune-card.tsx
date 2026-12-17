"use client";

import { useState } from "react";
import { GiftIcon, RotateCcwIcon, SparklesIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export type CardBack = {
  /** Evidence chips: facts already in the result (rule hits, ten gods, pillars). */
  chips: string[];
  /** Short explanation of how to read the front. UI copy, not a fortune sentence. */
  note?: string;
};

type FortuneCardProps = {
  title: string;
  icon: React.ReactNode;
  collected: boolean;
  onCollect: () => void;
  front: React.ReactNode;
  back: CardBack;
  /** Decorative tarot illustration. */
  art?: { src: string; alt: string };
};

/** One fortune card: face-down until opened, then front (summary) and back ("왜 이런 결과?"). */
export function FortuneCard({ title, icon, collected, onCollect, front, back, art }: FortuneCardProps) {
  const [flipped, setFlipped] = useState(false);

  if (!collected) {
    return (
      <Card size="sm" className="border border-dashed border-village-gold bg-white/60 ring-0">
        <CardContent className="flex items-center gap-3">
          {art ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/game/tarot/back.webp" alt="" className="h-14 w-auto shrink-0" />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground">
              <GiftIcon aria-hidden className="size-5" />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">{title}</span>
            <span className="text-xs text-muted-foreground">아직 뒤집지 않은 카드예요</span>
          </div>
          <Button size="sm" onClick={onCollect}>
            <SparklesIcon data-icon="inline-start" />
            카드 받기
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card size="sm" className="bg-white ring-2 ring-village-gold/70">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <span aria-hidden className="text-primary">
            {icon}
          </span>
          <span>{title}</span>
          <Badge className="ml-auto bg-village-gold/30 text-foreground">
            {flipped ? "뒷면" : "앞면"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div key={flipped ? "back" : "front"} className="motion-safe:animate-[village-flip-in_0.3s_ease-out]">
          {flipped ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium">왜 이런 결과?</p>
              {back.chips.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5">
                  {back.chips.map((chip) => (
                    <li key={chip}>
                      <Badge variant="outline">{chip}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">이 카드에는 따로 붙는 근거가 없어요.</p>
              )}
              {back.note && <p className="text-xs/relaxed text-muted-foreground">{back.note}</p>}
            </div>
          ) : art ? (
            <div className="flex flex-col items-start gap-3 sm:flex-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art.src} alt={art.alt} className="h-28 w-auto shrink-0 rounded-md shadow-md motion-safe:animate-[village-reveal_0.7s_ease-out] sm:h-32" />
              <div className="w-full min-w-0 flex-1">{front}</div>
            </div>
          ) : (
            front
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Button variant="outline" size="sm" aria-pressed={flipped} onClick={() => setFlipped((v) => !v)}>
          <RotateCcwIcon data-icon="inline-start" />
          {flipped ? "앞면 보기" : "왜 이런 결과?"}
        </Button>
      </CardFooter>
    </Card>
  );
}
