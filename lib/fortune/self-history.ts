import type { SupabaseClient } from "@supabase/supabase-js";

import type { FortuneHistoryItem, FortuneInput } from "@/components/fortune/types";

import { calculateFortune } from "./calculate";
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

/**
 * The signed-in user's saved results, newest first. Only the self input is
 * stored (one row per user), so this is at most one item. Acquaintance results
 * are never stored and never appear here.
 */
export async function loadSelfHistory(supabase: SupabaseClient, userId: string): Promise<FortuneHistoryItem[]> {
  const input = await loadSelfInput(supabase, userId);
  if (!input) return [];
  const calculation = calculateFortune(input);
  if (!calculation.ok) return [];

  const { data } = await supabase
    .from("self_fortune_inputs")
    .select("updated_at")
    .eq("user_id", userId)
    .maybeSingle<{ updated_at: string }>();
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
      viewedAt: data ? koreanDate(data.updated_at) : "",
    },
  ];
}
