// Orchestrates one premium reading: hold a credit, generate, then spend it only on success.
// Stores nothing about the reading and logs only failure kinds (never prompts or outputs).

import type { SupabaseClient } from "@supabase/supabase-js";

import type { StyleCard } from "./characters";
import { commitCredit, releaseCredit, reserveCredit } from "./credits";
import type { ReadingFacts } from "./facts";
import { type GenerateResult, PremiumGenerationError } from "./openrouter";
import { buildPreparedReading } from "./prepared";
import type { ReadingSection } from "./validate";

export type PremiumReadingResponse =
  | {
      status: "ok";
      /** "ai" was written by the model and cost one credit. "prepared" is the hand-written fallback and cost none. */
      source: "ai" | "prepared";
      character: { id: string; name: string };
      sections: ReadingSection[];
      remaining: number;
    }
  | { status: "exhausted" }
  | { status: "busy" }
  | { status: "no-content" }
  /** The reservation could not be made. No credit was spent. */
  | { status: "unavailable" }
  | { status: "unauthorized" }
  | { status: "invalid-input"; message: string };

export type Generate = (facts: ReadingFacts, character: StyleCard) => Promise<GenerateResult>;

export async function runPremiumReading(args: {
  supabase: SupabaseClient;
  /** null when there is no engine sentence to narrate: the model is not called and nothing is charged. */
  facts: ReadingFacts | null;
  character: StyleCard;
  generate: Generate;
}): Promise<PremiumReadingResponse> {
  const { supabase, facts, character, generate } = args;
  if (!facts) return { status: "no-content" };

  const reservation = await reserveCredit(supabase);
  if (reservation.status !== "ok") {
    return reservation.status === "error" ? { status: "unavailable" } : { status: reservation.status };
  }

  let generated: GenerateResult;
  try {
    generated = await generate(facts, character);
  } catch (e) {
    await releaseCredit(supabase, reservation.token).catch(() => undefined);
    console.error("[premium] generation failed:", e instanceof PremiumGenerationError ? e.kind : "unexpected");
    // The AI reading is not available, so read the prepared one (the engine's own sentences in
    // hand-written framing). It is free: the credit stays unspent.
    return {
      status: "ok",
      source: "prepared",
      character: { id: character.id, name: character.name },
      sections: buildPreparedReading(facts, character.id),
      remaining: reservation.remaining,
    };
  }

  const remaining = await commitCredit(supabase, reservation.token).catch(() => null);
  return {
    status: "ok",
    source: "ai",
    character: { id: character.id, name: character.name },
    sections: generated.sections,
    // If the commit answer was lost the reading is still delivered; the count is refreshed on the next load.
    remaining: remaining ?? Math.max(0, reservation.remaining - 1),
  };
}
