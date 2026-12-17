import Link from "next/link";
import { AlertCircleIcon, CloudOffIcon, InfoIcon, MapIcon, RotateCcwIcon } from "lucide-react";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";

import { AnnualSection } from "./result/annual-section";
import { CorrectionSection } from "./result/correction-section";
import { LuckSection } from "./result/luck-section";
import { MonthlySection } from "./result/monthly-section";
import { NatalChartSection } from "./result/natal-chart-section";
import { ResultNav } from "./result/result-nav";
import { SummaryCard } from "./result/summary-card";
import { ThemesSection } from "./result/themes-section";
import { ZodiacSection } from "./result/zodiac-section";
import type { FortuneResult, FortuneResultState, SaveStatus } from "./types";

type FortuneResultViewProps = {
  state: FortuneResultState;
  /** Where "다시 입력" goes. */
  inputHref?: string;
  /** Retry target for a failed self-result save. */
  saveRetryHref?: string;
  /** When set, "다시 입력" calls this instead of linking (result shown in place on the input page). */
  onRestart?: () => void;
  /** When set, a "마을로 돌아가기" button returns to the village map. */
  onBack?: () => void;
  /** Premium reading card, shown under the header. */
  premiumSlot?: React.ReactNode;
};

export function FortuneResultView({
  state,
  inputHref = "/fortune",
  saveRetryHref,
  onRestart,
  onBack,
  premiumSlot,
}: FortuneResultViewProps) {
  return (
    <main className="flex flex-1 flex-col items-center px-4 pb-8 pt-4 md:px-6 md:py-12">
      <div className="flex w-full max-w-3xl flex-col gap-4">
        {state.status === "calculating" && <CalculatingState />}
        {state.status === "calc-failed" && <CalcFailedState reason={state.reason} inputHref={inputHref} />}
      </div>
      {state.status === "ready" && (
        <ReadyState
          result={state.result}
          save={state.save}
          inputHref={inputHref}
          saveRetryHref={saveRetryHref}
          onRestart={onRestart}
          onBack={onBack}
          premiumSlot={premiumSlot}
        />
      )}
    </main>
  );
}

export function EntertainmentNotice() {
  return (
    <Alert>
      <InfoIcon />
      <AlertTitle>재미로 보는 운세</AlertTitle>
      <AlertDescription>
        사주 규칙으로 풀어 본 오락용 콘텐츠예요. 중요한 결정은 운세보다 나의 판단을 믿어 주세요.
      </AlertDescription>
    </Alert>
  );
}

function ResultHeader({
  result,
  inputHref,
  onRestart,
  onBack,
}: {
  result: FortuneResult;
  inputHref: string;
  onRestart?: () => void;
  onBack?: () => void;
}) {
  const isSelf = result.subject.type === "self";
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{isSelf ? "본인" : "지인·가족"}</Badge>
          <span className="text-xs text-muted-foreground" lang="zh-Hant">
            {result.annual.year} {result.annual.ganZhi}년
          </span>
        </div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{result.subject.name}님의 신년 운세</h1>
      </div>
      <div className="flex flex-wrap gap-2">
        {onBack && (
          <Button variant="outline" size="sm" onClick={onBack}>
            <MapIcon data-icon="inline-start" />
            마을로 돌아가기
          </Button>
        )}
        {onRestart ? (
          <Button variant="outline" size="sm" onClick={onRestart}>
            <RotateCcwIcon data-icon="inline-start" />
            다시 입력
          </Button>
        ) : (
          <Link href={inputHref} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <RotateCcwIcon data-icon="inline-start" />
            다시 입력
          </Link>
        )}
      </div>
    </header>
  );
}

export function SaveStatusNotice({ save, saveRetryHref }: { save: SaveStatus; saveRetryHref?: string }) {
  if (save === "saved") return null;
  if (save === "not-stored") {
    return (
      <Alert>
        <InfoIcon />
        <AlertDescription>지인 결과는 저장하지 않아요. 이 화면을 떠나면 다시 입력해야 볼 수 있어요.</AlertDescription>
      </Alert>
    );
  }
  return (
    <Alert variant="destructive">
      <CloudOffIcon />
      <AlertTitle>결과를 저장하지 못했어요</AlertTitle>
      <AlertDescription>운세는 아래에서 그대로 볼 수 있지만, 다시 들어오면 새로 입력해야 해요.</AlertDescription>
      {saveRetryHref && (
        <AlertAction>
          <Link href={saveRetryHref} className={buttonVariants({ variant: "outline", size: "xs" })}>
            다시 저장
          </Link>
        </AlertAction>
      )}
    </Alert>
  );
}

function ReadyState({
  result,
  save,
  inputHref,
  saveRetryHref,
  onRestart,
  onBack,
  premiumSlot,
}: {
  result: FortuneResult;
  save: SaveStatus;
  inputHref: string;
  saveRetryHref?: string;
  onRestart?: () => void;
  onBack?: () => void;
  premiumSlot?: React.ReactNode;
}) {
  const currentLuck = result.luck.currentIndex === null ? null : result.luck.pillars[result.luck.currentIndex];
  return (
    // Phone: one column with a sticky chip menu. PC: side menu + content column.
    <div className="flex w-full max-w-4xl flex-col gap-4 md:grid md:grid-cols-[8rem_minmax(0,1fr)] md:gap-8">
      <ResultNav />
      <div className="flex min-w-0 flex-col gap-4">
        <ResultHeader result={result} inputHref={inputHref} onRestart={onRestart} onBack={onBack} />
        {/* The calculated chart comes first: it never depends on approved sentences. */}
        <NatalChartSection natal={result.natal} />
        <SummaryCard result={result} />
        <EntertainmentNotice />
        <SaveStatusNotice save={save} saveRetryHref={saveRetryHref} />
        {/* Order on every width: 원국 → 요약 → (보정·대운) → 세운 → 테마 → 월운 → 띠 */}
        <CorrectionSection correction={result.correction} />
        <LuckSection luck={result.luck} year={result.annual.year} />
        <AnnualSection annual={result.annual} currentLuck={currentLuck} />
        <ThemesSection themes={result.themes} />
        <MonthlySection months={result.months} />
        <ZodiacSection zodiac={result.zodiac} year={result.annual.year} />
        {/* The premium reading follows the whole free reading, and its text opens right below the button. */}
        {premiumSlot}
      </div>
    </div>
  );
}

function CalculatingState() {
  return (
    <>
      <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner role="presentation" aria-hidden />
        사주를 계산하고 있어요
      </div>
      {["natal", "annual", "themes"].map((key) => (
        <Card key={key} aria-hidden>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-2/3" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </CardContent>
        </Card>
      ))}
    </>
  );
}

function CalcFailedState({ reason, inputHref }: { reason: string; inputHref: string }) {
  return (
    <Card>
      <CardContent>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <AlertCircleIcon />
            </EmptyMedia>
            <EmptyTitle>운세를 계산하지 못했어요</EmptyTitle>
            <EmptyDescription>{reason}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href={inputHref} className={buttonVariants()}>
              <RotateCcwIcon data-icon="inline-start" />
              입력 다시 하기
            </Link>
          </EmptyContent>
        </Empty>
      </CardContent>
    </Card>
  );
}
