"use client";

import { useState } from "react";

import { FortuneResultView } from "@/components/fortune/fortune-result-view";
import type { FortuneResult, SaveStatus } from "@/components/fortune/types";
import { PremiumPanel, type PremiumConfig } from "@/components/premium/premium-panel";

type ReadingScreenProps = {
  result: FortuneResult;
  save?: SaveStatus;
  /** Where "다시 입력" goes. */
  inputHref?: string;
  saveRetryHref?: string;
  /** Result shown in place on the input page: "다시 입력" returns to the form. */
  onRestart?: () => void;
  /** Premium reading (an extra service). Omitted when there is no source to recompute from. */
  premium?: PremiumConfig;
  /** Link to the journey. Omitted where a journey makes no sense (acquaintance results). */
  journeyHref?: string;
};

/**
 * The general reading, in full, always. It never reads the journey progress, so it is
 * the same with zero cards. The journey and the premium reading are additions beside it.
 */
export function ReadingScreen({ result, save = "saved", inputHref = "/fortune", saveRetryHref, onRestart, premium, journeyHref }: ReadingScreenProps) {
  const [remaining, setRemaining] = useState<number | null>(premium?.credits?.remaining ?? null);
  const credits = premium?.credits && remaining !== null ? { granted: premium.credits.granted, remaining } : null;

  return (
    <FortuneResultView
      state={{ status: "ready", result, save }}
      inputHref={inputHref}
      saveRetryHref={saveRetryHref}
      onRestart={onRestart}
      journeyHref={journeyHref}
      premiumSlot={premium ? <PremiumPanel source={premium.source} credits={credits} onRemainingChange={setRemaining} result={result} /> : null}
    />
  );
}
