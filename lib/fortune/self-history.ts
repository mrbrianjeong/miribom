import type { SupabaseClient } from "@supabase/supabase-js";

import type { FortuneHistoryItem, FortuneInput } from "@/components/fortune/types";

import { type FortuneCalculation, calculateFortune } from "./calculate";
import { loadSelfInput } from "./self-input";

function birthSummary(input: FortuneInput): string {
  const date = input.birthDate.replaceAll("-", ".");
  const calendar = input.calendar === "lunar" ? (input.isLeapMonth ? "음력 윤달" : "음력") : "양력";
  return `${date} ${calendar} · ${input.birthTime ?? "시간 모름"} · ${input.gender}`;
}

/** YYYY-MM-DD in Korea time from a timestamptz string. */
function koreanDate(timestamp: string): string {
  return new Date(timestamp).toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
}

export type SelfFortuneSnapshot = {
  input: FortuneInput;
  calculation: FortuneCalculation;
  /** YYYY-MM-DD the input was last saved, or "" when unknown. */
  savedOn: string;
};

/**
 * The signed-in user's saved self input and its calculation, or null when
 * nothing is saved. Only the self input is stored (one row per user);
 * acquaintance results never appear here.
 */
export async function loadSelfFortune(supabase: SupabaseClient, userId: string): Promise<SelfFortuneSnapshot | null> {
  const input = await loadSelfInput(supabase, userId);
  if (!input) return null;

  const { data } = await supabase
    .from("self_fortune_inputs")
    .select("updated_at")
    .eq("user_id", userId)
    .maybeSingle<{ updated_at: string }>();

  return { input, calculation: calculateFortune(input), savedOn: data ? koreanDate(data.updated_at) : "" };
}

/** History entries for a snapshot: one item, or none when the calculation failed. */
export function historyOf(snapshot: SelfFortuneSnapshot | null): FortuneHistoryItem[] {
  if (!snapshot || !snapshot.calculation.ok) return [];
  const { input, calculation } = snapshot;
  const { result } = calculation;
  return [
    {
      id: "self",
      name: input.name,
      birthSummary: birthSummary(input),
      year: result.annual.year,
      ganZhi: result.annual.ganZhi,
      zodiacAnimal: result.zodiac.animal,
      headline: result.annual.summary,
      viewedAt: snapshot.savedOn,
    },
  ];
}

export async function loadSelfHistory(supabase: SupabaseClient, userId: string): Promise<FortuneHistoryItem[]> {
  return historyOf(await loadSelfFortune(supabase, userId));
}
