// 대운, 2027 丁未 세운과 원국 판정, 壬寅–癸丑 12개월 월운, 띠와 삼재.

import { JEOLS, jeolIndexAt, jeolsOfSajuYear } from "./calendar/solar-terms";
import { jeolInfo, monthPillarOf, pillarIndex, pillarOf, yearPillarOf, type FourPillars, type Pillar } from "./chart";
import { BRANCH_INFO, lifeStageOf, STEM_INFO, tenGodOf, tenGodOfBranch, type Branch } from "./knowledge/core";
import { branchRelations, stemRelations } from "./knowledge/relations";
import { BY_DAY_STEM, gongmangOf, triadShinsalBranch } from "./knowledge/shinsal";
import { TEN_GOD_GROUP, type Gender } from "./knowledge/themes";
import { samjaePhase } from "./knowledge/zodiac";
import type {
  AnnualFortune,
  AnnualRelation,
  AnnualShinsal,
  BirthCorrection,
  CalendarDate,
  DaeunInfo,
  DaeunPeriod,
  MonthlyFortune,
  PillarKey,
  ZodiacInfo,
} from "./types";

export const TARGET_YEAR = 2027;
const DAEUN_COUNT = 10;
/** 3일(4,320분) = 12개월이므로 1개월 = 360분. */
const MINUTES_PER_DAEUN_MONTH = 360;

function addMonths(date: CalendarDate, months: number): CalendarDate {
  const total = date.year * 12 + (date.month - 1) + months;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { year, month, day: Math.min(date.day, lastDay) };
}

function dateKey(d: CalendarDate): string {
  return `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

export function computeDaeun(birth: BirthCorrection, pillars: FourPillars, gender: Gender): DaeunInfo {
  const yangYear = STEM_INFO[pillars.year.stem].yinYang === "양";
  const forward = (yangYear && gender === "남") || (!yangYear && gender === "여");
  const basis = forward ? pillars.monthJeol.end : pillars.monthJeol.start;
  const diffMinutes = Math.abs(basis.utcMinutes - birth.instantUtcMinutes);
  const totalMonths = Math.floor(diffMinutes / MINUTES_PER_DAEUN_MONTH);
  const startAge = { years: Math.floor(totalMonths / 12), months: totalMonths % 12 };
  const dayStem = pillars.day.stem;
  const monthIndex = pillarIndex(pillars.month);

  const periods: DaeunPeriod[] = Array.from({ length: DAEUN_COUNT }, (_, i) => {
    const p = pillarOf(monthIndex + (forward ? i + 1 : -(i + 1)));
    return {
      index: i,
      ganZhi: p.ganZhi,
      stem: p.stem,
      branch: p.branch,
      stemTenGod: tenGodOf(dayStem, p.stem),
      branchTenGod: tenGodOfBranch(dayStem, p.branch),
      lifeStage: lifeStageOf(dayStem, p.branch),
      startAge: { years: startAge.years + i * 10, months: startAge.months },
      startDate: addMonths(birth.solarDate, totalMonths + i * 120),
    };
  });

  const yearJeols = jeolsOfSajuYear(TARGET_YEAR);
  const from = yearJeols[0].kst.slice(0, 10);
  const to = yearJeols[12].kst.slice(0, 10);
  const current2027 = [...periods].reverse().find((p) => dateKey(p.startDate) <= from) ?? null;
  const changesDuring2027 = periods.find((p) => dateKey(p.startDate) > from && dateKey(p.startDate) <= to) ?? null;

  return { direction: forward ? "순행" : "역행", startAge, basisJeol: jeolInfo(basis), periods, current2027, changesDuring2027 };
}

function natalEntries(p: FourPillars): { position: PillarKey; pillar: Pillar }[] {
  return [
    { position: "연", pillar: p.year },
    { position: "월", pillar: p.month },
    { position: "일", pillar: p.day },
    ...(p.hour ? [{ position: "시" as const, pillar: p.hour }] : []),
  ];
}

export function computeAnnual(p: FourPillars): AnnualFortune {
  const annual = yearPillarOf(TARGET_YEAR);
  const dayStem = p.day.stem;
  const relations: AnnualRelation[] = [];
  for (const { position, pillar } of natalEntries(p)) {
    for (const kind of stemRelations(pillar.stem, annual.stem)) {
      relations.push({
        target: "stem",
        kind,
        position,
        natalChar: pillar.stem,
        annualChar: annual.stem,
        evidence: `${position}간 ${pillar.stem}와 세운 ${annual.stem}의 ${kind}`,
      });
    }
  }
  for (const { position, pillar } of natalEntries(p)) {
    for (const kind of branchRelations(pillar.branch, annual.branch)) {
      relations.push({
        target: "branch",
        kind,
        position,
        natalChar: pillar.branch,
        annualChar: annual.branch,
        evidence: `${position}지 ${pillar.branch}와 세운 ${annual.branch}의 ${kind === "삼합" ? "삼합(반합)" : kind}`,
      });
    }
  }

  const shinsal: AnnualShinsal[] = [];
  for (const kind of ["천을귀인", "문창귀인", "홍염", "양인"] as const) {
    if ((BY_DAY_STEM[kind][dayStem] ?? []).includes(annual.branch)) {
      shinsal.push({ shinsal: kind, basis: "일간", evidence: `일간 ${dayStem} 기준 세운 ${annual.branch}` });
    }
  }
  for (const kind of ["도화", "역마", "화개"] as const) {
    for (const [basis, branch] of [["일지", p.day.branch], ["연지", p.year.branch]] as const) {
      if (triadShinsalBranch(kind, branch) === annual.branch) {
        shinsal.push({ shinsal: kind, basis, evidence: `${basis} ${branch} 기준 세운 ${annual.branch}` });
      }
    }
  }
  for (const [basis, pillar] of [["일주", p.day], ["연주", p.year]] as const) {
    const empty = gongmangOf(pillar.ganZhi);
    if (empty.includes(annual.branch)) {
      shinsal.push({ shinsal: "공망", basis, evidence: `${basis} ${pillar.ganZhi} 기준 공망 ${empty.join("")}에 세운 ${annual.branch}` });
    }
  }

  const yearJeols = jeolsOfSajuYear(TARGET_YEAR);
  const stemTenGod = tenGodOf(dayStem, annual.stem);
  return {
    year: TARGET_YEAR,
    ganZhi: annual.ganZhi,
    stem: annual.stem,
    branch: annual.branch,
    stemTenGod,
    stemTenGodGroup: TEN_GOD_GROUP[stemTenGod],
    branchTenGod: tenGodOfBranch(dayStem, annual.branch),
    lifeStage: lifeStageOf(dayStem, annual.branch),
    relations,
    shinsal,
    period: { start: jeolInfo(yearJeols[0]), end: jeolInfo(yearJeols[12]) },
  };
}

export function computeMonthly(p: FourPillars): Omit<MonthlyFortune, "text">[] {
  const jeols = jeolsOfSajuYear(TARGET_YEAR);
  const yearStem = yearPillarOf(TARGET_YEAR).stem;
  return jeols.slice(0, 12).map((start, i) => {
    const m = monthPillarOf(yearStem, start.monthBranch);
    return {
      ganZhi: m.ganZhi,
      stem: m.stem,
      branch: m.branch,
      stemTenGod: tenGodOf(p.day.stem, m.stem),
      branchTenGod: tenGodOfBranch(p.day.stem, m.branch),
      start: jeolInfo(start),
      end: jeolInfo(jeols[i + 1]),
    };
  });
}

export function computeZodiac(p: FourPillars): ZodiacInfo {
  const branch: Branch = p.year.branch;
  return { branch, animal: BRANCH_INFO[branch].zodiac, samjae: samjaePhase(branch, yearPillarOf(TARGET_YEAR).branch) };
}

/** 출생 순간과 가장 가까운 절입 시각의 차이(분). 경계 불확실 안내에 쓴다. */
export function minutesToNearestJeol(utcMinutes: number): { minutes: number; name: string } {
  const i = jeolIndexAt(utcMinutes);
  const before = JEOLS[i];
  const after = JEOLS[i + 1];
  const db = utcMinutes - before.utcMinutes;
  const da = after.utcMinutes - utcMinutes;
  return db <= da ? { minutes: db, name: before.name } : { minutes: da, name: after.name };
}
