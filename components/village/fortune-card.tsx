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
};

/** One fortune card: face-down until opened, then front (summary) and back ("왜 이런 결과?"). */
export function FortuneCard({ title, icon, collected, onCollect, front, back }: FortuneCardProps) {
  const [flipped, setFlipped] = useState(false);

  if (!collected) {
    return (
      <Card size="sm" className="border border-dashed bg-muted/40 ring-0">
        <CardContent className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground">
            <GiftIcon aria-hidden className="size-5" />
          </span>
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
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <span aria-hidden className="text-primary">
            {icon}
          </span>
          <span>{title}</span>
          <Badge variant="secondary" className="ml-auto">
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
