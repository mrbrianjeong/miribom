"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircleIcon, CloudOffIcon, InfoIcon, MapIcon, RotateCcwIcon } from "lucide-react";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

import { Pager, type PagerPage } from "../pager";
import { AnnualBody } from "./result/annual-section";
import { CorrectionBody } from "./result/correction-section";
import { LuckBody, luckDescription } from "./result/luck-section";
import { MonthlyBody } from "./result/monthly-section";
import { NatalExtras, NatalTable } from "./result/natal-chart-section";
import { SummaryCard } from "./result/summary-card";
import { THEME_ICON, ThemeParagraphs } from "./result/themes-section";
import { ZodiacBody } from "./result/zodiac-section";
import type { FortuneResult, FortuneResultState, SaveStatus } from "./types";

type FortuneResultViewProps = {
  state: FortuneResultState;
  /** Where "다시 입력" goes. */
  inputHref?: string;
  /** Retry target for a failed self-result save. */
  saveRetryHref?: string;
  /** When set, "다시 입력" calls this instead of linking (result shown in place on the input page). */
  onRestart?: () => void;
  /** When set, a "운명 여정 시작" link opens the journey map. */
  journeyHref?: string;
  /** Premium reading card, shown as the last page. */
  premiumSlot?: React.ReactNode;
  /** Page key or tab key to open first, e.g. "premium". */
  initialPage?: string;
};

export function FortuneResultView({
  state,
  inputHref = "/fortune",
  saveRetryHref,
  onRestart,
  journeyHref,
  premiumSlot,
  initialPage,
}: FortuneResultViewProps) {
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-3 py-2 md:px-6 md:py-4">
      <div className="flex w-full max-w-3xl flex-col gap-4 overflow-y-auto">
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
          journeyHref={journeyHref}
          premiumSlot={premiumSlot}
          initialPage={initialPage}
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
  journeyHref,
}: {
  result: FortuneResult;
  inputHref: string;
  onRestart?: () => void;
  journeyHref?: string;
}) {
  const isSelf = result.subject.type === "self";
  return (
    <header className="flex shrink-0 items-center justify-between gap-2">
      <div className="flex min-w-0 flex-col">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{isSelf ? "본인" : "지인·가족"}</Badge>
          <span className="text-xs text-muted-foreground" lang="zh-Hant">
            {result.annual.year} {result.annual.ganZhi}년
          </span>
        </div>
        <h1 className="truncate font-heading text-lg font-semibold tracking-tight md:text-xl">{result.subject.name}님의 신년 운세</h1>
      </div>
      <div className="flex shrink-0 gap-1.5">
        {journeyHref && (
          <Link href={journeyHref} className={buttonVariants({ size: "sm" }) + " h-10"}>
            <MapIcon data-icon="inline-start" />
            운명 여정 시작
          </Link>
        )}
        {onRestart ? (
          <Button variant="outline" size="sm" className="h-10" onClick={onRestart}>
            <RotateCcwIcon data-icon="inline-start" />
            다시 입력
          </Button>
        ) : (
          <Link href={inputHref} className={buttonVariants({ variant: "outline", size: "sm" }) + " h-10"}>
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

type PageDef = PagerPage & { tab: string };

const TABS: { key: string; label: string }[] = [
  { key: "summary", label: "요약" },
  { key: "natal", label: "원국" },
  { key: "luck", label: "보정·대운" },
  { key: "annual", label: "세운" },
  { key: "themes", label: "테마" },
  { key: "monthly", label: "월운" },
  { key: "zodiac", label: "띠" },
  { key: "premium", label: "프리미엄" },
];

function Shell({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card size="sm" className="min-h-full">
      <CardHeader>
        <CardTitle>
          <h2 className="text-base font-medium">{title}</h2>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

function ReadyState({
  result,
  save,
  inputHref,
  saveRetryHref,
  onRestart,
  journeyHref,
  premiumSlot,
  initialPage,
}: {
  result: FortuneResult;
  save: SaveStatus;
  inputHref: string;
  saveRetryHref?: string;
  onRestart?: () => void;
  journeyHref?: string;
  premiumSlot?: React.ReactNode;
  initialPage?: string;
}) {
  const currentLuck = result.luck.currentIndex === null ? null : result.luck.pillars[result.luck.currentIndex];
  const year = result.annual.year;

  // One screen per page. The calculated chart never depends on approved sentences, so it comes first.
  const pages = useMemo<PageDef[]>(() => {
    const list: PageDef[] = [
      {
        key: "summary",
        tab: "summary",
        label: "요약",
        content: (
          <div className="flex min-h-full flex-col gap-3">
            <SummaryCard result={result} />
            <EntertainmentNotice />
            <SaveStatusNotice save={save} saveRetryHref={saveRetryHref} />
          </div>
        ),
      },
      {
        key: "natal",
        tab: "natal",
        label: "사주 원국",
        content: (
          <Shell title="사주 원국" description="태어난 연·월·일·시의 네 기둥이에요. 십성과 십이운성은 일간(일주의 천간)을 기준으로 봐요.">
            <NatalTable natal={result.natal} />
          </Shell>
        ),
      },
      {
        key: "natal-extra",
        tab: "natal",
        label: "오행·신살",
        content: (
          <Shell title="오행과 신살">
            <NatalExtras natal={result.natal} />
          </Shell>
        ),
      },
      {
        key: "correction",
        tab: "luck",
        label: "출생 시각 보정",
        content: (
          <Shell title="출생 시각 보정" description="당시 표준시와 서머타임, 출생지 경도를 반영해 실제 태양 기준 시각으로 바꿔 계산했어요.">
            <CorrectionBody correction={result.correction} />
          </Shell>
        ),
      },
      {
        key: "luck",
        tab: "luck",
        label: "대운",
        content: (
          <Shell title="대운" description={luckDescription(result.luck)}>
            <LuckBody luck={result.luck} year={year} />
          </Shell>
        ),
      },
      {
        key: "annual",
        tab: "annual",
        label: `${year}년 세운`,
        content: (
          <Shell title={`${year}년 세운`} description="한 해의 기운이 내 원국과 어떻게 만나는지 근거와 함께 보여 드려요.">
            <AnnualBody annual={result.annual} currentLuck={currentLuck} />
          </Shell>
        ),
      },
      ...result.themes.map((reading) => {
        const Icon = THEME_ICON[reading.theme];
        return {
          key: `theme-${reading.theme}`,
          tab: "themes",
          label: reading.theme,
          content: (
            <Shell title="테마별 풀이" description="세운과 원국의 십성을 다섯 가지 테마로 묶어 풀이했어요.">
              <div className="flex flex-col gap-3 rounded-xl bg-muted/40 p-3">
                <h3 className="flex items-center gap-2 text-sm font-medium">
                  <Icon aria-hidden className="size-4 text-primary" />
                  {reading.theme}
                </h3>
                <ThemeParagraphs reading={reading} />
                {reading.basis.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {reading.basis.map((basis) => (
                      <Badge key={basis} variant="outline">
                        {basis}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </Shell>
          ),
        };
      }),
      ...[0, 1, 2, 3].map((q) => ({
        key: `month-${q}`,
        tab: "monthly",
        label: `${q * 3 + 1}~${q * 3 + 3}번째 달`,
        content: (
          <Shell title="12개월 월운" description="달은 절기가 들어오는 시각에 바뀌어요. 그래서 양력 1일과 시작일이 달라요.">
            <MonthlyBody months={result.months.slice(q * 3, q * 3 + 3)} columns={false} />
          </Shell>
        ),
      })),
      {
        key: "zodiac",
        tab: "zodiac",
        label: "띠와 삼재",
        content: (
          <Shell title="띠와 삼재" description="띠는 입춘을 기준으로 정해요.">
            <ZodiacBody zodiac={result.zodiac} year={year} />
          </Shell>
        ),
      },
    ];
    if (premiumSlot) list.push({ key: "premium", tab: "premium", label: "프리미엄", content: premiumSlot, fill: true });
    return list;
  }, [result, save, saveRetryHref, premiumSlot, year, currentLuck]);

  const firstIndex = Math.max(0, pages.findIndex((p) => p.key === initialPage || p.tab === initialPage));
  const [index, setIndex] = useState(firstIndex);
  const tabs = TABS.filter((t) => pages.some((p) => p.tab === t.key));
  const activeTab = pages[index]?.tab;

  return (
    <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2">
      <ResultHeader result={result} inputHref={inputHref} onRestart={onRestart} journeyHref={journeyHref} />
      <div role="tablist" aria-label="결과 목차" className="flex shrink-0 gap-1 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => setIndex(pages.findIndex((p) => p.tab === tab.key))}
            className={cn(
              "h-9 shrink-0 rounded-full px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              activeTab === tab.key ? "bg-primary text-primary-foreground" : "bg-muted/60 text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <Pager label="신년 운세 결과" pages={pages} index={index} onIndexChange={setIndex} dots={pages.length <= 12} />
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
