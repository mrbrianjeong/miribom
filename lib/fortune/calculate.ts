import type { FortuneInput, FortuneResult } from "@/components/fortune/types";
import { calculateSaju } from "@/lib/saju";

import { toBirthInput, toFortuneResult } from "./engine-adapter";

export type FortuneCalculation = { ok: true; result: FortuneResult } | { ok: false; error: string };

/**
 * The general reading always shows. There is no human-approval step: AI-reviewed
 * sentences are used directly (docs/decisions/interpretation-content.md, 2026-12-17 update).
 */
export function calculateFortune(input: FortuneInput): FortuneCalculation {
  const result = calculateSaju(toBirthInput(input), { allowAiReviewed: true });
  if (!result.ok) return { ok: false, error: result.error.message };
  return { ok: true, result: toFortuneResult(result.value, { type: input.subject, name: input.name }) };
}
