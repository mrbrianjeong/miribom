import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getMission, resetRegistryForTests } from "@/lib/quest/registry";
import type { ActionEvent, ActionSource, MissionProps } from "@/lib/quest/types";

import HearthMission from "./mission-hearth";
import HomecomingMission from "./mission-homecoming";

function fakeInput() {
  const listeners = new Set<(e: ActionEvent) => void>();
  const source: ActionSource = {
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    isDown: () => false,
    getTilt: () => 0,
  };
  return { source, emit: (e: ActionEvent) => act(() => listeners.forEach((l) => l(e))) };
}

function props(input: ActionSource, extra: Partial<MissionProps> = {}): MissionProps {
  return { award: "world", difficulty: "normal", reducedMotion: true, failures: 0, onSuccess: vi.fn(), onFail: vi.fn(), onExit: vi.fn(), input, holdInsteadOfMash: false, ...extra };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  resetRegistryForTests();
});

describe("집으로", () => {
  it("행동 세 번이면 성공한다(실패 없음)", () => {
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => (now += 1000));
    const { source, emit } = fakeInput();
    const p = props(source);
    render(<HomecomingMission {...p} />);
    emit({ type: "press", action: "act" });
    emit({ type: "press", action: "act" });
    expect(p.onSuccess).not.toHaveBeenCalled();
    emit({ type: "press", action: "act" });
    expect(p.onSuccess).toHaveBeenCalledTimes(1);
    emit({ type: "press", action: "act" });
    expect(p.onSuccess).toHaveBeenCalledTimes(1);
    expect(p.onFail).not.toHaveBeenCalled();
  });

  it("너무 빠른 연타는 한 번으로 센다", () => {
    vi.spyOn(performance, "now").mockReturnValue(5000);
    const { source, emit } = fakeInput();
    const p = props(source);
    render(<HomecomingMission {...p} />);
    for (let i = 0; i < 5; i++) emit({ type: "press", action: "act" });
    expect(p.onSuccess).not.toHaveBeenCalled();
  });
});

describe("벽난로 불씨", () => {
  it("충분히 누르면 성공하고, 아무것도 안 하면 시간이 지나 실패한다", () => {
    vi.useFakeTimers();
    const a = fakeInput();
    const pa = props(a.source, { award: "sun" });
    const r = render(<HearthMission {...pa} />);
    for (let i = 0; i < 12; i++) a.emit({ type: "press", action: "mash" });
    expect(pa.onSuccess).toHaveBeenCalledTimes(1);
    r.unmount();

    const b = fakeInput();
    const pb = props(b.source, { award: "sun" });
    render(<HearthMission {...pb} />);
    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(pb.onFail).toHaveBeenCalledTimes(1);
    expect(pb.onSuccess).not.toHaveBeenCalled();
  });
});

describe("destinyMissions 목록", () => {
  it("카탈로그의 집 미션 두 개와 장소·카드·선택 여부가 같다", async () => {
    const { destinyMissions } = await import("./missions");
    expect(destinyMissions.map((m) => [m.id, m.place, m.award, !!m.optional])).toEqual([
      ["h1-homecoming", "home", "world", false],
      ["h2-hearth", "home", "sun", true],
    ]);
  });
});

describe("register", () => {
  it("두 미션이 카탈로그와 같은 장소·카드로 등록된다", async () => {
    await import("./register");
    expect(getMission("h1-homecoming")?.award).toBe("world");
    expect(getMission("h2-hearth")?.optional).toBe(true);
    const mod = await getMission("h1-homecoming")!.load();
    expect(typeof mod.default).toBe("function");
  });
});
