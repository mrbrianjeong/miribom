import { cn } from "@/lib/utils";

import type { BuildingId } from "./village-data";

// Original flat illustrations drawn for this project. Colours come from the
// village tokens in app/globals.css (never hard-coded here).
const FILL: Record<BuildingId, { body: string; roof: string }> = {
  library: { body: "fill-village-library-body", roof: "fill-village-library-roof" },
  shop: { body: "fill-village-shop-body", roof: "fill-village-shop-roof" },
  cafe: { body: "fill-village-cafe-body", roof: "fill-village-cafe-roof" },
  observatory: { body: "fill-village-observatory-body", roof: "fill-village-observatory-roof" },
  atelier: { body: "fill-village-atelier-body", roof: "fill-village-atelier-roof" },
  home: { body: "fill-village-home-body", roof: "fill-village-home-roof" },
};

const OUTLINE = "stroke-foreground/15";
const GLASS = "fill-card";
const DOOR = "fill-foreground/25";

export function BuildingArt({ id, className }: { id: BuildingId; className?: string }) {
  const { body, roof } = FILL[id];
  return (
    <svg viewBox="0 0 120 104" aria-hidden className={cn("h-auto w-full overflow-visible", className)}>
      <ellipse cx="60" cy="98" rx="46" ry="6" className="fill-foreground/10" />
      {id === "library" && (
        <>
          <rect x="16" y="42" width="88" height="54" rx="6" className={cn(body, OUTLINE)} strokeWidth="1.5" />
          <path d="M8 46 L60 12 L112 46 Z" className={cn(roof, OUTLINE)} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="60" cy="34" r="7" className={GLASS} />
          <rect x="50" y="64" width="20" height="32" rx="10" className={DOOR} />
          <rect x="24" y="58" width="16" height="20" rx="4" className={GLASS} />
          <rect x="80" y="58" width="16" height="20" rx="4" className={GLASS} />
        </>
      )}
      {id === "shop" && (
        <>
          <rect x="14" y="40" width="92" height="56" rx="6" className={cn(body, OUTLINE)} strokeWidth="1.5" />
          <rect x="10" y="26" width="100" height="18" rx="4" className={roof} />
          <path
            d="M10 44 h100 v6 q-6.25 8 -12.5 0 q-6.25 8 -12.5 0 q-6.25 8 -12.5 0 q-6.25 8 -12.5 0 q-6.25 8 -12.5 0 q-6.25 8 -12.5 0 q-6.25 8 -12.5 0 q-6.25 8 -12.5 0 Z"
            className={roof}
          />
          <rect x="22" y="62" width="44" height="26" rx="4" className={GLASS} />
          <rect x="76" y="58" width="20" height="38" rx="4" className={DOOR} />
        </>
      )}
      {id === "cafe" && (
        <>
          <rect x="16" y="46" width="88" height="50" rx="8" className={cn(body, OUTLINE)} strokeWidth="1.5" />
          <path d="M10 50 Q60 -4 110 50 Z" className={cn(roof, OUTLINE)} strokeWidth="1.5" />
          <rect x="82" y="14" width="10" height="20" rx="3" className={roof} />
          <rect x="24" y="62" width="30" height="24" rx="12" className={GLASS} />
          <rect x="68" y="60" width="22" height="36" rx="11" className={DOOR} />
        </>
      )}
      {id === "observatory" && (
        <>
          <rect x="34" y="40" width="52" height="56" rx="6" className={cn(body, OUTLINE)} strokeWidth="1.5" />
          <path d="M30 42 Q60 -8 90 42 Z" className={cn(roof, OUTLINE)} strokeWidth="1.5" />
          <rect x="56" y="14" width="8" height="26" rx="4" className={GLASS} />
          <circle cx="60" cy="62" r="8" className={GLASS} />
          <rect x="50" y="74" width="20" height="22" rx="10" className={DOOR} />
          <path d="M96 22 l2 5 5 .5 -4 3.5 1.2 5 -4.2 -2.8 -4.2 2.8 1.2 -5 -4 -3.5 5 -.5z" className="fill-village-shop-roof" />
        </>
      )}
      {id === "atelier" && (
        <>
          <rect x="14" y="44" width="92" height="52" rx="6" className={cn(body, OUTLINE)} strokeWidth="1.5" />
          <path d="M8 48 L30 16 H112 L106 48 Z" className={cn(roof, OUTLINE)} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="50" y="22" width="40" height="14" rx="3" className={GLASS} />
          <rect x="22" y="60" width="26" height="24" rx="4" className={GLASS} />
          <rect x="70" y="58" width="22" height="38" rx="4" className={DOOR} />
          <circle cx="36" cy="72" r="4" className="fill-village-cafe-roof" />
        </>
      )}
      {id === "home" && (
        <>
          <rect x="20" y="46" width="80" height="50" rx="6" className={cn(body, OUTLINE)} strokeWidth="1.5" />
          <rect x="78" y="14" width="12" height="24" rx="2" className={roof} />
          <path d="M10 50 L60 10 L110 50 Z" className={cn(roof, OUTLINE)} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="50" y="64" width="20" height="32" rx="4" className={DOOR} />
          <rect x="28" y="60" width="16" height="16" rx="4" className={GLASS} />
          <rect x="76" y="60" width="16" height="16" rx="4" className={GLASS} />
        </>
      )}
    </svg>
  );
}
