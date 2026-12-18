import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import type { LuckCycles } from "../types";
import { ResultSection } from "./result-section";

export function luckDescription(luck: LuckCycles): string {
  const { years, months } = luck.startAge;
  const startLabel = months > 0 ? `${years}세 ${months}개월` : `${years}세`;
  return `${startLabel}부터 10년마다 바뀌고, ${luck.direction}으로 흘러요.`;
}

export function LuckBody({ luck, year }: { luck: LuckCycles; year: number }) {
  return (
    <ol className="grid grid-cols-4 gap-2 sm:grid-cols-8">
      {luck.pillars.map((pillar, index) => {
        const isCurrent = index === luck.currentIndex;
        return (
          <li
            key={pillar.startAge}
            aria-current={isCurrent ? "true" : undefined}
            className={cn(
              "flex flex-col items-center gap-1 rounded-md border px-1 py-2 text-center",
              isCurrent && "border-primary bg-muted"
            )}
          >
            <span className="text-xs text-muted-foreground">{pillar.startAge}세</span>
            <span className="text-lg font-semibold leading-none" lang="zh-Hant">
              {pillar.ganZhi}
            </span>
            <span className="text-[0.625rem] text-muted-foreground">
              {pillar.stemTenGod}·{pillar.branchTenGod}
            </span>
            {isCurrent && <Badge>{year}</Badge>}
          </li>
        );
      })}
    </ol>
  );
}

export function LuckSection({ luck, year }: { luck: LuckCycles; year: number }) {
  return (
    <ResultSection id="luck" title="대운" description={luckDescription(luck)}>
      <LuckBody luck={luck} year={year} />
    </ResultSection>
  );
}
