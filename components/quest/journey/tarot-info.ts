import { tarotCard } from "@/lib/quest/tarot";
import type { TarotId } from "@/lib/quest/types";

/** Korean name of a tarot card (names and pictures live in the destiny workstream). */
export function tarotInfo(id: TarotId): { ko: string } {
  return { ko: tarotCard(id).ko };
}
