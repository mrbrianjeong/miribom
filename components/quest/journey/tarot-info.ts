import { MAJOR_ARCANA, tarotSrc } from "@/components/village/village-data";
import { TAROT_IDS, type TarotId } from "@/lib/quest/types";

/** Korean name and picture of a tarot card (the id order is the card number). */
export function tarotInfo(id: TarotId): { no: number; ko: string; src: string } {
  const no = TAROT_IDS.indexOf(id);
  return { no, ko: MAJOR_ARCANA[no].ko, src: tarotSrc(no) };
}
