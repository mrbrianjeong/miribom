import { describe, expect, test } from "vitest";

import { currentStop, nextStop, stopState, STOPS } from "./journey-model";

describe("journey model", () => {
  test("길은 마을에서 제단까지 한 줄로 이어진다", () => {
    expect(STOPS.map((s) => s.place)).toEqual(["village", "castle", "rooftop", "harbor", "mine", "home"]);
    expect(nextStop("village")?.place).toBe("castle");
    expect(nextStop("mine")?.place).toBe("home");
    expect(nextStop("home")).toBeNull();
  });

  test("카드가 없으면 성이 지금 위치이고 뒤쪽은 잠긴다", () => {
    expect(currentStop([]).place).toBe("castle");
    expect(stopState([], "village")).toBe("done");
    expect(stopState([], "castle")).toBe("current");
    expect(stopState([], "harbor")).toBe("locked");
  });

  test("성 필수 카드를 모으면 옥상이 지금 위치가 된다", () => {
    const castle = ["magician", "high-priestess", "justice", "lovers", "strength", "star"] as const;
    expect(currentStop([...castle]).place).toBe("rooftop");
    // 옥상은 셋 중 하나만 있어도 지나간다.
    expect(currentStop([...castle, "chariot"]).place).toBe("harbor");
    expect(stopState([...castle, "chariot"], "castle")).toBe("done");
  });
});
