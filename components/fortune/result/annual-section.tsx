import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

import type { AnnualFortune, LuckPillar } from "../types";
import { ResultSection, ResultSubheading } from "./result-section";

export function AnnualSection({ annual, currentLuck }: { annual: AnnualFortune; currentLuck: LuckPillar | null }) {
  return (
    <ResultSection
      id="annual"
      title={`${annual.year}년 세운`}
      description="한 해의 기운이 내 원국과 어떻게 만나는지 근거와 함께 보여 드려요."
      action={
        <span className="text-2xl font-semibold leading-none" lang="zh-Hant">
          {annual.ganZhi}
        </span>
      }
    >
      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">천간 {annual.stemTenGod}</Badge>
        <Badge variant="secondary">지지 {annual.branchTenGod}</Badge>
        {currentLuck && (
          <Badge variant="outline">
            대운 <span lang="zh-Hant">{currentLuck.ganZhi}</span>
          </Badge>
        )}
      </div>
      <p className="text-sm/relaxed">{annual.summary}</p>
      <Separator />
      <div className="flex flex-col gap-3">
        <ResultSubheading>판정과 근거</ResultSubheading>
        <ul className="flex flex-col gap-3">
          {annual.findings.map((finding) => (
            <li key={finding.id} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <p className="text-sm/relaxed">{finding.text}</p>
              <Badge variant="outline" className="shrink-0">
                {finding.basis}
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    </ResultSection>
  );
}
