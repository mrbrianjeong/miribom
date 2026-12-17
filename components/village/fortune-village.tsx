"use client";

import { useMemo, useState } from "react";

import Link from "next/link";
import { PencilLineIcon, ScrollTextIcon, SparklesIcon } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import { FortuneResultView } from "../fortune/fortune-result-view";
import { PremiumPanel, type PremiumConfig } from "../premium/premium-panel";
import type { FortuneResult, SaveStatus } from "../fortune/types";
import { CastleDialog } from "./castle-dialog";
import { World3DView } from "../game/world3d-view";
import { CASTLES } from "@/lib/game/world3d";
import { CastleHall, type HallCard } from "../game/castle-hall";
import { useMember } from "../game/use-member";
import { GAMES } from "../game/types";
import { CardGame } from "./card-game";
import { VillageHud } from "./village-hud";
import { ALL_CARDS, BUILDING_TAROT, BUILDINGS, type CardId, CARD_TAROT, GAME_OF_CARD, type VillageAccess, tarotSrc } from "./village-data";
import { buildCard } from "./village-cards";
import { signatureOf, useCollection } from "./village-progress";

const GUIDE_FILE: Record<string, string> = { library: "woni", market: "liv", garden: "may", observatory: "minami", palace: "zena" };

type FortuneVillageProps = {
  access: VillageAccess;
  result?: FortuneResult;
  save?: SaveStatus;
  /** localStorage key for card progress. null keeps progress in memory (acquaintance results). */
  storageKey?: string | null;
  /** Where to enter or change the birth info. */
  inputHref?: string;
  saveRetryHref?: string;
  /** Result shown in place on the input page: "다시 입력" returns to the form. */
  onRestart?: () => void;
  /** Premium reading button. Omitted for guests and when no result is shown. */
  premium?: PremiumConfig;
  /** "list" opens the full result first (right after a calculation); the village is one tap away. */
  initialView?: "village" | "list";
  /** Extra content under the map (guests see the how-to here). */
  children?: React.ReactNode;
};

export function FortuneVillage({
  access,
  result,
  save = "saved",
  storageKey = null,
  inputHref = "/fortune",
  saveRetryHref,
  onRestart,
  premium,
  initialView = "village",
  children,
}: FortuneVillageProps) {
  const [castleId, setCastleId] = useState<string | null>(null);
  const [member, setMember] = useMember();
  const [gameCard, setGameCard] = useState<CardId | null>(null);
  const [listPage, setListPage] = useState<string | undefined>(undefined);
  const [view, setView] = useState<"village" | "list">(initialView);
  const [remaining, setRemaining] = useState<number | null>(premium?.credits?.remaining ?? null);

  const signature = useMemo(
    () => signatureOf(result ? result.natal.pillars.map((p) => `${p.stem.char}${p.branch.char}`).join("") : ""),
    [result],
  );
  const { collected, collect } = useCollection(access === "ready" ? storageKey : null, signature);

  const total = ALL_CARDS.length;
  const ready = access === "ready" && result !== undefined;
  const collectedCount = ready ? collected.size : 0;

  const visitedCastles = useMemo(
    () => new Set(CASTLES.filter((c) => ready && c.cards.every((id) => collected.has(id as CardId))).map((c) => c.id)),
    [collected, ready],
  );

  const insideCastle = ready ? (CASTLES.find((c) => c.id === castleId) ?? null) : null;

  const completed = useMemo(
    () => new Set(BUILDINGS.filter((b) => ready && b.cards.every((c) => collected.has(c))).map((b) => b.id)),
    [collected, ready],
  );

  const tarot = useMemo(() => {
    const open = new Set<number>();
    for (const c of collected) open.add(CARD_TAROT[c]);
    for (const id of completed) for (const n of BUILDING_TAROT[id]) open.add(n);
    return open;
  }, [collected, completed]);

  const panelCredits = premium?.credits && remaining !== null ? { granted: premium.credits.granted, remaining } : null;
  // Result screen: the premium reading is right there under the free one.
  const premiumPanel =
    premium && access === "ready" && result ? (
      <PremiumPanel source={premium.source} credits={panelCredits} onRemainingChange={setRemaining} result={result} />
    ) : null;
  if (view === "list" && result) {
    return (
      <FortuneResultView
        state={{ status: "ready", result, save }}
        inputHref={inputHref}
        saveRetryHref={saveRetryHref}
        onRestart={onRestart}
        premiumSlot={premiumPanel}
        initialPage={listPage}
        onBack={() => {
          setView("village");
          setListPage(undefined);
        }}
      />
    );
  }

  const dayElement =
    result?.natal.pillars.find((p) => p.position === "일")?.stem.element ?? null;

  const gameBuilding = gameCard ? BUILDINGS.find((b) => b.cards.includes(gameCard))! : null;

  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-2">
        <h1 className="sr-only">미리봄 마을</h1>
        <VillageHud
          collected={collectedCount}
          total={total}
          completed={completed}
          dayElement={ready ? dayElement : null}
          disabled={!ready}
          tarot={tarot}
        />

        <div className="relative min-h-0 flex-1">
          <World3DView visited={visitedCastles} onEnter={setCastleId} paused={insideCastle !== null} member={member} onMemberChange={setMember} />
          {insideCastle && result && (
            <div className="absolute inset-0 z-20">
              <CastleHall
                key={insideCastle.id}
                name={insideCastle.name}
                blurb={insideCastle.blurb}
                hue={insideCastle.hue}
                guideFile={GUIDE_FILE[insideCastle.id]}
                member={member ?? "may"}
                cards={(insideCastle.cards as CardId[]).map((id): HallCard => {
                  const content = buildCard(id, result);
                  return {
                    id,
                    title: content.title,
                    got: collected.has(id),
                    artSrc: tarotSrc(CARD_TAROT[id]),
                    gameName: GAMES[GAME_OF_CARD[id]].name,
                    emoji: GAMES[GAME_OF_CARD[id]].emoji,
                  };
                })}
                onOpenCard={(id) => setGameCard(id as CardId)}
                onExit={() => setCastleId(null)}
              />
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {ready ? (
            <>
              <Button
                size="lg"
                onClick={() => {
                  setListPage(undefined);
                  setView("list");
                }}
                className="h-11 min-w-0 flex-1 text-base font-semibold"
              >
                <ScrollTextIcon data-icon="inline-start" />
                내 사주 결과 보기
              </Button>
              {premium && (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    setListPage("premium");
                    setView("list");
                  }}
                  className="h-11 flex-1 text-base font-semibold"
                >
                  <SparklesIcon data-icon="inline-start" />
                  프리미엄 풀이
                </Button>
              )}
            </>
          ) : (
            <>
              <Link href={inputHref} className={buttonVariants({ size: "lg" }) + " h-11 min-w-0 flex-1 text-base font-semibold"}>
                <PencilLineIcon data-icon="inline-start" />
                {access === "guest" ? "로그인하고 시작하기" : "생년월일 입력하기"}
              </Link>
              {children}
            </>
          )}
        </div>
        <p className="shrink-0 text-center text-[0.6875rem] text-muted-foreground">재미로 보는 운세예요. 중요한 결정은 나의 판단을 믿어 주세요.</p>
      </div>

      <CastleDialog
        castleId={ready ? null : castleId}
        access={access}
        result={result}
        collected={collected}
        inputHref={inputHref}
        onOpenCard={setGameCard}
        onClose={() => setCastleId(null)}
      />

      <Dialog open={gameCard !== null && result !== undefined} onOpenChange={(open) => !open && setGameCard(null)}>
        <DialogContent className="flex h-[min(40rem,94dvh)] flex-col gap-3 bg-linear-to-b from-village-panel to-village-panel-soft p-3 ring-2 ring-village-gold/70 max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none sm:max-w-lg">
          {gameCard && gameBuilding && result && (
            <CardGame
              key={gameCard}
              card={gameCard}
              building={gameBuilding}
              result={result}
              collected={collected.has(gameCard)}
              onCollect={collect}
            />
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
