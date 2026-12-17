// 판정 결과를 테마 다섯 개로 묶고 lib/saju/content의 문장 조각으로 풀이를 조립한다.
// 기본값은 사람이 승인(approved)한 조각만 쓴다. allowAiReviewed는 개발용이다.

import { ALL_FRAGMENTS } from "./content";
import type { Fragment } from "./content/fragment";
import { PILLAR_THEME, THEMES, themesOfGroup, type Gender, type Theme } from "./knowledge/themes";
import type { AnnualFortune, MonthlyFortune, NatalChart, Reading, ReadingLine, ThemeReading, ZodiacInfo } from "./types";

type Picker = {
  line(key: string, theme: Theme | null, evidence: string): ReadingLine | null;
  missingKeys(): string[];
};

function createPicker(fragments: readonly Fragment[], allowAiReviewed: boolean): Picker {
  const missing: string[] = [];
  const allowed = (f: Fragment) => f.review.status === "approved" || (allowAiReviewed && f.review.status === "ai_reviewed");
  return {
    line(key, theme, evidence) {
      const fragment = fragments.find((f) => f.key === key && (theme === null || f.theme === theme) && allowed(f));
      if (!fragment) {
        const slot = theme === null ? key : `${key}@${theme}`;
        if (!missing.includes(slot)) missing.push(slot);
        return null;
      }
      return { text: fragment.text, fragmentKey: fragment.key, reviewStatus: fragment.review.status, evidence };
    },
    missingKeys: () => [...missing],
  };
}

function compact<T>(items: (T | null)[]): T[] {
  return items.filter((x): x is T => x !== null);
}

/** 같은 신살이 여러 기준으로 걸리면 근거를 합쳐 한 줄로 만든다. */
function groupByShinsal<T extends { shinsal: string; evidence: string }>(hits: T[]): { shinsal: string; evidence: string }[] {
  const grouped = new Map<string, string[]>();
  for (const h of hits) grouped.set(h.shinsal, [...(grouped.get(h.shinsal) ?? []), h.evidence]);
  return [...grouped].map(([shinsal, evidence]) => ({ shinsal, evidence: evidence.join(", ") }));
}

export type ReadingContext = {
  natal: NatalChart;
  annual: AnnualFortune;
  monthly: Omit<MonthlyFortune, "text">[];
  zodiac: ZodiacInfo;
  gender: Gender;
};

export function assembleReading(
  ctx: ReadingContext,
  options: { allowAiReviewed?: boolean; fragments?: readonly Fragment[] } = {},
): { reading: Reading; monthly: MonthlyFortune[] } {
  const allowAiReviewed = options.allowAiReviewed ?? false;
  const picker = createPicker(options.fragments ?? ALL_FRAGMENTS, allowAiReviewed);
  const { natal, annual, zodiac } = ctx;
  const dayStem = natal.pillars.day.stem;
  const emphasizedThemes = themesOfGroup(annual.stemTenGodGroup, ctx.gender);

  const themes: ThemeReading[] = THEMES.map((theme) => {
    const lines: (ReadingLine | null)[] = [
      picker.line(`annual.stem.tenGod.${annual.stemTenGod}`, theme, `세운 천간 ${annual.stem}은 일간 ${dayStem}에게 ${annual.stemTenGod}`),
    ];
    let ruleHits = 0;
    for (const r of annual.relations) {
      if (PILLAR_THEME[r.position] !== theme) continue;
      ruleHits += 1;
      lines.push(picker.line(`annual.${r.target}.${r.kind}.${r.position}`, null, r.evidence));
    }
    if (ruleHits === 0) {
      lines.push(picker.line(`theme.neutral.${theme}`, theme, `${theme} 자리와 세운 사이에 걸린 합충 관계가 없음`));
    }
    return { theme, emphasized: emphasizedThemes.includes(theme), lines: compact(lines) };
  });

  const annualLifeStage = picker.line(
    `annual.lifeStage.${annual.lifeStage}`,
    null,
    `일간 ${dayStem} 기준 세운 지지 ${annual.branch}의 십이운성은 ${annual.lifeStage}`,
  );
  const annualShinsal = compact(
    groupByShinsal(annual.shinsal).map((s) => picker.line(`annual.shinsal.${s.shinsal}`, null, `${s.shinsal}: ${s.evidence}`)),
  );
  const natalShinsal = compact(
    groupByShinsal(natal.shinsal).map((s) => picker.line(`natal.shinsal.${s.shinsal}`, null, `${s.shinsal}: ${s.evidence}`)),
  );
  const zodiacLine = picker.line(`zodiac.${zodiac.branch}`, null, `입춘 기준 연지 ${zodiac.branch}(${zodiac.animal}띠)`);
  const samjaeLine = picker.line(
    `samjae.${zodiac.samjae ?? "none"}`,
    null,
    zodiac.samjae ? `${zodiac.animal}띠는 2027년 ${annual.branch}년에 ${zodiac.samjae}` : `${zodiac.animal}띠는 2027년 삼재에 해당하지 않음`,
  );
  const monthly: MonthlyFortune[] = ctx.monthly.map((m) => ({
    ...m,
    text: picker.line(`monthly.tenGod.${m.stemTenGod}`, null, `월운 천간 ${m.stem}은 일간 ${dayStem}에게 ${m.stemTenGod}`),
  }));

  return {
    reading: {
      themes,
      annualLifeStage,
      annualShinsal,
      natalShinsal,
      zodiac: zodiacLine,
      samjae: samjaeLine,
      gate: { mode: allowAiReviewed ? "allow_ai_reviewed" : "approved_only", missingKeys: picker.missingKeys() },
    },
    monthly,
  };
}
