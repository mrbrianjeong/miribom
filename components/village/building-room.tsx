"use client";

import Link from "next/link";
import { HistoryIcon, ListIcon, LockIcon, PencilLineIcon, PlayIcon, SparklesIcon } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { SaveStatusNotice } from "../fortune/fortune-result-view";
import type { FortuneResult, SaveStatus } from "../fortune/types";
import { GAMES } from "../game/types";
import { GuideFace, GuidePose } from "./guide-art";
import { buildCard } from "./village-cards";
import { type Building, type CardId, CARD_TAROT, GAME_OF_CARD, MAJOR_ARCANA, ROOM_ART, tarotSrc } from "./village-data";

export type VillageAccess = "guest" | "needs-input" | "ready";

type BuildingRoomProps = {
  building: Building;
  access: VillageAccess;
  /** Greeting name, e.g. the subject's name. */
  name: string;
  result: FortuneResult | null;
  collected: ReadonlySet<CardId>;
  /** Cards still needed before this building opens (0 = open). */
  missingToUnlock: number;
  onOpenCard: (card: CardId) => void;
  save: SaveStatus;
  saveRetryHref?: string;
  inputHref: string;
  onRestart?: () => void;
  onShowList: () => void;
};

function guideLine(building: Building, access: VillageAccess, allDone: boolean, name: string, missing: number): string {
  if (access === "guest") return "메에~ 이 건물은 사주를 세운 뒤에 열려요. 먼저 로그인하고 생년월일을 알려 주세요.";
  if (access === "needs-input") return "이 건물은 사주를 세운 뒤에 열려요. 먼저 생년월일을 알려 주세요.";
  if (missing > 0) return `아직 문이 잠겨 있어요. 다른 건물에서 카드를 ${missing}장 더 모아 오세요.`;
  return (allDone ? building.lines.done : building.lines.intro).replaceAll("{name}", name);
}

export function BuildingRoom({
  building,
  access,
  name,
  result,
  collected,
  missingToUnlock,
  onOpenCard,
  save,
  saveRetryHref,
  inputHref,
  onRestart,
  onShowList,
}: BuildingRoomProps) {
  const allDone = building.cards.every((card) => collected.has(card));
  const open = access === "ready" && result !== null && missingToUnlock === 0;

  return (
    <div className="flex flex-col gap-3">
      {ROOM_ART[building.id] && (
        <div className="relative aspect-[1000/394] w-full max-h-32 shrink-0 overflow-hidden rounded-xl ring-2 ring-village-gold/70 [@media(max-height:640px)]:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ROOM_ART[building.id]!.src}
            alt={ROOM_ART[building.id]!.alt}
            className="size-full origin-center object-cover motion-safe:animate-[village-kenburns_14s_ease-in-out_infinite_alternate]"
          />
          <div aria-hidden className="pointer-events-none absolute inset-0 motion-reduce:hidden">
            {[
              [14, 22, 0],
              [38, 60, 0.8],
              [63, 28, 1.6],
              [82, 55, 0.4],
              [90, 18, 1.2],
            ].map(([x, y, d]) => (
              <SparklesIcon
                key={`${x}-${y}`}
                style={{ left: `${x}%`, top: `${y}%`, animation: `village-twinkle 2.4s ease-in-out ${d}s infinite` }}
                className="absolute size-4 text-amber-200 drop-shadow-[0_0_4px_rgba(255,220,120,0.9)]"
              />
            ))}
          </div>
        </div>
      )}
      <DialogHeader className="flex-row items-center gap-3 pr-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={building.guide.src} alt={building.guide.alt} className="size-16 shrink-0 rounded-full bg-white object-cover object-top ring-2 ring-village-gold" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <DialogTitle className="w-fit rounded-full bg-white/80 px-3 py-0.5 text-base ring-1 ring-village-gold/70">{building.name}</DialogTitle>
          <DialogDescription>
            {building.guide.name} · {building.topic}
          </DialogDescription>
        </div>
      </DialogHeader>

      <div className="relative mt-2">
        <span className="absolute -top-3 left-3 rounded-full bg-village-plum px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">
          ✿ {building.guide.name}
        </span>
        <div className="flex items-center gap-3 rounded-2xl bg-white px-3 pt-4 pb-3 ring-2 ring-village-gold/70 motion-safe:animate-[village-pop_0.25s_ease-out]">
          <GuideFace guide={building.guide} index={allDone ? 3 : open ? 1 : 0} className="size-11" />
          <p aria-live="polite" className="min-w-0 flex-1 text-sm/relaxed text-neutral-800">
            {guideLine(building, access, allDone, name, missingToUnlock)}
          </p>
          {allDone && <GuidePose guide={building.guide} index={2} className="h-14 max-sm:hidden" />}
        </div>
      </div>

      {!open && access !== "ready" && (
        <Link href={inputHref} className={buttonVariants({ size: "lg" })}>
          <PencilLineIcon data-icon="inline-start" />
          {access === "guest" ? "로그인하고 시작하기" : "생년월일 입력하러 가기"}
        </Link>
      )}

      {!open && access === "ready" && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <LockIcon aria-hidden className="size-3.5" />
          카드 {building.unlockCards}장 이상 모으면 열려요
        </p>
      )}

      {open && result && (
        <>
          <ul className="grid gap-2">
            {building.cards.map((card) => {
              const content = buildCard(card, result);
              const got = collected.has(card);
              const game = GAMES[GAME_OF_CARD[card]];
              return (
                <li key={card}>
                  <button
                    type="button"
                    onClick={() => onOpenCard(card)}
                    aria-label={`${content.title} 카드, ${game.name}, ${got ? "받음, 풀이 보기" : "아직 못 받음, 도전하기"}`}
                    className="flex w-full items-center gap-3 rounded-2xl bg-white p-2 text-left ring-2 ring-village-gold/70 outline-none transition-colors hover:bg-white/80 focus-visible:ring-4 focus-visible:ring-ring"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={got ? tarotSrc(CARD_TAROT[card]) : "/game/tarot/back.webp"}
                      alt={got ? `타로 ${MAJOR_ARCANA[CARD_TAROT[card]].ko}` : ""}
                      className={`h-16 w-auto shrink-0 rounded-md shadow ${got ? "" : "opacity-80"}`}
                    />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-neutral-900">
                        <span aria-hidden className="text-primary">{content.icon}</span>
                        {content.title}
                      </span>
                      <span className="text-xs text-neutral-600">
                        <span aria-hidden>{game.emoji}</span> {game.name}
                      </span>
                    </span>
                    <span className={`flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold ${got ? "bg-village-gold/30 text-neutral-900" : "bg-primary text-primary-foreground"}`}>
                      {got ? null : <PlayIcon aria-hidden className="size-3.5" />}
                      {got ? "풀이 보기" : "도전!"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {building.id === "home" && (
            <div className="flex flex-col gap-2">
              <SaveStatusNotice save={save} saveRetryHref={saveRetryHref} />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={onShowList}>
                  <ListIcon data-icon="inline-start" />
                  전체 결과 보기
                </Button>
                {onRestart ? (
                  <Button variant="outline" onClick={onRestart}>
                    <PencilLineIcon data-icon="inline-start" />
                    다시 입력
                  </Button>
                ) : (
                  <Link href={inputHref} className={buttonVariants({ variant: "outline" })}>
                    <PencilLineIcon data-icon="inline-start" />
                    다시 입력
                  </Link>
                )}
                <Link href="/fortune/history" className={buttonVariants({ variant: "outline" })}>
                  <HistoryIcon data-icon="inline-start" />
                  기록
                </Link>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
