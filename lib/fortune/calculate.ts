import type { FortuneInput, FortuneResult } from "@/components/fortune/types";
import { calculateSaju } from "@/lib/saju";

import { toBirthInput, toFortuneResult } from "./engine-adapter";

export type FortuneCalculation = { ok: true; result: FortuneResult } | { ok: false; error: string };

/**
 * The general reading must always show, so sentences that only the AI has reviewed
 * (ai_reviewed) are used by default. Set SAJU_REQUIRE_APPROVED=true to show only
 * human-approved sentences again (docs/decisions/interpretation-content.md, 2026-12-17 update).
 */
function allowAiReviewed(): boolean {
  return process.env.SAJU_REQUIRE_APPROVED !== "true";
}

/** Runs the engine for one subject. Never logs the input (acquaintance data must not persist). */
export function calculateFortune(input: FortuneInput): FortuneCalculation {
  const result = calculateSaju(toBirthInput(input), { allowAiReviewed: allowAiReviewed() });
  if (!result.ok) return { ok: false, error: result.error.message };
  return { ok: true, result: toFortuneResult(result.value, { type: input.subject, name: input.name }) };
}
