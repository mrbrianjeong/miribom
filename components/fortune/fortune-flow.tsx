"use client";

import { useState } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { FortuneInputForm, type FortuneSubmitResult } from "./fortune-input-form";
import { FortuneVillage } from "../village/fortune-village";
import type { PremiumCredits } from "@/lib/premium/credits";
import type { FortuneInput, FortuneResultState } from "./types";
import type { FortuneInputDraft } from "./validate-input";

type ReadyState = Extract<FortuneResultState, { status: "ready" }>;

type FortuneFlowProps = {
  today: string;
  onSubmit: (input: FortuneInput) => Promise<FortuneSubmitResult>;
  defaultValues?: Partial<FortuneInputDraft>;
  /** Server-rendered 기록 card shown above the form (phone) or beside it (PC). */
  history?: React.ReactNode;
  /** Premium credits of the signed-in user (null when the lookup failed). */
  premiumCredits?: PremiumCredits | null;
};

/**
 * Input page body. Results the server does not persist (acquaintance, or a
 * failed self save) live only in this component's state, so leaving the page
 * drops them.
 */
export function FortuneFlow({ today, onSubmit, defaultValues, history, premiumCredits }: FortuneFlowProps) {
  const [result, setResult] = useState<ReadyState | null>(null);
  // Kept only in this component's memory so the premium reading can be recomputed on the server.
  // It is never stored (acquaintance data must not persist).
  const [submitted, setSubmitted] = useState<FortuneInput | null>(null);

  if (result) {
    return (
      <FortuneVillage
        access="ready"
        initialView="list"
        result={result.result}
        save={result.save}
        premium={
          submitted && premiumCredits !== undefined
            ? { source: { kind: "input", input: submitted }, credits: premiumCredits }
            : undefined
        }
        onRestart={() => {
          setResult(null);
          setSubmitted(null);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  return (
    <main className="flex flex-1 justify-center px-4 py-6 md:py-12">
      {/* Phone: 기록 → 입력 폼 한 열. PC: 입력 폼 | 기록 두 열. */}
      <div className="grid w-full max-w-5xl items-start gap-4 md:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] md:gap-8">
        <Card className="order-2 md:order-1">
          <CardHeader>
            <CardTitle>
              <h1 className="font-heading text-lg font-medium">2027년 정미년 신년 운세</h1>
            </CardTitle>
            <CardDescription>
              태어난 날과 시간으로 사주를 계산해 한 해의 흐름을 풀어 드려요. 재미로 보는 운세예요.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FortuneInputForm
              today={today}
              onSubmit={async (input) => {
                const response = await onSubmit(input);
                if (response && "state" in response) setSubmitted(input);
                return response;
              }}
              defaultValues={defaultValues}
              onResult={(state) => {
                setResult(state);
                window.scrollTo({ top: 0 });
              }}
            />
          </CardContent>
        </Card>
        {history && <aside className="order-1 md:order-2 md:sticky md:top-6">{history}</aside>}
      </div>
    </main>
  );
}
