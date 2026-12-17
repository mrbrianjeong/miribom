// Bridges the screen contract (components/fortune/types) and the saju engine (lib/saju).
// Pure functions only: no I/O, no logging, so acquaintance data never leaves memory.

import {
  BIRTH_REGIONS,
  type BirthRegion,
  type FortuneInput,
  type FortuneResult,
  type FortuneSubject,
  type NatalPillar,
} from "@/components/fortune/types";
import { BRANCH_INFO, STEM_INFO } from "@/lib/saju/knowledge/core";
import {
  PROVINCES,
  type BirthInput,
  type JeolInfo,
  type LocalTime,
  type PillarDetail,
  type Province,
  type ReadingLine,
  type SajuReport,
} from "@/lib/saju";

/** Shown where no reviewed sentence is available yet for a rule hit. */
export const PENDING_TEXT = "이 풀이는 검수를 마친 뒤에 보여 드릴게요.";

// BIRTH_REGIONS (screen) and PROVINCES (engine) list the same 17 regions in the same order.
function toProvince(region: BirthRegion | null): Province | null {
  if (region === null) return null;
  const index = BIRTH_REGIONS.indexOf(region);
  return index < 0 ? null : PROVINCES[index];
}

function toRegion(province: Province): BirthRegion {
  return BIRTH_REGIONS[PROVINCES.indexOf(province)];
}

export function toBirthInput(input: FortuneInput): BirthInput {
  const [year, month, day] = input.birthDate.split("-").map(Number);
  const time = input.birthTime === null ? null : (() => {
    const [hour, minute] = input.birthTime.split(":").map(Number);
    return { hour, minute };
  })();
  return {
    calendar: input.calendar,
    year,
    month,
    day,
    isLeapMonth: input.calendar === "lunar" && input.isLeapMonth,
    time,
    gender: input.gender,
    birthplace: toProvince(input.birthRegion),
  };
}

const pad = (n: number) => String(n).padStart(2, "0");
const formatDate = (d: { year: number; month: number; day: number }) => `${d.year}-${pad(d.month)}-${pad(d.day)}`;
const formatLocal = (t: LocalTime) => `${formatDate(t)} ${pad(t.hour)}:${pad(t.minute)}`;
const formatJeol = (j: JeolInfo) => j.kst.replace("T", " ");

function formatOffset(minutes: number): string {
  return `UTC+${Math.floor(minutes / 60)}:${pad(minutes % 60)}`;
}

function toPillar(p: PillarDetail): NatalPillar {
  return {
    position: p.position,
    stem: {
      char: p.stem,
      hangul: STEM_INFO[p.stem].hangul,
      element: p.stemElement,
      yinYang: p.stemYinYang,
      tenGod: p.stemTenGod,
    },
    branch: {
      char: p.branch,
      hangul: BRANCH_INFO[p.branch].hangul,
      element: p.branchElement,
      yinYang: p.branchYinYang,
      tenGod: p.branchTenGod,
    },
    hiddenStems: p.hiddenStems.map(({ stem, role, days }) => ({ stem, role, days })),
    lifeStage: p.lifeStage,
  };
}

function texts(lines: (ReadingLine | null)[]): string[] {
  return lines.filter((l): l is ReadingLine => l !== null).map((l) => l.text);
}

export function toFortuneResult(report: SajuReport, subject: { type: FortuneSubject; name: string }): FortuneResult {
  const { birth, natal, daeun, annual, monthly, zodiac, reading, notices } = report;
  const p = natal.pillars;
  const pillars = [p.hour, p.day, p.month, p.year].filter((x): x is PillarDetail => x !== null).map(toPillar);

  const lineByEvidence = new Map<string, string>();
  for (const theme of reading.themes) for (const line of theme.lines) lineByEvidence.set(line.evidence, line.text);

  const lunar = birth.lunarInput;
  const typedDate = lunar ? `음력 ${formatDate(lunar)}${lunar.isLeapMonth ? "(윤달)" : ""}` : formatDate(birth.solarDate);
  const legal = birth.legalTime;

  const daeunIndex = daeun.current2027
    ? daeun.periods.findIndex((period) => period.index === daeun.current2027?.index)
    : -1;

  const zodiacText = texts([reading.zodiac, reading.samjae]).join(" ");

  return {
    subject,
    natal: {
      pillars,
      hourKnown: p.hour !== null,
      elementCounts: natal.elements,
      relations: natal.relations.map((r) => ({ label: `${r.chars.join("")} ${r.kind}`, basis: r.evidence })),
      shinsal: natal.shinsal.map((s) => ({ label: s.shinsal, basis: s.evidence })),
    },
    correction: {
      inputDateTime: legal ? `${typedDate} ${pad(legal.hour)}:${pad(legal.minute)}` : null,
      solarDate: formatDate(birth.solarDate),
      regionLabel: toRegion(birth.birthplace),
      regionDefaulted: birth.birthplaceDefaulted,
      standardTime: formatOffset(birth.standardOffsetMinutes),
      daylightSaving: birth.dstCorrectionMinutes !== 0 ? `서머타임 적용 (${birth.dstCorrectionMinutes}분)` : null,
      longitudeMinutes: birth.timeKnown ? birth.longitudeCorrectionMinutes : null,
      correctedDateTime: birth.correctedTime ? formatLocal(birth.correctedTime) : null,
      ziHour:
        birth.ziHour === "야자시"
          ? "야자시: 일주는 당일, 시주는 다음 날 자시"
          : birth.ziHour === "자시"
            ? "자시: 일주와 시주 모두 당일"
            : null,
      notices: notices
        .filter((n) => n.code !== "for_fun" && n.code !== "birthplace_default")
        .map((n) => n.message),
    },
    luck: {
      startAge: daeun.startAge,
      direction: daeun.direction,
      pillars: daeun.periods.map((period) => ({
        startAge: period.startAge.years,
        ganZhi: period.ganZhi,
        stemTenGod: period.stemTenGod,
        branchTenGod: period.branchTenGod,
      })),
      currentIndex: daeunIndex < 0 ? null : daeunIndex,
    },
    annual: {
      year: annual.year,
      ganZhi: annual.ganZhi,
      stemTenGod: annual.stemTenGod,
      branchTenGod: annual.branchTenGod,
      summary: reading.annualLifeStage?.text ?? PENDING_TEXT,
      findings: [
        ...annual.relations.map((r, i) => ({
          id: `relation-${i}`,
          text: lineByEvidence.get(r.evidence) ?? PENDING_TEXT,
          basis: r.evidence,
        })),
        ...reading.annualShinsal.map((line, i) => ({ id: `shinsal-${i}`, text: line.text, basis: line.evidence })),
      ],
    },
    themes: reading.themes.map((t) => {
      const paragraphs = texts(t.lines);
      return {
        theme: t.theme,
        paragraphs: paragraphs.length > 0 ? [paragraphs.join(" ")] : [PENDING_TEXT],
        basis: t.lines.map((l) => l.evidence),
      };
    }),
    months: monthly.map((m) => ({
      ganZhi: m.ganZhi,
      label: `${m.branch}월`,
      startsAt: formatJeol(m.start),
      endsAt: formatJeol(m.end),
      tenGod: m.stemTenGod,
      text: m.text?.text ?? PENDING_TEXT,
    })),
    zodiac: {
      branch: zodiac.branch,
      animal: zodiac.animal,
      samjae: zodiac.samjae,
      text: zodiacText || PENDING_TEXT,
    },
  };
}
