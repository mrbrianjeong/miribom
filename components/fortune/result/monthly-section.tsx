import { Badge } from "@/components/ui/badge";

import { ReadingText } from "../reading-text";
import type { MonthlyFortune } from "../types";
import { ResultSection } from "./result-section";

/** "2027-02-04 11:46" → "2/4 11:46" */
function shortDateTime(value: string): string {
  const [date, time] = value.split(" ");
  const [, month, day] = date.split("-");
  return `${Number(month)}/${Number(day)}${time ? ` ${time}` : ""}`;
}

export function MonthlyBody({ months, columns = true }: { months: MonthlyFortune[]; columns?: boolean }) {
  return (
    <ol className={columns ? "grid gap-3 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-4" : "grid gap-3"}>
      {months.map((month) => (
        <li
          key={month.startsAt}
          className="flex flex-col gap-1.5 rounded-lg border p-3 sm:rounded-none sm:border-0 sm:border-b sm:p-0 sm:pb-4 sm:[&:nth-last-child(-n+2)]:border-0"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold" lang="zh-Hant">
              {month.ganZhi}
            </span>
            <span className="text-xs text-muted-foreground">
              {shortDateTime(month.startsAt)} – {shortDateTime(month.endsAt)}
            </span>
            <Badge variant="secondary" className="ml-auto">
              {month.tenGod}
            </Badge>
          </div>
          <ReadingText text={month.text} />
        </li>
      ))}
    </ol>
  );
}

export function MonthlySection({ months }: { months: MonthlyFortune[] }) {
  return (
    <ResultSection
      id="monthly"
      title="12개월 월운"
      description="달은 절기가 들어오는 시각에 바뀌어요. 그래서 양력 1일과 시작일이 달라요."
    >
      <MonthlyBody months={months} />
    </ResultSection>
  );
}
