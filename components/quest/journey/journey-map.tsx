"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenIcon, FlameIcon, Gamepad2Icon, PencilLineIcon, ScrollTextIcon, SparklesIcon } from "lucide-react";

import { useMember } from "@/components/game/use-member";
import { World3DView } from "@/components/game/world3d-view";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { hasCard } from "@/lib/quest/progress";
import type { PlaceId } from "@/lib/quest/types";

import { type JourneyAccess } from "./access";
import { currentStop, STOP_BY_PLACE, stopState, TOTAL_CARDS } from "./journey-model";
import { useQuestProgress } from "./use-journey";

/** "(으)로" by the last syllable: vowel or ㄹ takes 로, other final consonants take 으로. */
function toward(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return "(으)로";
  const final = code % 28;
  return final === 0 || final === 8 ? "로" : "으로";
}

type JourneyMapProps = { access: JourneyAccess; name?: string };

/** The field has five castles; the journey reuses them as its five destinations after the village. */
const GATE_STOP: Readonly<Record<string, PlaceId>> = {
  library: "castle",
  observatory: "rooftop",
  market: "harbor",
  garden: "mine",
  palace: "home",
};

const GATE_NAMES = Object.fromEntries(Object.entries(GATE_STOP).map(([gate, place]) => [gate, STOP_BY_PLACE[place].label]));

/** The home screen: the whole journey on one screen, where you are, the card count and what is next. */
export function JourneyMap({ access, name }: JourneyMapProps) {
  const router = useRouter();
  const [member, setMember] = useMember();
  const [note, setNote] = useState("");
  const { progress } = useQuestProgress();
  const ready = access === "ready";
  const here = currentStop(progress.cards);
  const count = ready ? progress.cards.length : 0;
  const percent = Math.round((count / TOTAL_CARDS) * 100);
  // A gate shows a check once its place is cleared; locked gates only tell why they stay shut.
  const visited = new Set(ready ? Object.entries(GATE_STOP).filter(([, place]) => stopState(progress.cards, place) === "done").map(([gate]) => gate) : []);

  function enter(gate: string) {
    const stop = STOP_BY_PLACE[GATE_STOP[gate]];
    if (!ready) return setNote(access === "guest" ? "로그인하고 생년월일을 알려 주면 길이 열려요." : "먼저 생년월일을 알려 주세요.");
    if (stopState(progress.cards, stop.place) === "locked") return setNote(`${stop.label}은(는) 앞선 곳의 카드를 모아야 열려요.`);
    router.push(stop.href);
  }

  const cta =
    access === "guest"
      ? { href: "/fortune", label: "로그인하고 시작하기", icon: PencilLineIcon }
      : access === "needs-input"
        ? { href: "/fortune", label: "생년월일 입력하기", icon: PencilLineIcon }
        : { href: here.href, label: count === 0 ? "운명 여정 시작" : `${here.label}${toward(here.label)} 이어가기`, icon: SparklesIcon };

  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-3">
      <div className="flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-2">
        <h1 className="sr-only">미리봄 운명 여정</h1>

        <section aria-label="여정 현황" className="flex shrink-0 items-center gap-3 rounded-xl bg-village-panel px-3 py-2 ring-1 ring-village-gold/60">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold">타로 카드 {count}/{TOTAL_CARDS}장</span>
              <span className="truncate text-xs text-muted-foreground">
                {ready ? (here.place === "home" ? "마지막 장소에 도착했어요" : `다음 목적지: ${here.label}`) : "먼저 생년월일을 알려 주세요"}
              </span>
            </div>
            <Progress value={percent} aria-label="모은 타로 카드" />
          </div>
          {/* 바보(fool) 카드는 마을의 선택 미션에서만 나온다. 받기 전까지 홈에 둔다. */}
          {ready && !hasCard(progress, "fool") && (
            <Link href="/journey/mission/village-start" aria-label="출발의 등불" className={buttonVariants({ variant: "outline", size: "sm" }) + " h-9 shrink-0"}>
              <FlameIcon data-icon="inline-start" />
              <span className="hidden sm:inline">출발의 등불</span>
            </Link>
          )}
          {ready && (
            <Link href="/journey/play" aria-label="놀이터" className={buttonVariants({ variant: "outline", size: "sm" }) + " h-9 shrink-0"}>
              <Gamepad2Icon data-icon="inline-start" />
              <span className="hidden sm:inline">놀이터</span>
            </Link>
          )}
          <Link href="/journey/album" className={buttonVariants({ variant: "outline", size: "sm" }) + " h-9 shrink-0"}>
            <BookOpenIcon data-icon="inline-start" />
            도감
          </Link>
        </section>

        <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl ring-1 ring-border">
          <World3DView visited={visited} names={GATE_NAMES} onEnter={enter} member={member} onMemberChange={setMember} />
          {note && (
            <p role="status" onClick={() => setNote("")} className="absolute inset-x-3 top-3 rounded-xl bg-black/70 px-3 py-2 text-center text-sm text-white">
              {note}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link href={cta.href} className={buttonVariants({ size: "lg" }) + " h-11 min-w-0 flex-1 text-base font-semibold"}>
            <cta.icon data-icon="inline-start" />
            {cta.label}
          </Link>
          {ready && (
            <Link href="/fortune/result" className={buttonVariants({ size: "lg", variant: "outline" }) + " h-11 flex-1 text-base font-semibold"}>
              <ScrollTextIcon data-icon="inline-start" />
              {name ? `${name}님의 풀이만 보기` : "풀이만 보기"}
            </Link>
          )}
        </div>
        <p className="shrink-0 text-center text-[0.6875rem] text-muted-foreground">재미로 보는 운세예요. 카드를 못 모아도 사주 풀이는 언제나 볼 수 있어요.</p>
      </div>
    </main>
  );
}
