import { describe, expect, it } from "vitest";

import { ALL_FRAGMENTS, FORBIDDEN_PATTERNS } from "./content";
import type { Fragment } from "./content/fragment";
import { calculateSaju } from "./index";
import { THEMES } from "./knowledge/themes";
import type { BirthInput, SajuReport } from "./types";

const TODAY = { year: 2026, month: 12, day: 17 };
const BASE: BirthInput = { calendar: "solar", year: 1990, month: 3, day: 6, time: { hour: 5, minute: 20 }, gender: "여", birthplace: null };

function report(i: BirthInput, allowAiReviewed?: boolean): SajuReport {
  const r = calculateSaju(i, { today: TODAY, allowAiReviewed });
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
}

function allLines(r: SajuReport) {
  return [
    ...r.reading.themes.flatMap((t) => t.lines),
    r.reading.annualLifeStage,
    ...r.reading.annualShinsal,
    ...r.reading.natalShinsal,
    r.reading.zodiac,
    r.reading.samjae,
    ...r.monthly.map((m) => m.text),
  ].filter((l) => l !== null);
}

describe("풀이 조립 노출 규칙", () => {
  it("기본값은 승인된 조각만 쓰므로, 승인 조각이 없으면 문장을 내지 않고 빈 자리를 알린다", () => {
    const r = report(BASE);
    expect(r.reading.gate.mode).toBe("approved_only");
    expect(allLines(r)).toEqual([]);
    expect(r.reading.gate.missingKeys).toContain("annual.stem.tenGod.정관@연애");
  });

  it("개발용 allowAiReviewed를 켜면 ai_reviewed 조각으로 테마 다섯 개마다 한 문단 이상을 조립한다", () => {
    const r = report(BASE, true);
    expect(r.reading.gate).toEqual({ mode: "allow_ai_reviewed", missingKeys: [] });
    expect(r.reading.themes.map((t) => t.theme)).toEqual([...THEMES]);
    for (const t of r.reading.themes) expect(t.lines.length).toBeGreaterThan(0);
    expect(r.monthly.every((m) => m.text !== null)).toBe(true);
  });

  it("세운 판정에서 나온 문장마다 근거가 붙는다(일지 午와 세운 未의 육합 → 연애 테마)", () => {
    const love = report(BASE, true).reading.themes.find((t) => t.theme === "연애")!;
    expect(love.lines).toContainEqual(expect.objectContaining({ fragmentKey: "annual.branch.육합.일", evidence: "일지 午와 세운 未의 육합" }));
    for (const line of allLines(report(BASE, true))) expect(line.evidence.length).toBeGreaterThan(0);
  });

  it("승인된 조각이 있으면 기본값에서도 그 조각을 쓰고, 반려된 조각은 어떤 옵션에서도 쓰지 않는다", async () => {
    const { assembleReading } = await import("./reading");
    const r = report(BASE, true);
    const approved: Fragment = { ...ALL_FRAGMENTS.find((f) => f.key === "zodiac.午")!, review: { status: "approved", by: "검수자" } };
    const rejected: Fragment = { ...ALL_FRAGMENTS.find((f) => f.key === "samjae.none")!, review: { status: "rejected", by: "검수자" } };
    const ctx = { natal: r.natal, annual: r.annual, monthly: r.monthly, zodiac: r.zodiac, gender: "여" as const };
    const strict = assembleReading(ctx, { fragments: [approved, rejected] });
    expect(strict.reading.zodiac?.text).toBe(approved.text);
    expect(strict.reading.zodiac?.reviewStatus).toBe("approved");
    expect(strict.reading.samjae).toBeNull();
    expect(assembleReading(ctx, { fragments: [rejected], allowAiReviewed: true }).reading.samjae).toBeNull();
  });

  it("무작위 출생 200건에서 조립된 문장은 금지 표현이 0건이고 빈 자리가 없다(allowAiReviewed)", () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let n = 0; n < 200; n++) {
      const t = Date.UTC(1950, 0, 1) + Math.floor(rand() * (Date.UTC(2026, 0, 1) - Date.UTC(1950, 0, 1)));
      const d = new Date(t);
      const r = calculateSaju(
        { calendar: "solar", year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), time: rand() < 0.2 ? null : { hour: d.getUTCHours(), minute: d.getUTCMinutes() }, gender: rand() < 0.5 ? "남" : "여", birthplace: null },
        { today: TODAY, allowAiReviewed: true },
      );
      if (!r.ok) continue; // 서머타임으로 없는 시각
      expect(r.value.reading.gate.missingKeys).toEqual([]);
      for (const line of allLines(r.value)) {
        expect(FORBIDDEN_PATTERNS.filter((p) => p.pattern.test(line.text))).toEqual([]);
      }
    }
  });
});

describe("결정성", () => {
  it("같은 입력은 원국·대운·세운·월운·풀이 문장까지 항상 같은 결과를 낸다", () => {
    const inputs: BirthInput[] = [
      BASE,
      { ...BASE, time: null, gender: "남", birthplace: "제주" },
      { calendar: "lunar", year: 2017, month: 5, day: 15, isLeapMonth: true, time: { hour: 23, minute: 40 }, gender: "남", birthplace: "부산" },
      { calendar: "solar", year: 1958, month: 1, day: 10, time: { hour: 13, minute: 20 }, gender: "여", birthplace: "강원" },
    ];
    for (const i of inputs) {
      const a = calculateSaju(i, { today: TODAY, allowAiReviewed: true });
      const b = calculateSaju(structuredClone(i), { today: TODAY, allowAiReviewed: true });
      expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    }
  });
});
