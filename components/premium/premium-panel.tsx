"use client";

import { useState } from "react";
import { SparklesIcon } from "lucide-react";

import { requestPremiumReading, type PremiumSource } from "@/app/fortune/premium-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { DEFAULT_CHARACTER_ID, listCharacters } from "@/lib/premium/characters";
import type { PremiumCredits } from "@/lib/premium/credits";
import type { PremiumReadingResponse } from "@/lib/premium/service";

import { SPRITE_BASE } from "../village/village-data";
import { PremiumReadingDialog, type ReadingPhase } from "./premium-reading-dialog";

export type PremiumConfig = {
  /** Where the server takes the result from. */
  source: PremiumSource;
  /** null when the lookup failed; the server still decides on each request. */
  credits: PremiumCredits | null;
};

type Props = {
  source: PremiumSource;
  /** Remaining count and the total granted, or null when unknown. */
  credits: { remaining: number; granted: number } | null;
  onRemainingChange: (remaining: number) => void;
  /** Test seam: defaults to the server action. */
  request?: (source: PremiumSource, characterId: string) => Promise<PremiumReadingResponse>;
};

const characters = listCharacters();

export function PremiumPanel({ source, credits, onRemainingChange, request = requestPremiumReading }: Props) {
  const [characterId, setCharacterId] = useState(DEFAULT_CHARACTER_ID);
  const [phase, setPhase] = useState<ReadingPhase | null>(null);
  const [busy, setBusy] = useState(false);

  const character = characters.find((c) => c.id === characterId) ?? characters[0];
  const exhausted = credits !== null && credits.remaining <= 0;

  async function listen() {
    if (busy || exhausted) return;
    setBusy(true);
    setPhase({ kind: "loading" });
    try {
      const response = await request(source, character.id);
      if (response.status === "ok") {
        onRemainingChange(response.remaining);
        setPhase({ kind: "done", response });
      } else {
        if (response.status === "exhausted") onRemainingChange(0);
        setPhase({ kind: "failed", response });
      }
    } catch {
      setPhase({ kind: "failed", response: { status: "network" } });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SparklesIcon aria-hidden className="size-4 text-primary" />
            <h2 className="font-heading text-base font-medium">프리미엄 풀이</h2>
          </CardTitle>
          <CardDescription>
            계산된 올해 운세를 안내 친구가 말투만 바꿔 읽어 줘요. 재미로 보는 운세예요.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-xs font-medium text-muted-foreground">읽어 줄 친구</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {characters.map((c) => (
                <label
                  key={c.id}
                  className={cn(
                    "flex cursor-pointer flex-col items-center gap-1 rounded-lg border p-2 text-center text-xs transition-colors",
                    "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                    c.id === characterId ? "border-primary bg-primary/5" : "hover:bg-muted",
                  )}
                >
                  <input
                    type="radio"
                    name="premium-character"
                    value={c.id}
                    checked={c.id === characterId}
                    onChange={() => setCharacterId(c.id)}
                    className="sr-only"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${SPRITE_BASE}/${c.sprite}`} alt="" className="size-10" />
                  <span className="font-medium">{c.name}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{character.tagline}</p>
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm" aria-live="polite">
              {credits === null ? (
                "남은 횟수를 확인하지 못했어요"
              ) : (
                <>
                  <span className="font-medium">{credits.granted}회 중 {credits.remaining}회</span> 남음
                </>
              )}
            </p>
            <Button onClick={listen} disabled={exhausted || busy} aria-describedby={exhausted ? "premium-exhausted" : undefined}>
              <SparklesIcon data-icon="inline-start" />
              프리미엄 풀이 듣기
            </Button>
          </div>
          {exhausted && (
            <p id="premium-exhausted" className="text-xs text-muted-foreground">
              프리미엄 횟수를 모두 썼어요. 무료 풀이는 계속 볼 수 있어요.
            </p>
          )}
        </CardContent>
      </Card>

      <PremiumReadingDialog
        phase={phase}
        character={character}
        onClose={() => setPhase(null)}
        onRetry={listen}
      />
    </>
  );
}
