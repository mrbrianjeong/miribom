import { describe, expect, it } from "vitest";

import { buildDummyResult } from "@/components/fortune/dummy-result";
import type { FortuneResult } from "@/components/fortune/types";
import { FORBIDDEN_PATTERNS } from "@/lib/saju/content";
import { TEN_GODS } from "@/lib/saju/knowledge/core";

import { DESTINY_UNLOCK, TEN_GOD_CARDS, buildDestinyLayers, buildDestinySpread, elementBondLine, isLayerOpen, splitSpread } from "./destiny";
import { tarotCard } from "./tarot";
import { TAROT_IDS } from "./types";

function variant(base: FortuneResult, patch: (r: FortuneResult) => void): FortuneResult {
  const copy = structuredClone(base);
  patch(copy);
  return copy;
}

describe("buildDestinySpread", () => {
  const base = buildDummyResult();

  it("같은 결과는 항상 같은 펼침을 만든다", () => {
    expect(buildDestinySpread(base)).toEqual(buildDestinySpread(structuredClone(base)));
  });

  it("3 + 12 + 10 = 25칸이고, 층별로 자를 수 있다", () => {
    const s = buildDestinySpread(base);
    expect(s).toHaveLength(25);
    const l = buildDestinyLayers(base);
    expect(l.trio.map((x) => x.position)).toEqual(["지난 흐름", "지금", "다가오는 흐름"]);
    expect(l.journey).toHaveLength(12);
    expect(l.journey[0].position).toBe("2월");
    expect(l.journey[11].position).toBe("1월");
    expect(l.altar).toHaveLength(10);
    expect(splitSpread(s)).toEqual({ trio: l.trio, journey: l.journey, altar: l.altar });
  });

  it("모든 칸이 유효한 카드 id와 비어 있지 않은 문장을 가진다", () => {
    for (const slot of buildDestinySpread(base)) {
      expect(TAROT_IDS).toContain(slot.card);
      expect(slot.position.length).toBeGreaterThan(0);
      expect(slot.text.length).toBeGreaterThan(20);
    }
  });

  it("제단 10장은 서로 다르고 첫 칸이 일간 수호 카드다", () => {
    const l = buildDestinyLayers(base);
    expect(new Set(l.altar.map((x) => x.card)).size).toBe(10);
    expect(l.altar[0].card).toBe(l.guardian);
    expect(tarotCard(l.guardian).element).toBe("화"); // 더미 일간 丙
  });

  it("세 장 펼침의 카드는 서로 다르다", () => {
    expect(new Set(buildDestinyLayers(base).trio.map((x) => x.card)).size).toBe(3);
  });

  it("월별 카드는 그 달 십성의 후보 안에서 고른다", () => {
    const l = buildDestinyLayers(base);
    base.months.forEach((m, i) => expect(TEN_GOD_CARDS[m.tenGod]).toContain(l.journey[i].card));
  });

  it("사주 입력이 달라지면 펼침도 달라진다", () => {
    const other = variant(base, (r) => {
      const day = r.natal.pillars.find((p) => p.position === "일")!;
      day.stem = { ...day.stem, char: "癸", hangul: "계", element: "수", yinYang: "음" };
      r.natal.elementCounts = { 목: 1, 화: 0, 토: 2, 금: 2, 수: 3 };
      r.months.forEach((m, i) => (m.tenGod = TEN_GODS[(i + 3) % 10]));
      r.annual.stemTenGod = "정인";
    });
    expect(buildDestinySpread(other)).not.toEqual(buildDestinySpread(base));
    expect(tarotCard(buildDestinyLayers(other).guardian).element).toBe("수");
  });

  it("대운이 없거나 첫 대운이어도 만들어지고, 원국에 없는 오행도 다룬다", () => {
    const edge = variant(base, (r) => {
      r.luck.currentIndex = null;
      r.natal.elementCounts = { 목: 0, 화: 4, 토: 2, 금: 2, 수: 0 };
    });
    const l = buildDestinyLayers(edge);
    expect(l.altar).toHaveLength(10);
    expect(l.altar[2].text).toContain("보이지 않아요");
    const first = variant(base, (r) => (r.luck.currentIndex = 0));
    expect(buildDestinyLayers(first).trio).toHaveLength(3);
  });

  it("사용하는 모든 문장에 금지 표현이 없다", () => {
    const variants = [base, variant(base, (r) => (r.zodiac.samjae = "들삼재")), variant(base, (r) => (r.luck.currentIndex = null))];
    const hits = variants.flatMap((v) =>
      buildDestinySpread(v).flatMap((s) =>
        FORBIDDEN_PATTERNS.filter(({ pattern }) => pattern.test(`${s.position} ${s.text}`)).map(({ reason }) => `${s.position}: ${reason}`),
      ),
    );
    expect(hits).toEqual([]);
  });

  it("십성 카드 후보가 22장을 모두 덮는다", () => {
    expect(new Set(Object.values(TEN_GOD_CARDS).flat()).size).toBe(22);
  });
});

describe("층 열림 규칙", () => {
  it("카드 수에 따라 층이 열린다", () => {
    expect(isLayerOpen("trio", 2)).toBe(false);
    expect(isLayerOpen("trio", DESTINY_UNLOCK.trio)).toBe(true);
    expect(isLayerOpen("journey", 7)).toBe(false);
    expect(isLayerOpen("journey", 8)).toBe(true);
    expect(isLayerOpen("altar", 21)).toBe(false);
    expect(isLayerOpen("altar", 22)).toBe(true);
  });
});

describe("elementBondLine", () => {
  it("모든 오행 조합에서 문장을 만든다", () => {
    for (const id of TAROT_IDS) for (const e of ["목", "화", "토", "금", "수"] as const) expect(elementBondLine(id, e).length).toBeGreaterThan(10);
  });
});
