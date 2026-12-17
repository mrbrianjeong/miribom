/**
 * Placeholder the engine adapter sends when no approved sentence exists yet.
 * Kept in sync with lib/fortune/engine-adapter.ts by a test; screens show it as
 * "검수 후 공개" instead of raw text. Lives here so client components do not
 * import the engine.
 */
export const PENDING_TEXT = "이 풀이는 검수를 마친 뒤에 보여 드릴게요.";

export function isPendingText(text: string): boolean {
  return text === PENDING_TEXT;
}
