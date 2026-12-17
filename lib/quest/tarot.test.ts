import { describe, expect, it } from "vitest";

import { ELEMENTS, STEMS, STEM_INFO } from "@/lib/saju/knowledge/core";
import { FORBIDDEN_PATTERNS } from "@/lib/saju/content";

import { CARDS_BY_ELEMENT, TAROT_CARDS, guardianOf, tarotCard } from "./tarot";
import { TAROT_IDS } from "./types";

describe("타로 22장", () => {
  it("22장이 번호 순서대로 있고 id가 계약과 같다", () => {
    expect(TAROT_CARDS).toHaveLength(22);
    TAROT_CARDS.forEach((c, i) => {
      expect(c.no).toBe(i);
      expect(c.id).toBe(TAROT_IDS[i]);
    });
  });

  it("모든 카드에 키워드 3개와 네 가지 문장이 있다", () => {
    for (const c of TAROT_CARDS) {
      expect(c.keywords.every((k) => k.length > 0)).toBe(true);
      for (const t of [c.line, c.flow, c.caution, c.bond]) expect(t.length).toBeGreaterThan(10);
    }
  });

  it("금지 표현이 0건이다", () => {
    const hits = TAROT_CARDS.flatMap((c) =>
      [c.ko, c.epithet, ...c.keywords, c.line, c.flow, c.caution, c.bond].flatMap((t) =>
        FORBIDDEN_PATTERNS.filter(({ pattern }) => pattern.test(t)).map(({ reason }) => `${c.id}: ${t} (${reason})`),
      ),
    );
    expect(hits).toEqual([]);
  });

  it("오행마다 카드가 있고 합이 22장이다", () => {
    expect(ELEMENTS.every((e) => CARDS_BY_ELEMENT[e].length >= 4)).toBe(true);
    expect(ELEMENTS.reduce((n, e) => n + CARDS_BY_ELEMENT[e].length, 0)).toBe(22);
  });

  it("일간 10개가 모두 자기 오행의 수호 카드를 받고, 같은 오행의 두 일간은 다른 카드를 받는다", () => {
    for (const s of STEMS) {
      const el = STEM_INFO[s].element;
      expect(tarotCard(guardianOf(s)).element).toBe(el);
    }
    for (const [a, b] of [["甲", "乙"], ["丙", "丁"], ["戊", "己"], ["庚", "辛"], ["壬", "癸"]] as const) {
      expect(guardianOf(a)).not.toBe(guardianOf(b));
    }
  });
});
