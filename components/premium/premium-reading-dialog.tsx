"use client";

import { useState } from "react";
import { AlertCircleIcon, BotIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon, ListIcon, MessageSquareIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { SECTION_LABEL, type SectionId } from "@/lib/premium/facts";
import type { PremiumReadingResponse } from "@/lib/premium/service";

export type CharacterView = { id: string; name: string; image: string; imageAlt: string };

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

const FAIL_COPY: Record<string, { title: string; body: string; retry: boolean }> = {
  exhausted: { title: "프리미엄 횟수를 모두 썼어요", body: "남은 횟수가 없어서 더 들을 수 없어요. 무료 풀이는 계속 볼 수 있어요.", retry: false },
  busy: { title: "이미 읽고 있는 풀이가 있어요", body: "앞선 풀이가 끝난 뒤에 다시 눌러 주세요.", retry: true },
  "no-content": { title: "아직 읽어 드릴 풀이가 없어요", body: "검수를 마친 풀이 문장이 생기면 낭독해 드릴 수 있어요. 횟수는 쓰지 않았어요.", retry: false },
  unavailable: { title: "지금은 읽어 드리지 못했어요", body: "잠시 뒤 다시 시도해 주세요. 횟수는 쓰지 않았어요.", retry: true },
  network: { title: "연결이 끊겼어요", body: "네트워크를 확인하고 다시 시도해 주세요. 횟수가 줄었다면 새로 고친 뒤 남은 횟수를 확인해 주세요.", retry: true },
  unauthorized: { title: "로그인이 만료됐어요", body: "다시 로그인한 뒤 시도해 주세요.", retry: false },
  "invalid-input": { title: "입력값을 확인하지 못했어요", body: "생년월일 입력을 다시 해 주세요.", retry: false },
};

export function PremiumReadingDialog({ phase, character, onClose, onRetry }: Props) {
  return (
    <Dialog open={phase !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-xl">
        <DialogHeader className="flex-row items-center gap-3 pr-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={character.image} alt={character.imageAlt} className="size-14 shrink-0 rounded-full object-cover object-top" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <DialogTitle className="text-base">{character.name}의 프리미엄 풀이</DialogTitle>
            <DialogDescription>2027년 신년 운세 · 재미로 보는 운세</DialogDescription>
          </div>
        </DialogHeader>

        {phase?.kind === "loading" && (
          <div role="status" className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-muted px-3 py-3 text-sm">
            <Spinner aria-hidden />
            {character.name}가 풀이를 읽을 준비를 하고 있어요. 길게는 1분 가까이 걸려요.
          </div>
        )}

        {phase?.kind === "failed" && <FailedState response={phase.response} onRetry={onRetry} onClose={onClose} />}

        {phase?.kind === "done" && <AiNotice />}

        {phase?.kind === "done" && <ReadingBody response={phase.response} character={character} />}
      </DialogContent>
    </Dialog>
  );
}

/** Shown at the top of every reading: the voice is a fictional character, not a real person. */
function AiNotice() {
  return (
    <Alert className="border-primary/40 bg-primary/5">
      <BotIcon />
      <AlertTitle>AI가 만든 가상 낭독이에요</AlertTitle>
      <AlertDescription>실제 인물의 말이 아니에요.</AlertDescription>
    </Alert>
  );
}

function FailedState({
  response,
  onRetry,
  onClose,
}: {
  response: { status: string };
  onRetry: () => void;
  onClose: () => void;
}) {
  const copy = FAIL_COPY[response.status] ?? FAIL_COPY.unavailable;
  return (
    <div className="flex flex-col gap-3">
      <Alert variant={response.status === "exhausted" ? "default" : "destructive"}>
        {response.status === "busy" ? <ClockIcon /> : <AlertCircleIcon />}
        <AlertTitle>{copy.title}</AlertTitle>
        <AlertDescription>{copy.body}</AlertDescription>
      </Alert>
      <div className="flex flex-wrap gap-2">
        {copy.retry && <Button onClick={onRetry}>다시 시도</Button>}
        <Button variant="outline" onClick={onClose}>
          닫기
        </Button>
      </div>
    </div>
  );
}

type Line = { section: SectionId; text: string };

function ReadingBody({
  response,
  character,
}: {
  response: Extract<PremiumReadingResponse, { status: "ok" }>;
  character: CharacterView;
}) {
  const [mode, setMode] = useState<"dialogue" | "scroll">("dialogue");
  const [index, setIndex] = useState(0);

  const lines: Line[] = response.sections.flatMap((s) => s.lines.map((text) => ({ section: s.id, text })));
  const current = lines[Math.min(index, lines.length - 1)];
  const last = index >= lines.length - 1;

  const go = (next: number) => setIndex(Math.max(0, Math.min(lines.length - 1, next)));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">남은 횟수 {response.remaining}회</p>
        <Button variant="outline" size="xs" onClick={() => setMode(mode === "dialogue" ? "scroll" : "dialogue")}>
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
          className="flex flex-col gap-3 outline-none"
          tabIndex={0}
          aria-label="낭독 대사. 왼쪽 오른쪽 화살표 키로 넘겨요"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(index + 1);
            if (e.key === "ArrowLeft") go(index - 1);
          }}
        >
          <p className="text-xs font-medium text-muted-foreground">{SECTION_LABEL[current.section]}</p>
          <p
            key={index}
            aria-live="polite"
            className="min-h-24 rounded-2xl rounded-tl-sm bg-muted px-3 py-3 text-sm/relaxed motion-safe:animate-[village-pop_0.25s_ease-out]"
          >
            {current.text}
          </p>
          <div className="flex items-center justify-between gap-2">
            <Button variant="outline" size="sm" onClick={() => go(index - 1)} disabled={index === 0}>
              <ChevronLeftIcon data-icon="inline-start" />
              이전
            </Button>
            <span className="text-xs text-muted-foreground" aria-label={`전체 ${lines.length}개 중 ${index + 1}번째`}>
              {index + 1} / {lines.length}
            </span>
            <Button size="sm" onClick={() => go(index + 1)} disabled={last}>
              다음
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4" aria-label={`${character.name}가 읽어 준 풀이 전체`}>
          {response.sections.map((section) => (
            <section key={section.id} className="flex flex-col gap-1.5">
              <h3 className="font-heading text-sm font-medium">{SECTION_LABEL[section.id]}</h3>
              {section.lines.map((text, i) => (
                <p key={i} className="text-sm/relaxed">
                  {text}
                </p>
              ))}
            </section>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        사주 규칙으로 계산한 결과를 캐릭터가 말투만 바꿔 읽어 준 오락용 풀이예요. 이 풀이는 저장되지 않아요. 다시 들으려면 횟수를 써요.
      </p>
    </div>
  );
}
