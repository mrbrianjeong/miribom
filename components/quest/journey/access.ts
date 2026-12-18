import { loadSelfFortune } from "@/lib/fortune/self-history";
import { createClient } from "@/lib/supabase/server";

export type JourneyAccess = "guest" | "needs-input" | "ready";

/** Who is looking: a guest, someone who has not entered a birth date yet, or a user with a saved reading. */
export async function loadJourneyAccess(): Promise<{ access: JourneyAccess; name?: string }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { access: "guest" };

  const snapshot = await loadSelfFortune(supabase, userId);
  if (!snapshot || !snapshot.calculation.ok) return { access: "needs-input" };
  return { access: "ready", name: snapshot.calculation.result.subject.name };
}

/** Journey screens need a saved reading. Guests go to sign-in, people without one go to the input form. */
export async function requireJourney(next: string): Promise<{ name: string }> {
  const { redirect } = await import("next/navigation");
  const { access, name } = await loadJourneyAccess();
  if (access === "guest") redirect(`/auth/login?next=${next}`);
  if (access === "needs-input") redirect("/fortune");
  return { name: name ?? "" };
}
