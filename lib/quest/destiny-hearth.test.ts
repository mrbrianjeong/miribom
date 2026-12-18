import { describe, expect, it } from "vitest";

import { HEARTH_DURATION_MS, HOMECOMING_STEPS, hearthBlow, hearthDecay, hearthTapGain, isLastHomecomingStep } from "./destiny-hearth";

describe("벽난로 불씨", () => {
  it("실패가 쌓이거나 쉬운 모드면 한 번에 더 오른다(상한 있음)", () => {
    const base = hearthTapGain(0, "normal");
    expect(hearthTapGain(2, "normal")).toBeGreaterThan(base);
    expect(hearthTapGain(0, "easy")).toBeGreaterThan(base);
    expect(hearthTapGain(99, "easy")).toBe(hearthTapGain(6, "normal"));
  });

  it("불꽃은 시간이 지나면 줄지만 0 밑으로는 내려가지 않고, 1을 넘지 않는다", () => {
    expect(hearthDecay(0.5, 1000)).toBeLessThan(0.5);
    expect(hearthDecay(0.01, 60000)).toBe(0);
    expect(hearthBlow(0.95, 0.2)).toBe(1);
  });

  it("보통 속도로 꾸준히 누르면 제한 시간 안에 지필 수 있다", () => {
    let level = 0;
    const gain = hearthTapGain(0, "normal");
    // 초당 4번씩 누르는 사람
    for (let t = 0; t < HEARTH_DURATION_MS && level < 1; t += 250) level = hearthBlow(hearthDecay(level, 250), gain);
    expect(level).toBe(1);
  });
});

describe("집으로", () => {
  it("세 걸음이고 마지막 걸음에서 끝난다", () => {
    expect(HOMECOMING_STEPS).toHaveLength(3);
    expect(isLastHomecomingStep(1)).toBe(false);
    expect(isLastHomecomingStep(2)).toBe(true);
  });
});
