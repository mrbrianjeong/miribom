import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import { ReadingText } from "../reading-text";
import type { FortuneResult } from "../types";

/** First card on the result: who, which year, and the one-line takeaway. */
export function SummaryCard({ result }: { result: FortuneResult }) {
  const { annual, zodiac, luck } = result;
  const currentLuck = luck.currentIndex === null ? null : luck.pillars[luck.currentIndex];
  return (
    <Card className="bg-primary text-primary-foreground">
      <CardContent className="flex items-center gap-4">
        <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-foreground/15">
          <span className="text-2xl font-semibold leading-none" lang="zh-Hant">
            {annual.ganZhi}
          </span>
          <span className="mt-1 text-[0.625rem]">{annual.year}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <ReadingText text={annual.summary} className="text-primary-foreground" />
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground">
              {zodiac.animal}띠
            </Badge>
            {zodiac.samjae && (
              <Badge variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground">
                {zodiac.samjae}
              </Badge>
            )}
            {currentLuck && (
              <Badge variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground">
                대운 <span lang="zh-Hant">{currentLuck.ganZhi}</span>
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
