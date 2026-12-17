"use client";

import { BookOpenIcon, BotIcon, SparklesIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SECTION_LABEL } from "@/lib/premium/facts";
import type { PremiumReadingResponse } from "@/lib/premium/service";
import type { ReadingSection } from "@/lib/premium/validate";

import type { CharacterView } from "./character-avatar";

export type { CharacterView };

/** The state of the optional AI reading. The ready-made reading needs no state: it is always there. */
export type ReadingPhase =
  | { kind: "loading" }
  | { kind: "done"; response: Extract<PremiumReadingResponse, { status: "ok" }> }
  | { kind: "failed"; response: Exclude<PremiumReadingResponse, { status: "ok" }> | { status: "network" } };

/** What a non-reading state says. `tone` "calm" is not an error: nothing went wrong and nothing was spent. */
const STATE_COPY: Record<string, { say: string; note: string; retry: boolean; tone: "calm" | "problem" }> = {
  exhausted: { say: "프리미엄 횟수를 모두 썼어요. 위의 풀이와 무료 풀이는 계속 볼 수 있어요.", note: "남은 횟수가 없어요", retry: false, tone: "calm" },
  busy: { say: "앞선 풀이를 아직 만들고 있어요. 끝난 뒤에 다시 눌러 주세요.", note: "횟수는 쓰지 않았어요", retry: true, tone: "calm" },
  "no-content": { say: "준비된 풀이 문장이 없어요. 문장이 생기면 그때 보여 드릴게요.", note: "횟수는 쓰지 않았어요", retry: false, tone: "calm" },
  unavailable: { say: "지금은 AI 풀이를 만들지 못했어요. 위의 풀이는 그대로 볼 수 있어요.", note: "횟수는 쓰지 않았어요", retry: true, tone: "problem" },
  network: { say: "연결이 끊겨서 AI 풀이를 받지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.", note: "횟수가 줄었다면 새로 고친 뒤 확인해 주세요", retry: true, tone: "problem" },
  unauthorized: { say: "로그인이 만료됐어요. 다시 로그인한 뒤 시도해 주세요.", note: "횟수는 쓰지 않았어요", retry: false, tone: "problem" },
  "invalid-input": { say: "입력값을 확인하지 못했어요. 생년월일을 다시 입력해 주세요.", note: "횟수는 쓰지 않았어요", retry: false, tone: "problem" },
};

/** Speech bubble with a name tag, the same look as the village building rooms. */
export function Bubble({ name, children, className }: { name: string; children: React.ReactNode; className?: string }) {
  return (
    <div className="relative mt-3">
      <span className="absolute -top-3.5 left-4 z-10 rounded-full bg-village-plum px-3 py-0.5 text-sm font-semibold text-white shadow-sm dark:text-neutral-900">
        ✿ {name}
      </span>
      <div className={`rounded-2xl bg-white px-4 pt-5 pb-4 text-neutral-800 ring-2 ring-village-gold/70 motion-safe:animate-[village-pop_0.25s_ease-out] ${className ?? ""}`}>
        {children}
      </div>
    </div>
  );
}

/** Shown while the AI reading is being made. The ready-made reading stays on screen meanwhile. */
export function LoadingState({ character }: { character: CharacterView }) {
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl bg-white/70 p-3 ring-1 ring-village-gold/60">
      <p className="flex items-center gap-2 text-sm font-medium">
        <SparklesIcon aria-hidden className="size-4 text-village-plum motion-safe:animate-pulse" />
        {character.name}가 AI 풀이를 새로 만들고 있어요
      </p>
      <p className="text-sm text-muted-foreground">길게는 1분 가까이 걸릴 수 있어요. 기다리는 동안 위의 풀이를 읽어 보세요.</p>
    </div>
  );
}

export function StateBubble({
  character,
  status,
  onRetry,
  onClose,
}: {
  character: CharacterView;
  status: string;
  onRetry: () => void;
  onClose: () => void;
}) {
  const copy = STATE_COPY[status] ?? STATE_COPY.unavailable;
  return (
    <div className="flex flex-col gap-3">
      <Bubble name={character.name}>
        <p className="break-keep text-base/relaxed">{copy.say}</p>
        <p
          className={`mt-3 w-fit rounded-full px-3 py-1 text-sm font-medium ${
            copy.tone === "problem" ? "bg-red-50 text-red-700" : "bg-village-panel text-village-plum dark:text-neutral-900"
          }`}
        >
          {copy.note}
        </p>
      </Bubble>
      <div className="flex flex-wrap gap-2">
        {copy.retry && (
          <Button className="h-11 flex-1 text-base" onClick={onRetry}>
            다시 시도
          </Button>
        )}
        <Button variant="outline" className="h-11 flex-1 text-base" onClick={onClose}>
          닫기
        </Button>
      </div>
    </div>
  );
}

/** Top of every reading: the voice is a fictional character, not a real person. */
export function ReadingNotice({ source, compact = false }: { source: "ai" | "prepared" | "instant"; compact?: boolean }) {
  if (compact) {
    const title =
      source === "ai" ? "AI가 만든 가상 낭독이에요" : source === "instant" ? "바로 보는 캐릭터 풀이예요" : "준비된 풀이로 보여 드려요";
    const note = source === "prepared" ? "횟수는 쓰지 않았어요. 실제 인물의 말이 아니에요." : "캐릭터의 가상 말투예요. 실제 인물의 말이 아니에요.";
    const Icon = source === "ai" ? BotIcon : BookOpenIcon;
    return (
      <div className="flex shrink-0 items-center gap-2 rounded-xl bg-white/70 px-3 py-1.5 ring-1 ring-village-gold/60">
        <Icon aria-hidden className="size-4 shrink-0 text-village-plum" />
        <p className="min-w-0 text-xs/snug">
          <span className="font-semibold text-village-plum">{title}</span>
          <span className="text-foreground/70"> · {note}</span>
        </p>
      </div>
    );
  }
  if (source === "ai") {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-village-panel px-4 py-3 ring-2 ring-village-gold/70">
        <BotIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-village-plum" />
        <div className="flex flex-col">
          <p className="text-base font-semibold text-village-plum">AI가 만든 가상 낭독이에요</p>
          <p className="text-sm text-foreground/80">실제 인물의 말이 아니에요.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-xl bg-village-panel px-4 py-3 ring-2 ring-village-gold/70">
      <BookOpenIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-village-plum" />
      <div className="flex flex-col gap-0.5">
        <p className="text-base font-semibold text-village-plum">{source === "instant" ? "바로 보는 캐릭터 풀이예요" : "준비된 풀이로 보여 드려요"}</p>
        <p className="break-keep text-sm/relaxed text-foreground/80">
          {source === "instant"
            ? "무료 풀이와 같은 내용을 캐릭터의 말투로 묶었어요. 기다리지 않고, 횟수도 쓰지 않아요. 캐릭터의 가상 말투이며 실제 인물의 말이 아니에요."
            : "지금은 AI 풀이를 쓸 수 없어서 미리 준비한 문장으로 보여 줘요. 풀이 내용은 같고, 횟수는 쓰지 않았어요. 캐릭터의 가상 말투이며 실제 인물의 말이 아니에요."}
        </p>
      </div>
    </div>
  );
}

/** One section of the reading. */
export function ReadingSectionView({ section }: { section: ReadingSection }) {
  return (
    <section className="flex flex-col gap-2 p-0.5">
      <h3 className="w-fit rounded-full bg-white/80 px-3 py-1 font-heading text-sm font-semibold text-village-plum">{SECTION_LABEL[section.id]}</h3>
      <div className="flex flex-col gap-2 rounded-2xl bg-white px-4 py-3 text-neutral-800 ring-1 ring-village-gold/60">
        {section.lines.map((text, i) => (
          <p key={i} className="break-keep text-base/relaxed">
            {text}
          </p>
        ))}
      </div>
    </section>
  );
}
