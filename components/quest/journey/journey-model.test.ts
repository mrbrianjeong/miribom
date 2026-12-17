import { describe, expect, test } from "vitest";

import type { MissionDef, QuestProgress } from "@/lib/quest/types";

import { canTakeAnyway, completeMission, emptyProgress, missionsOf, nextStop, parseProgress, recordFailure, stopState } from "./journey-model";

const m = (id: string, place: MissionDef["place"], award: MissionDef["award"], floor?: MissionDef["floor"]): MissionDef => ({
  id,
  place,
  floor,
  award,
  title: id,
  brief: "",
  load: async () => ({ default: () => null }),
});

describe("journey model", () => {
  test("길은 마을에서 제단까지 한 줄로 이어진다", () => {
    expect(nextStop("village")?.place).toBe("castle");
    expect(nextStop("mine")?.place).toBe("home");
    expect(nextStop("home")).toBeNull();
    expect(stopState("harbor", "castle")).toBe("done");
    expect(stopState("harbor", "harbor")).toBe("current");
    expect(stopState("harbor", "mine")).toBe("locked");
  });

  test("깨진 저장값은 처음부터 시작한다", () => {
    expect(parseProgress(null)).toEqual(emptyProgress());
    expect(parseProgress("{oops")).toEqual(emptyProgress());
    expect(parseProgress(JSON.stringify({ version: 2 }))).toEqual(emptyProgress());
    const p = parseProgress(JSON.stringify({ version: 1, cards: ["fool", "fool", "nope"], failures: { a: 2, b: -1 }, place: "mine", floor: 9 }));
    expect(p.cards).toEqual(["fool"]);
    expect(p.failures).toEqual({ a: 2 });
    expect(p.place).toBe("mine");
    expect(p.floor).toBe(1);
  });

  test("세 번 실패하면 그냥 받기가 열린다", () => {
    let p = emptyProgress();
    for (let i = 0; i < 2; i += 1) p = recordFailure(p, "x");
    expect(canTakeAnyway(p, "x")).toBe(false);
    p = recordFailure(p, "x");
    expect(canTakeAnyway(p, "x")).toBe(true);
  });

  test("미션을 끝내면 카드가 한 번만 쌓이고, 장소를 다 끝내면 다음 장소로 간다", () => {
    const all = [m("c1", "castle", "fool", 1), m("c2", "castle", "magician", 2)];
    let p: QuestProgress = { ...emptyProgress(), place: "castle" };
    p = completeMission(p, all[0], all);
    expect(p.cards).toEqual(["fool"]);
    expect(p.floor).toBe(2);
    expect(p.place).toBe("castle");
    p = completeMission(p, all[0], all);
    expect(p.cards).toEqual(["fool"]);
    p = completeMission(p, all[1], all);
    expect(p.place).toBe("rooftop");
    expect(missionsOf("castle", [all[1], all[0]]).map((x) => x.id)).toEqual(["c1", "c2"]);
  });

  test("이미 지나온 장소의 미션을 다시 해도 뒤로 가지 않는다", () => {
    const all = [m("c1", "castle", "fool", 1)];
    const p = completeMission({ ...emptyProgress(), place: "mine" }, all[0], all);
    expect(p.place).toBe("mine");
  });
});
