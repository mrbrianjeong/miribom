// Thin wrappers over the premium credit functions (supabase/migrations/20261217120000_create_premium_credits.sql).
// All accounting happens in the database; this file only calls it.

import type { SupabaseClient } from "@supabase/supabase-js";

export const FREE_CREDITS = 10;

export type PremiumCredits = { granted: number; used: number; remaining: number };

export type Reservation =
  | { status: "ok"; token: string; remaining: number }
  | { status: "exhausted" | "busy" }
  | { status: "error" };

/** The caller's credits, creating the 10-credit row on first access. null when the lookup failed. */
export async function loadCredits(supabase: SupabaseClient): Promise<PremiumCredits | null> {
  const { data, error } = await supabase.rpc("get_premium_credits");
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) return null;
  return { granted: row.granted, used: row.used, remaining: row.remaining };
}

export async function reserveCredit(supabase: SupabaseClient): Promise<Reservation> {
  const { data, error } = await supabase.rpc("reserve_premium_credit");
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) return { status: "error" };
  if (row.status === "ok" && typeof row.token === "string") {
    return { status: "ok", token: row.token, remaining: row.remaining };
  }
  if (row.status === "exhausted" || row.status === "busy") return { status: row.status };
  return { status: "error" };
}

/** Spends the reserved credit. Returns the remaining count, or null when the reservation was no longer valid. */
export async function commitCredit(supabase: SupabaseClient, token: string): Promise<number | null> {
  const { data, error } = await supabase.rpc("commit_premium_credit", { p_token: token });
  return error || typeof data !== "number" ? null : data;
}

export async function releaseCredit(supabase: SupabaseClient, token: string): Promise<void> {
  await supabase.rpc("release_premium_credit", { p_token: token });
}
