import type { FortuneInput, FortuneResult } from "@/components/fortune/types";
import { calculateSaju } from "@/lib/saju";

import { toBirthInput, toFortuneResult } from "./engine-adapter";

export type FortuneCalculation = { ok: true; result: FortuneResult } | { ok: false; error: string };

/**
 * Sentences reviewed only by AI stay hidden unless SAJU_ALLOW_AI_REVIEWED=true
 * (development only, docs/decisions/interpretation-content.md).
 */
function allowAiReviewed(): boolean {
  return process.env.SAJU_ALLOW_AI_REVIEWED === "true";
}

/** Runs the engine for one subject. Never logs the input (acquaintance data must not persist). */
export function calculateFortune(input: FortuneInput): FortuneCalculation {
  const result = calculateSaju(toBirthInput(input), { allowAiReviewed: allowAiReviewed() });
  if (!result.ok) return { ok: false, error: result.error.message };
  return { ok: true, result: toFortuneResult(result.value, { type: input.subject, name: input.name }) };
}
