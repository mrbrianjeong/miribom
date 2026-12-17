"use client";

import { useMemo, useState } from "react";
import { ArrowRightIcon, BotIcon, ShieldCheckIcon, SparklesIcon, TicketIcon } from "lucide-react";

import { requestPremiumReading, type PremiumSource } from "@/app/fortune/premium-actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEFAULT_CHARACTER_ID, listCharacters } from "@/lib/premium/characters";
import { FREE_CREDITS, type PremiumCredits } from "@/lib/premium/credits";
import { buildReadingFacts } from "@/lib/premium/facts";
import { buildPreparedReading } from "@/lib/premium/prepared";
import type { PremiumReadingResponse } from "@/lib/premium/service";

import type { FortuneResult } from "../fortune/types";
import { CharacterAvatar } from "./character-avatar";
import { LoadingState, ReadingNotice, ReadingSections, StateBubble, type ReadingPhase } from "./premium-reading";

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
  /** The free result. With it the premium reading shows at once, without waiting for the AI. */
  result?: FortuneResult;
  /** Short card for the village home: no text, just a way into the full result screen. */
  onOpen?: () => void;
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
      body: "무료 풀이에서 이미 계산된 결과를 안내 친구의 말투로 바로 보여 줘요. 새로운 운세를 만들지 않고, 없는 숫자나 날짜도 덧붙이지 않아요. 캐릭터의 가상 말투라 실제 인물의 말이 아니에요.",
    },
    {
      icon: TicketIcon,
      title: "횟수는 이렇게 써요",
      body: `가입하면 ${granted}회를 받아요. AI 풀이를 새로 만들 때 1회를 쓰고, 만들지 못하면 쓰지 않아요. 바로 보는 풀이는 횟수를 쓰지 않아요. AI 풀이는 저장되지 않아서 다시 만들려면 1회를 써요. 횟수를 다 써도 무료 풀이와 바로 보는 풀이는 계속 볼 수 있어요.`,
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

export function PremiumPanel({ source, credits, onRemainingChange, result, onOpen, request = requestPremiumReading }: Props) {
  const [characterId, setCharacterId] = useState(DEFAULT_CHARACTER_ID);
  const [phase, setPhase] = useState<ReadingPhase | null>(null);
  const [busy, setBusy] = useState(false);

  const character = characters.find((c) => c.id === characterId) ?? characters[0];
  const facts = useMemo(() => (result ? buildReadingFacts(result) : null), [result]);
  // Ready at once: the engine's own sentences in the character's framing. No network, no credit.
  const instant = useMemo(() => (facts ? buildPreparedReading(facts, character.id) : null), [facts, character.id]);
  const exhausted = credits !== null && credits.remaining <= 0;
  const compact = Boolean(onOpen) && !result;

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
    <section
      id="premium"
      aria-labelledby="premium-title"
      className="flex scroll-mt-16 flex-col gap-4 rounded-2xl bg-village-panel p-4 ring-2 ring-village-gold/70 md:p-5"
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
          무료 풀이의 결과를 안내 친구의 말투로 바로 보여 줘요. 재미로 보는 운세예요.
        </p>
      </div>

      {compact ? (
        <Button className="h-12 w-full text-base font-semibold md:w-auto md:self-end md:px-10" onClick={onOpen}>
          프리미엄 풀이 보기
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      ) : (
        <>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">풀이해 줄 친구</legend>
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
                      onChange={() => {
                        setCharacterId(c.id);
                        setPhase(null);
                      }}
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

          {result && (
            <div id="premium-reading" className="flex scroll-mt-16 flex-col gap-4">
              {phase?.kind === "done" ? (
                <>
                  <ReadingNotice source={phase.response.source} />
                  <ReadingSections sections={phase.response.sections} character={character} />
                  <p className="w-fit rounded-full bg-white/70 px-3 py-1 text-sm font-medium">
                    남은 횟수 {phase.response.remaining}회{phase.response.source === "prepared" ? " (그대로예요)" : ""}
                  </p>
                </>
              ) : instant ? (
                <>
                  <ReadingNotice source="instant" />
                  <ReadingSections sections={instant} character={character} />
                </>
              ) : (
                <p className="rounded-xl bg-white/70 p-3 text-sm text-foreground/80 ring-1 ring-village-gold/60">풀이 문장은 검수 후 공개돼요</p>
              )}
              {phase?.kind === "loading" && <LoadingState character={character} />}
              {phase?.kind === "failed" && (
                <StateBubble character={character} status={phase.response.status} onRetry={listen} onClose={() => setPhase(null)} />
              )}
            </div>
          )}

          <PremiumGuide granted={credits?.granted ?? FREE_CREDITS} />

          <div className="flex flex-col gap-2 md:flex-row-reverse md:items-center md:justify-between md:gap-6">
            <Button
              className="h-12 w-full text-base font-semibold md:w-auto md:px-10"
              onClick={listen}
              disabled={exhausted || busy || (result !== undefined && facts === null)}
              aria-describedby="premium-credits"
            >
              <SparklesIcon data-icon="inline-start" />
              AI로 다시 풀어 보기
            </Button>
            <p id="premium-credits" aria-live="polite" className="text-center text-sm md:text-left">
              {credits === null ? (
                "남은 횟수를 확인하지 못했어요"
              ) : exhausted ? (
                <span className="text-foreground/80">프리미엄 횟수를 모두 썼어요. 바로 보는 풀이와 무료 풀이는 계속 볼 수 있어요.</span>
              ) : (
                <>
                  <span className="font-semibold">{credits.granted}회 중 {credits.remaining}회</span> 남음 · AI 풀이는 1회를 써요
                </>
              )}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
