import { describe, expect, it } from "vitest";

import { ALL_FRAGMENTS, FORBIDDEN_PATTERNS, fillsSlot, MAX_FRAGMENT_LENGTH, requiredSlots } from "./index";

describe("풀이 문장 지식 베이스", () => {
  it("결과에서 도달할 수 있는 모든 자리에 조각이 하나 이상 있다", () => {
    const missing = requiredSlots().filter((slot) => !ALL_FRAGMENTS.some((f) => fillsSlot(f, slot)));
    expect(missing).toEqual([]);
  });

  it("필수 자리에 대응하지 않는 조각이 없다", () => {
    const slots = requiredSlots();
    const orphans = ALL_FRAGMENTS.filter((f) => !slots.some((slot) => f.key === slot.key));
    expect(orphans.map((f) => f.key)).toEqual([]);
  });

  it("금지 표현이 0건이다", () => {
    const hits = ALL_FRAGMENTS.flatMap((f) =>
      FORBIDDEN_PATTERNS.filter(({ pattern }) => pattern.test(f.text)).map(({ reason }) => `${f.key}: ${reason}`),
    );
    expect(hits).toEqual([]);
  });

  it(`모든 조각은 ${MAX_FRAGMENT_LENGTH}자 이하다`, () => {
    const tooLong = ALL_FRAGMENTS.filter((f) => f.text.length > MAX_FRAGMENT_LENGTH).map((f) => `${f.key} (${f.text.length})`);
    expect(tooLong).toEqual([]);
  });

  it("같은 키·테마에 같은 문장이 중복되지 않는다", () => {
    const texts = ALL_FRAGMENTS.map((f) => f.text);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it("모든 조각에 작성 방식과 검수 상태가 기록되어 있다", () => {
    for (const f of ALL_FRAGMENTS) {
      expect(f.authorType).toMatch(/^(ai_draft|human)$/);
      expect(f.review.status).toMatch(/^(ai_reviewed|approved|rejected)$/);
      expect(f.review.by.length).toBeGreaterThan(0);
    }
  });
});
