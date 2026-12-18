import { Badge } from "@/components/ui/badge";

import { ReadingText } from "../reading-text";
import type { ZodiacInfo } from "../types";
import { ResultSection } from "./result-section";

export function ZodiacBody({ zodiac, year }: { zodiac: ZodiacInfo; year: number }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-3xl font-semibold leading-none" lang="zh-Hant">
          {zodiac.branch}
        </span>
        <span className="text-base font-medium">{zodiac.animal}띠</span>
        <Badge variant="secondary">{zodiac.samjae ? `${year}년 ${zodiac.samjae}` : `${year}년 삼재 아님`}</Badge>
      </div>
      <ReadingText text={zodiac.text} />
    </div>
  );
}

export function ZodiacSection({ zodiac, year }: { zodiac: ZodiacInfo; year: number }) {
  return (
    <ResultSection id="zodiac" title="띠와 삼재" description="띠는 입춘을 기준으로 정해요.">
      <ZodiacBody zodiac={zodiac} year={year} />
    </ResultSection>
  );
}
