import { cn } from "@/lib/utils";

import type { GuideInfo } from "./guides";

/** One of the four expressions cut from the guide's face strip. */
export function GuideFace({ guide, index, className }: { guide: GuideInfo; index: 0 | 1 | 2 | 3; className?: string }) {
  if (!guide.faces) return null;
  return (
    <span
      role="img"
      aria-label={`${guide.name}의 표정`}
      style={{ backgroundImage: `url(${guide.faces})`, backgroundSize: "400% 100%", backgroundPosition: `${(index * 100) / 3}% 0` }}
      className={cn("inline-block aspect-square shrink-0 rounded-xl bg-white bg-no-repeat ring-1 ring-village-gold/70", className)}
    />
  );
}

/** One of the three action poses cut from the guide's pose strip. */
export function GuidePose({ guide, index, className }: { guide: GuideInfo; index: 0 | 1 | 2; className?: string }) {
  if (!guide.poses) return null;
  return (
    <span
      role="img"
      aria-label={`${guide.name}의 포즈`}
      style={{ backgroundImage: `url(${guide.poses})`, backgroundSize: "300% 100%", backgroundPosition: `${index * 50}% 0` }}
      className={cn("inline-block aspect-[75/72] shrink-0 bg-no-repeat", className)}
    />
  );
}
