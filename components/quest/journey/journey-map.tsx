"use client";

import Link from "next/link";
import { BookOpenIcon, FlagIcon, LockIcon, PencilLineIcon, ScrollTextIcon, SparklesIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

import { type JourneyAccess } from "./access";
import { currentStop, STOPS, stopState, TOTAL_CARDS, type Stop } from "./journey-model";
import { useQuestProgress } from "./use-journey";

/** "(으)로" by the last syllable: vowel or ㄹ takes 로, other final consonants take 으로. */
function toward(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return "(으)로";
  const final = code % 28;
  return final === 0 || final === 8 ? "로" : "으로";
}

type JourneyMapProps = { access: JourneyAccess; name?: string };

/** A curve through the stops, drawn separately for the tall phone stage and the wide PC stage. */
function roadPath(layout: "phone" | "pc") {
  return STOPS.map((s, i) => `${i === 0 ? "M" : "L"}${s[layout].x},${s[layout].y}`).join(" ");
}

function StopNode({ stop, state, enabled, index }: { stop: Stop; state: "done" | "current" | "locked"; enabled: boolean; index: number }) {
  const open = enabled && state !== "locked";
  const body = (
    <>
      <span
        className={cn(
          "flex size-10 items-center justify-center rounded-full border-2 text-sm font-semibold shadow-sm md:size-12",
          state === "done" && "border-primary bg-primary text-primary-foreground",
          state === "current" && "border-village-gold bg-card text-foreground ring-4 ring-village-gold/40",
          state === "locked" && "border-border bg-muted text-muted-foreground",
        )}
      >
        {state === "locked" ? <LockIcon aria-hidden className="size-4" /> : state === "done" ? <FlagIcon aria-hidden className="size-4" /> : index + 1}
      </span>
      <span className="flex flex-col items-center rounded-md bg-background/85 px-1.5 py-0.5 text-center leading-tight">
        <span className="text-xs font-semibold md:text-sm">{stop.label}</span>
        <span className="hidden text-[0.6875rem] text-muted-foreground md:block">{stop.blurb}</span>
      </span>
    </>
  );
  const style = {
    "--px": `${stop.phone.x}%`,
    "--py": `${stop.phone.y}%`,
    "--cx": `${stop.pc.x}%`,
    "--cy": `${stop.pc.y}%`,
  } as React.CSSProperties;
  const cls =
    "absolute left-(--px) top-(--py) md:left-(--cx) md:top-(--cy) flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 md:w-44";

  return open ? (
    <Link href={stop.href} style={style} className={cn(cls, "focus-visible:outline-2 focus-visible:outline-ring")} aria-label={`${stop.label}${state === "current" ? " (지금 여기)" : ""}`}>
      {body}
    </Link>
  ) : (
    <span style={style} className={cn(cls, "opacity-80")} aria-label={`${stop.label} (아직 갈 수 없어요)`}>
      {body}
    </span>
  );
}

/** The home screen: the whole journey on one screen, where you are, the card count and what is next. */
export function JourneyMap({ access, name }: JourneyMapProps) {
  const { progress } = useQuestProgress();
  const ready = access === "ready";
  const here = currentStop(progress.cards);
  const count = ready ? progress.cards.length : 0;
  const percent = Math.round((count / TOTAL_CARDS) * 100);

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
          <Link href="/journey/album" className={buttonVariants({ variant: "outline", size: "sm" }) + " h-9 shrink-0"}>
            <BookOpenIcon data-icon="inline-start" />
            도감
          </Link>
        </section>

        <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-linear-to-b from-village-sky to-village-grass/40 ring-1 ring-border">
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full md:hidden">
            <path d={roadPath("phone")} fill="none" stroke="var(--village-path)" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.55" />
            <path d={roadPath("phone")} fill="none" stroke="var(--village-gold)" strokeWidth="2" strokeDasharray="1 3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 hidden size-full md:block">
            <path d={roadPath("pc")} fill="none" stroke="var(--village-path)" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.55" />
            <path d={roadPath("pc")} fill="none" stroke="var(--village-gold)" strokeWidth="2" strokeDasharray="1 3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {STOPS.map((stop, index) => (
            <StopNode key={stop.place} stop={stop} index={index} enabled={ready} state={ready ? stopState(progress.cards, stop.place) : stop.place === "village" ? "current" : "locked"} />
          ))}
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
