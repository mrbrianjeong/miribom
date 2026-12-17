import {
  BookOpenIcon,
  CompassIcon,
  PawPrintIcon,
  StarIcon,
  TelescopeIcon,
} from "lucide-react";

import { ELEMENTS } from "@/lib/saju/knowledge/core";

import type { CardId } from "./village-data";
import { AnnualBody } from "../fortune/result/annual-section";
import { CorrectionBody } from "../fortune/result/correction-section";
import { LuckBody, luckDescription } from "../fortune/result/luck-section";
import { MonthlyBody } from "../fortune/result/monthly-section";
import { NatalChartBody } from "../fortune/result/natal-chart-section";
import { ResultSubheading } from "../fortune/result/result-section";
import { THEME_ICON, ThemeParagraphs } from "../fortune/result/themes-section";
import { ZodiacBody } from "../fortune/result/zodiac-section";
import type { FortuneResult, Theme } from "../fortune/types";

export type CardBack = {
  /** Evidence chips: facts already in the result (rule hits, ten gods, pillars). */
  chips: string[];
  /** Short explanation of how to read the front. UI copy, not a fortune sentence. */
  note?: string;
};

export type CardContent = {
  title: string;
  icon: React.ReactNode;
  /** The front, split into pages so each one fits a single screen. */
  pages: { label: string; node: React.ReactNode }[];
  back: CardBack;
};

const THEME_OF_CARD: Partial<Record<CardId, Theme>> = {
  wealth: "재물",
  career: "커리어",
  love: "연애",
  relations: "관계",
  growth: "자기계발",
};

const THEME_NOTE = "세운과 원국의 십성을 다섯 가지 테마로 묶어 풀이해요. 칩은 그 풀이가 나온 근거예요.";

function elementSummary(result: FortuneResult): string[] {
  const counts = result.natal.elementCounts;
  const max = Math.max(...ELEMENTS.map((e) => counts[e]));
  const top = ELEMENTS.filter((e) => counts[e] === max);
  const none = ELEMENTS.filter((e) => counts[e] === 0);
  return [`오행 가장 많음 ${top.join("·")} (${max})`, ...none.map((e) => `${e} 없음`)];
}

/** Builds one card's front and back from the engine result. Nothing is computed here beyond reading it. */
export function buildCard(card: CardId, result: FortuneResult): CardContent {
  const { natal, correction, luck, annual, months, zodiac } = result;

  switch (card) {
    case "natal": {
      const day = natal.pillars.find((p) => p.position === "일");
      return {
        title: "사주 원국",
        icon: <BookOpenIcon className="size-4" />,
        pages: [{ label: "사주 원국", node: <NatalChartBody natal={natal} /> }],
        back: {
          chips: [
            ...(day ? [`일간 ${day.stem.char} (${day.stem.yinYang}${day.stem.element})`] : []),
            ...elementSummary(result),
            ...(natal.hourKnown ? [] : ["시주 제외 (시간 모름)"]),
          ],
          note: "십성은 일간(일주의 천간)을 기준으로, 십이운성은 일간이 각 기둥의 지지에서 어떤 단계인지로 읽어요.",
        },
      };
    }
    case "luck": {
      const current = luck.currentIndex === null ? null : luck.pillars[luck.currentIndex];
      return {
        title: "보정 내역과 대운",
        icon: <CompassIcon className="size-4" />,
        pages: [
          {
            label: "출생 시각 보정",
            node: (
              <div className="flex flex-col gap-3">
                <ResultSubheading>출생 시각 보정</ResultSubheading>
                <CorrectionBody correction={correction} />
              </div>
            ),
          },
          {
            label: "대운",
            node: (
              <div className="flex flex-col gap-3">
                <ResultSubheading>대운 · {luckDescription(luck)}</ResultSubheading>
                <LuckBody luck={luck} year={annual.year} />
              </div>
            ),
          },
        ],
        back: {
          chips: [
            correction.regionDefaulted ? "출생지 미입력, 서울 기준" : correction.regionLabel,
            `표준시 ${correction.standardTime}`,
            ...(correction.longitudeMinutes === null ? [] : [`경도 보정 ${correction.longitudeMinutes}분`]),
            `대운 ${luck.direction}`,
            ...(current ? [`${annual.year}년 대운 ${current.ganZhi}`] : []),
            ...correction.notices,
          ],
          note: "태어난 시각은 당시 표준시와 서머타임, 출생지 경도를 반영해 실제 태양 기준으로 바꿔 계산해요.",
        },
      };
    }
    case "months":
      return {
        title: "12개월 월운",
        icon: <TelescopeIcon className="size-4" />,
        pages: [{ label: "12개월 월운", node: <MonthlyBody months={months} /> }],
        back: {
          chips: ["절기가 들어오는 시각 기준", `${months[0]?.ganZhi} → ${months[months.length - 1]?.ganZhi}`],
          note: "달은 절기가 들어오는 시각에 바뀌어요. 그래서 양력 1일과 시작일이 달라요.",
        },
      };
    case "annual": {
      const currentLuck = luck.currentIndex === null ? null : luck.pillars[luck.currentIndex];
      return {
        title: `${annual.year}년 세운`,
        icon: <StarIcon className="size-4" />,
        pages: [{ label: "세운", node: <AnnualBody annual={annual} currentLuck={currentLuck} /> }],
        back: {
          chips: [`세운 ${annual.ganZhi}`, ...annual.findings.map((f) => f.basis)],
          note: "한 해의 기운(세운)이 내 원국의 어느 글자와 만나는지가 근거예요. 문장 옆 칩과 같아요.",
        },
      };
    }
    case "zodiac":
      return {
        title: "띠와 삼재",
        icon: <PawPrintIcon className="size-4" />,
        pages: [{ label: "띠와 삼재", node: <ZodiacBody zodiac={zodiac} year={annual.year} /> }],
        back: {
          chips: [`입춘 기준 ${zodiac.branch}`, ...(zodiac.samjae ? [zodiac.samjae] : ["삼재 아님"])],
          note: "띠는 설날이 아니라 입춘을 기준으로 정해요.",
        },
      };
    default: {
      const theme = THEME_OF_CARD[card];
      const reading = result.themes.find((t) => t.theme === theme);
      const Icon = theme ? THEME_ICON[theme] : BookOpenIcon;
      return {
        title: theme ?? "풀이",
        icon: <Icon className="size-4" />,
        pages: [{ label: theme ?? "풀이", node: reading ? <ThemeParagraphs reading={reading} /> : null }],
        back: { chips: reading?.basis ?? [], note: THEME_NOTE },
      };
    }
  }
}
