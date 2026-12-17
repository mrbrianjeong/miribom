"use client";

import { useState } from "react";
import Link from "next/link";
import { HistoryIcon } from "lucide-react";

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
  /** Premium credits of the signed-in user (null when the lookup failed). */
  premiumCredits?: PremiumCredits | null;
};

/**
 * Input page body. Results the server does not persist (acquaintance, or a
 * failed self save) live only in this component's state, so leaving the page
 * drops them.
 */
export function FortuneFlow({ today, onSubmit, defaultValues, premiumCredits }: FortuneFlowProps) {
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
        }}
      />
    );
  }

  return (
    <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-3 py-2 md:py-6">
      <div className="flex w-full max-w-md flex-col gap-2">
        <Card size="sm">
          <CardHeader>
            <CardTitle>
              <h1 className="font-heading text-lg font-medium">2027년 정미년 신년 운세</h1>
            </CardTitle>
            <CardDescription>태어난 날과 시간으로 사주를 계산해요. 재미로 보는 운세예요.</CardDescription>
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
              onResult={(state) => setResult(state)}
            />
          </CardContent>
        </Card>
        <Link href="/fortune/history" className="flex h-9 items-center justify-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:underline">
          <HistoryIcon aria-hidden className="size-4" />
          이전에 본 운세 기록
        </Link>
      </div>
    </main>
  );
}
