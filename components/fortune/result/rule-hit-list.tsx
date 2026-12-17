import { Badge } from "@/components/ui/badge";

import type { RuleHit } from "../types";

/** Rule label with its evidence next to it. */
export function RuleHitList({ hits, emptyText }: { hits: RuleHit[]; emptyText: string }) {
  if (hits.length === 0) {
    return <p className="text-xs/relaxed text-muted-foreground">{emptyText}</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {hits.map((hit) => (
        <li key={`${hit.label}-${hit.basis}`} className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">{hit.label}</span>
          <Badge variant="outline">{hit.basis}</Badge>
        </li>
      ))}
    </ul>
  );
}
