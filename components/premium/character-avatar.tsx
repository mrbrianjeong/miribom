import { cn } from "@/lib/utils";

import { GuideFace } from "../village/guide-art";
import { GUIDE_BY_ID, type GuideId } from "../village/guides";

export type CharacterView = { id: string; name: string; image: string; imageAlt: string };

/**
 * A character's face in a round gold frame. Guides with an expression strip change faces by mood;
 * the mascot (no strip) falls back to its portrait.
 */
export function CharacterAvatar({
  character,
  face = 0,
  className,
}: {
  character: CharacterView;
  /** 0 smile, 1 happy, 2 wink, 3 laugh. */
  face?: 0 | 1 | 2 | 3;
  className?: string;
}) {
  const guide = GUIDE_BY_ID[character.id as GuideId];
  if (guide?.faces) {
    return <GuideFace guide={guide} index={face} className={cn("rounded-full", className)} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={character.image}
      alt=""
      className={cn("aspect-square shrink-0 rounded-full bg-white object-cover object-top ring-1 ring-village-gold/70", className)}
    />
  );
}
