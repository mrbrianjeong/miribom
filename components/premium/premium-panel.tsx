"use client";

import { useState } from "react";
import { BotIcon, ShieldCheckIcon, SparklesIcon, TicketIcon } from "lucide-react";

import { requestPremiumReading, type PremiumSource } from "@/app/fortune/premium-actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEFAULT_CHARACTER_ID, listCharacters } from "@/lib/premium/characters";
import { FREE_CREDITS, type PremiumCredits } from "@/lib/premium/credits";
import type { PremiumReadingResponse } from "@/lib/premium/service";

import { CharacterAvatar } from "./character-avatar";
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

/** What the premium reading is, what a credit buys and what is (not) sent to the AI. */
function PremiumGuide({ granted }: { granted: number }) {
  const items = [
    {
      icon: BotIcon,
      title: "이렇게 읽어 줘요",
      body: "무료 풀이에서 이미 계산된 결과를 안내 친구가 말투만 바꿔 읽어 줘요. 새로운 운세를 만들지 않고, 없는 숫자나 날짜도 덧붙이지 않아요. AI가 만든 가상 낭독이라 실제 인물의 말이 아니에요.",
    },
    {
      icon: TicketIcon,
      title: "횟수는 이렇게 써요",
      body: `가입하면 ${granted}회를 받아요. 한 번 들을 때 1회를 쓰고, 풀이를 만들지 못하면 쓰지 않아요. 풀이는 저장되지 않아서 다시 들으려면 1회를 써요. 횟수를 다 써도 무료 풀이는 계속 볼 수 있어요.`,
    },
    {
      icon: ShieldCheckIcon,
      title: "개인정보는 보내지 않아요",
      body: "이름, 생년월일, 태어난 시각, 태어난 곳은 AI에 보내지 않고, 지인 결과의 입력도 저장하지 않아요. 저장하는 건 사용한 횟수와 시각뿐이에요.",
    },
  ];
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-white/70 p-3 ring-1 ring-village-gold/60 md:grid md:grid-cols-3 md:gap-4 md:p-4">
      {items.map(({ icon: Icon, title, body }) => (
        <section key={title} className="flex flex-col gap-1">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold">
            <Icon aria-hidden className="size-4 shrink-0 text-village-plum" />
            {title}
          </h3>
          <p className="break-keep text-sm/relaxed text-foreground/80">{body}</p>
        </section>
      ))}
    </div>
  );
}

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
      <section
        aria-labelledby="premium-title"
        className="flex flex-col gap-4 rounded-2xl bg-village-panel p-4 ring-2 ring-village-gold/70 md:p-5"
      >
        <div className="flex items-start gap-3">
          <CharacterAvatar character={character} face={1} className="size-16 shrink-0 ring-2 ring-village-gold md:size-20" />
          <div className="relative mt-3 min-w-0 flex-1">
            <span className="absolute -top-3.5 left-3 z-10 rounded-full bg-village-plum px-3 py-0.5 text-sm font-semibold text-white shadow-sm dark:text-neutral-900">
              ✿ {character.name}
            </span>
            <div className="rounded-2xl rounded-tl-sm bg-white px-4 pt-5 pb-3 text-neutral-800 ring-2 ring-village-gold/70">
              <p className="break-keep text-base/relaxed">{character.examples[0]}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <h2 id="premium-title" className="flex items-center gap-2 font-heading text-lg font-semibold">
            <SparklesIcon aria-hidden className="size-5 text-village-plum" />
            프리미엄 풀이
          </h2>
          <p className="break-keep text-sm/relaxed text-foreground/80">
            계산된 올해 운세를 안내 친구가 말투만 바꿔 읽어 줘요. 재미로 보는 운세예요.
          </p>
        </div>

        <PremiumGuide granted={credits?.granted ?? FREE_CREDITS} />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">읽어 줄 친구</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
            {characters.map((c) => {
              const selected = c.id === characterId;
              return (
                <label
                  key={c.id}
                  className={cn(
                    "flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 p-2 text-center transition-colors",
                    "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                    selected ? "border-village-plum bg-white" : "border-transparent hover:bg-white/60",
                  )}
                >
                  <input
                    type="radio"
                    name="premium-character"
                    value={c.id}
                    checked={selected}
                    onChange={() => setCharacterId(c.id)}
                    className="sr-only"
                  />
                  <CharacterAvatar character={c} face={selected ? 1 : 0} className="size-14" />
                  <span className={cn("text-sm leading-tight", selected ? "font-semibold" : "font-medium")}>{c.name}</span>
                </label>
              );
            })}
          </div>
          <p className="text-sm text-foreground/70">{character.tagline}</p>
        </fieldset>

        <div className="flex flex-col gap-2 md:flex-row-reverse md:items-center md:justify-between md:gap-6">
          <Button
            className="h-12 w-full text-base font-semibold md:w-auto md:px-10"
            onClick={listen}
            disabled={exhausted || busy}
            aria-describedby="premium-credits"
          >
            <SparklesIcon data-icon="inline-start" />
            프리미엄 풀이 듣기
          </Button>
          <p id="premium-credits" aria-live="polite" className="text-center text-sm md:text-left">
            {credits === null ? (
              "남은 횟수를 확인하지 못했어요"
            ) : exhausted ? (
              <span className="text-foreground/80">프리미엄 횟수를 모두 썼어요. 무료 풀이는 계속 볼 수 있어요.</span>
            ) : (
              <>
                <span className="font-semibold">{credits.granted}회 중 {credits.remaining}회</span> 남음
              </>
            )}
          </p>
        </div>
      </section>

      <PremiumReadingDialog
        phase={phase}
        character={character}
        onClose={() => setPhase(null)}
        onRetry={listen}
      />
    </>
  );
}
