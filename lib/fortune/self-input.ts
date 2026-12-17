import type { SupabaseClient } from "@supabase/supabase-js";

import { BIRTH_REGIONS, type BirthRegion, type FortuneInput } from "@/components/fortune/types";

const TABLE = "self_fortune_inputs";

type Row = {
  name: string;
  calendar: "solar" | "lunar";
  birth_date: string;
  is_leap_month: boolean;
  birth_time: string | null;
  gender: "남" | "여";
  birth_region: string | null;
};

function toRow(input: FortuneInput): Row {
  return {
    name: input.name,
    calendar: input.calendar,
    birth_date: input.birthDate,
    is_leap_month: input.isLeapMonth,
    birth_time: input.birthTime,
    gender: input.gender,
    birth_region: input.birthRegion,
  };
}

function fromRow(row: Row): FortuneInput {
  return {
    subject: "self",
    name: row.name,
    calendar: row.calendar,
    birthDate: row.birth_date,
    isLeapMonth: row.is_leap_month,
    birthTime: row.birth_time,
    gender: row.gender,
    birthRegion: (BIRTH_REGIONS as readonly string[]).includes(row.birth_region ?? "")
      ? (row.birth_region as BirthRegion)
      : null,
  };
}

/** The user's saved self input, or null when none is saved (or it cannot be read). */
export async function loadSelfInput(supabase: SupabaseClient, userId: string): Promise<FortuneInput | null> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("name, calendar, birth_date, is_leap_month, birth_time, gender, birth_region")
    .eq("user_id", userId)
    .maybeSingle<Row>();
  if (error || !data) return null;
  return fromRow(data);
}

/** Saves the self input. Update first, insert when no row exists (user_id is not updatable). */
export async function saveSelfInput(supabase: SupabaseClient, userId: string, input: FortuneInput): Promise<boolean> {
  const row = toRow(input);
  const updated = await supabase.from(TABLE).update(row).eq("user_id", userId).select("user_id");
  if (updated.error) return false;
  if (updated.data.length > 0) return true;
  const inserted = await supabase.from(TABLE).insert({ user_id: userId, ...row });
  return !inserted.error;
}
