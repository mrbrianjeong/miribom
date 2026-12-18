/**
 * Placeholder the engine adapter sends when no sentence exists for a slot.
 * Kept in sync with lib/fortune/engine-adapter.ts by a test; screens show it as a short note
 * instead of raw text. Lives here so client components do not
 * import the engine.
 */
export const PENDING_TEXT = "이 항목은 준비된 풀이 문장이 없어요.";

export function isPendingText(text: string): boolean {
  return text === PENDING_TEXT;
}
