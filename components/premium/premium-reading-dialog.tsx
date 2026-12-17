"use client";

import { useState } from "react";
import { BookOpenIcon, BotIcon, ChevronLeftIcon, ChevronRightIcon, ListIcon, MessageSquareIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SECTION_LABEL, type SectionId } from "@/lib/premium/facts";
import type { PremiumReadingResponse } from "@/lib/premium/service";

import { CharacterAvatar, type CharacterView } from "./character-avatar";

export type { CharacterView };

export type ReadingPhase =
  | { kind: "loading" }
  | { kind: "done"; response: Extract<PremiumReadingResponse, { status: "ok" }> }
  | { kind: "failed"; response: Exclude<PremiumReadingResponse, { status: "ok" }> | { status: "network" } };

type Props = {
  phase: ReadingPhase | null;
  character: CharacterView;
  onClose: () => void;
  onRetry: () => void;
};

/** What a non-reading state says. `tone` "calm" is not an error: nothing went wrong and nothing was spent. */
const STATE_COPY: Record<string, { say: (name: string) => string; note: string; retry: boolean; tone: "calm" | "problem" }> = {
  exhausted: {
    say: () => "프리미엄 횟수를 모두 썼어요. 무료 풀이는 계속 볼 수 있어요.",
    note: "남은 횟수가 없어요",
    retry: false,
    tone: "calm",
  },
  busy: {
    say: () => "앞선 풀이를 아직 읽고 있어요. 끝난 뒤에 다시 눌러 주세요.",
    note: "횟수는 쓰지 않았어요",
    retry: true,
    tone: "calm",
  },
  "no-content": {
    say: () => "아직 읽어 드릴 풀이가 준비되지 않았어요. 검수를 마친 풀이 문장이 생기면 그때 낭독해 드릴게요.",
    note: "횟수는 쓰지 않았어요",
    retry: false,
    tone: "calm",
  },
  unavailable: {
    say: () => "지금은 풀이를 읽어 드리지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
    note: "횟수는 쓰지 않았어요",
    retry: true,
    tone: "problem",
  },
  network: {
    say: () => "연결이 끊겨서 풀이를 받지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.",
    note: "횟수가 줄었다면 새로 고친 뒤 확인해 주세요",
    retry: true,
    tone: "problem",
  },
  unauthorized: { say: () => "로그인이 만료됐어요. 다시 로그인한 뒤 시도해 주세요.", note: "횟수는 쓰지 않았어요", retry: false, tone: "problem" },
  "invalid-input": { say: () => "입력값을 확인하지 못했어요. 생년월일을 다시 입력해 주세요.", note: "횟수는 쓰지 않았어요", retry: false, tone: "problem" },
};

export function PremiumReadingDialog({ phase, character, onClose, onRetry }: Props) {
  return (
    <Dialog open={phase !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto bg-village-panel-soft p-5 text-base max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-xl sm:p-6">
        <header className="flex items-center gap-3 pr-8">
          <CharacterAvatar character={character} face={phase?.kind === "loading" ? 2 : phase?.kind === "done" ? 1 : 0} className="size-16 shrink-0 ring-2 ring-village-gold" />
          <div className="flex min-w-0 flex-col gap-1">
            <DialogTitle className="text-lg font-semibold">{character.name}의 프리미엄 풀이</DialogTitle>
            <DialogDescription className="text-sm">2027년 신년 운세 · 재미로 보는 운세</DialogDescription>
          </div>
        </header>

        {phase?.kind === "loading" && <LoadingState character={character} />}
        {phase?.kind === "failed" && <StateBubble character={character} status={phase.response.status} onRetry={onRetry} onClose={onClose} />}
        {phase?.kind === "done" && (
          <>
            <ReadingNotice source={phase.response.source} />
            <ReadingBody response={phase.response} character={character} onClose={onClose} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Speech bubble with a name tag, the same look as the village building rooms. */
function Bubble({ name, children, className }: { name: string; children: React.ReactNode; className?: string }) {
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

function LoadingState({ character }: { character: CharacterView }) {
  return (
    <div role="status" className="flex flex-col gap-3">
      <Bubble name={character.name}>
        <p className="break-keep text-base/relaxed">
          풀이를 차근차근 펼치고 있어요
          <span aria-hidden className="ml-0.5 inline-flex gap-0.5 align-middle">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="size-1.5 rounded-full bg-village-plum motion-safe:animate-bounce"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </span>
        </p>
        <div aria-hidden className="mt-3 flex flex-col gap-2">
          <div className="h-3 w-full rounded-full bg-neutral-200 motion-safe:animate-pulse" />
          <div className="h-3 w-4/5 rounded-full bg-neutral-200 motion-safe:animate-pulse" />
        </div>
      </Bubble>
      <p className="text-sm text-muted-foreground">길게는 1분 가까이 걸릴 수 있어요. 창을 닫아도 풀이는 계속 만들어져요.</p>
    </div>
  );
}

function StateBubble({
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
    <div className="flex flex-col gap-4">
      <Bubble name={character.name}>
        <p className="break-keep text-base/relaxed">{copy.say(character.name)}</p>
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
function ReadingNotice({ source }: { source: "ai" | "prepared" }) {
  if (source === "prepared") {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-village-panel px-4 py-3 ring-2 ring-village-gold/70">
        <BookOpenIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-village-plum" />
        <div className="flex flex-col gap-0.5">
          <p className="text-base font-semibold text-village-plum">준비된 낭독으로 읽어 드려요</p>
          <p className="break-keep text-sm/relaxed text-foreground/80">
            지금은 AI 낭독을 쓸 수 없어서 미리 준비한 대사로 읽어요. 풀이 내용은 같고, 횟수는 쓰지 않았어요. 캐릭터의 가상 낭독이며 실제 인물의 말이 아니에요.
          </p>
        </div>
      </div>
    );
  }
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

type Line = { section: SectionId; text: string };

function ReadingBody({
  response,
  character,
  onClose,
}: {
  response: Extract<PremiumReadingResponse, { status: "ok" }>;
  character: CharacterView;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"dialogue" | "scroll">("dialogue");
  const [index, setIndex] = useState(0);

  const lines: Line[] = response.sections.flatMap((s) => s.lines.map((text) => ({ section: s.id, text })));
  const current = lines[Math.min(index, lines.length - 1)];
  const last = index >= lines.length - 1;
  const go = (next: number) => setIndex(Math.max(0, Math.min(lines.length - 1, next)));
  const face = last ? 3 : index === 0 ? 0 : 1;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="rounded-full bg-village-panel px-3 py-1 text-sm font-medium">
          남은 횟수 {response.remaining}회{response.source === "prepared" ? " (그대로예요)" : ""}
        </p>
        <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setMode(mode === "dialogue" ? "scroll" : "dialogue")}>
          {mode === "dialogue" ? (
            <>
              <ListIcon data-icon="inline-start" />
              전체 보기
            </>
          ) : (
            <>
              <MessageSquareIcon data-icon="inline-start" />
              한 대사씩 보기
            </>
          )}
        </Button>
      </div>

      {mode === "dialogue" ? (
        <div
          className="flex flex-col gap-4 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          tabIndex={0}
          aria-label="낭독 대사. 왼쪽 오른쪽 화살표 키로 넘겨요"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(index + 1);
            if (e.key === "ArrowLeft") go(index - 1);
          }}
        >
          <span className="w-fit rounded-full bg-village-panel px-3 py-1 text-sm font-medium text-village-plum">
            {SECTION_LABEL[current.section]}
          </span>
          <Bubble name={character.name} className="min-h-32">
            <div className="flex items-start gap-3">
              <CharacterAvatar character={character} face={face} className="size-12 shrink-0" />
              <p key={index} aria-live="polite" className="min-w-0 flex-1 break-keep text-lg/relaxed">
                {current.text}
              </p>
            </div>
          </Bubble>

          <div
            role="progressbar"
            aria-label="낭독 진행"
            aria-valuemin={1}
            aria-valuemax={lines.length}
            aria-valuenow={index + 1}
            className="h-2 overflow-hidden rounded-full bg-village-panel"
          >
            <div className="h-full rounded-full bg-village-plum motion-safe:transition-[width]" style={{ width: `${((index + 1) / lines.length) * 100}%` }} />
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" className="h-12 flex-1 text-base" onClick={() => go(index - 1)} disabled={index === 0}>
              <ChevronLeftIcon data-icon="inline-start" />
              이전
            </Button>
            <span className="min-w-14 text-center text-sm text-muted-foreground" aria-label={`전체 ${lines.length}개 중 ${index + 1}번째`}>
              {index + 1} / {lines.length}
            </span>
            {last ? (
              <Button className="h-12 flex-1 text-base" onClick={onClose}>
                듣기 끝
              </Button>
            ) : (
              <Button className="h-12 flex-1 text-base" onClick={() => go(index + 1)}>
                다음
                <ChevronRightIcon data-icon="inline-end" />
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5" aria-label={`${character.name}가 읽어 준 풀이 전체`}>
          {response.sections.map((section) => (
            <section key={section.id} className="flex flex-col gap-2">
              <h3 className="w-fit rounded-full bg-village-panel px-3 py-1 font-heading text-sm font-semibold text-village-plum">
                {SECTION_LABEL[section.id]}
              </h3>
              <div className="flex flex-col gap-2 rounded-2xl bg-white px-4 py-3 text-neutral-800 ring-1 ring-village-gold/60">
                {section.lines.map((text, i) => (
                  <p key={i} className="break-keep text-base/relaxed">
                    {text}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="text-sm/relaxed text-muted-foreground">
        사주 규칙으로 계산한 결과를 캐릭터가 말투만 바꿔 읽어 준 오락용 풀이예요. 이 풀이는 저장되지 않아요. 다시 들으려면 횟수를 써요.
      </p>
    </div>
  );
}
