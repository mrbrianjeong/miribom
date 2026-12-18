import { BriefcaseIcon, HeartIcon, type LucideIcon, SproutIcon, UsersIcon, WalletIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

import { ReadingText } from "../reading-text";
import type { Theme, ThemeReading } from "../types";
import { ResultSection } from "./result-section";

export const THEME_ICON: Record<Theme, LucideIcon> = {
  연애: HeartIcon,
  커리어: BriefcaseIcon,
  재물: WalletIcon,
  관계: UsersIcon,
  자기계발: SproutIcon,
};

/** Paragraphs of one theme (no card chrome), shared by the list and the village cards. */
export function ThemeParagraphs({ reading }: { reading: ThemeReading }) {
  return (
    <div className="flex flex-col gap-2">
      {reading.paragraphs.map((paragraph, i) => (
        <ReadingText key={i} text={paragraph} />
      ))}
    </div>
  );
}

export function ThemesSection({ themes }: { themes: ThemeReading[] }) {
  return (
    <ResultSection id="themes" title="테마별 풀이" description="세운과 원국의 십성을 다섯 가지 테마로 묶어 풀이했어요.">
      <div className="grid gap-3 sm:grid-cols-2">
        {themes.map((reading) => {
          const Icon = THEME_ICON[reading.theme];
          return (
            <Card key={reading.theme} size="sm" className="bg-muted/40">
              <CardHeader>
                <CardTitle role="heading" aria-level={3} className="flex items-center gap-2">
                  <Icon aria-hidden className="size-4 text-primary" />
                  {reading.theme}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ThemeParagraphs reading={reading} />
              </CardContent>
              {reading.basis.length > 0 && (
                <CardFooter className="flex flex-wrap gap-1.5">
                  {reading.basis.map((basis) => (
                    <Badge key={basis} variant="outline">
                      {basis}
                    </Badge>
                  ))}
                </CardFooter>
              )}
            </Card>
          );
        })}
      </div>
    </ResultSection>
  );
}
