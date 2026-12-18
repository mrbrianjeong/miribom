import { describe, expect, it } from "vitest";
import { createInputHub, keyToAction, orientationToTilt, toStagePoint, MASH_HOLD_RATE } from "./input";
import { HOLD_MS, type ActionEvent } from "./types";

function setup(opts = {}) {
  const hub = createInputHub(opts);
  const events: ActionEvent[] = [];
  hub.source.subscribe((e) => events.push(e));
  const names = () => events.map((e) => (e.type === "tilt" || e.type === "point" ? e.type : `${e.type}:${e.action}`));
  return { hub, events, names };
}

describe("keyToAction", () => {
  it("maps arrows, WASD, Space and Enter", () => {
    expect(keyToAction("ArrowLeft")).toBe("left");
    expect(keyToAction("d")).toBe("right");
    expect(keyToAction("ArrowUp")).toBe("up");
    expect(keyToAction("S")).toBe("down");
    expect(keyToAction(" ")).toBe("act");
    expect(keyToAction("Enter")).toBe("act");
    expect(keyToAction("x")).toBeNull();
  });
});

describe("toStagePoint", () => {
  it("normalises and clamps into 0..1", () => {
    const rect = { left: 100, top: 50, width: 200, height: 100 };
    expect(toStagePoint(200, 100, rect)).toEqual({ x: 0.5, y: 0.5 });
    expect(toStagePoint(0, 1000, rect)).toEqual({ x: 0, y: 1 });
    expect(toStagePoint(5, 5, { left: 0, top: 0, width: 0, height: 0 })).toEqual({ x: 0, y: 0 });
  });
});

describe("orientationToTilt", () => {
  it("uses gamma in portrait with a dead zone and saturation", () => {
    expect(orientationToTilt(0, 2)).toBe(0);
    expect(orientationToTilt(0, 30)).toBe(1);
    expect(orientationToTilt(0, -90)).toBe(-1);
    expect(orientationToTilt(0, 16.5)).toBeCloseTo(0.5);
  });
  it("uses beta in landscape and handles nulls", () => {
    expect(orientationToTilt(30, 0, 90)).toBe(1);
    expect(orientationToTilt(30, 0, 270)).toBe(-1);
    expect(orientationToTilt(null, null)).toBe(0);
  });
});

describe("buttons", () => {
  it("emits press/release once and ignores key repeat", () => {
    const { hub, names } = setup();
    hub.press("left", "key");
    hub.press("left", "key");
    expect(hub.source.isDown("left")).toBe(true);
    hub.release("left", "key");
    expect(names()).toEqual(["press:left", "release:left"]);
    expect(hub.source.isDown("left")).toBe(false);
  });

  it("two sources keep the action down until both release", () => {
    const { hub, names } = setup();
    hub.press("left", "key");
    hub.press("left", "btn");
    hub.release("left", "key");
    expect(hub.source.isDown("left")).toBe(true);
    hub.release("left", "btn");
    expect(names()).toEqual(["press:left", "release:left"]);
  });

  it("ignores direct press of derived actions and stray releases", () => {
    const { hub, names } = setup();
    hub.press("mash");
    hub.press("hold");
    hub.release("act");
    expect(names()).toEqual([]);
  });

  it("releaseAll lets go of everything", () => {
    const { hub, names } = setup();
    hub.press("left", "a");
    hub.press("act", "b");
    hub.releaseAll();
    expect(hub.source.isDown("left")).toBe(false);
    expect(hub.source.isDown("act")).toBe(false);
    expect(names().filter((n) => n.startsWith("release") && !n.endsWith("mash")).sort()).toEqual(["release:act", "release:left"]);
  });
});

describe("mash and hold", () => {
  it("each act press ticks mash once", () => {
    const { hub, names } = setup();
    for (let i = 0; i < 3; i++) {
      hub.press("act");
      hub.release("act");
    }
    expect(names().filter((n) => n === "press:mash")).toHaveLength(3);
  });

  it("hold fires after HOLD_MS and releases with act", () => {
    const { hub, names } = setup();
    hub.press("act");
    hub.tick(HOLD_MS - 1);
    expect(names()).not.toContain("press:hold");
    hub.tick(2);
    expect(names()).toContain("press:hold");
    expect(hub.source.isDown("hold")).toBe(true);
    hub.release("act");
    expect(names().slice(-2)).toEqual(["release:hold", "release:act"]);
    expect(hub.source.isDown("hold")).toBe(false);
  });

  it("a short tap never fires hold", () => {
    const { hub, names } = setup();
    hub.press("act");
    hub.tick(100);
    hub.release("act");
    expect(names()).not.toContain("press:hold");
  });

  it("holdInsteadOfMash makes holding emit mash ticks at the set rate", () => {
    const { hub, names } = setup({ holdInsteadOfMash: true });
    hub.press("act");
    for (let i = 0; i < 100; i++) hub.tick(10); // 1 second
    const ticks = names().filter((n) => n === "press:mash").length;
    expect(ticks).toBeGreaterThanOrEqual(MASH_HOLD_RATE); // first tap + ~7/s (float edge)
    expect(ticks).toBeLessThanOrEqual(1 + MASH_HOLD_RATE);
  });

  it("without the option, holding does not auto-mash", () => {
    const { hub, names } = setup();
    hub.press("act");
    hub.tick(2000);
    expect(names().filter((n) => n === "press:mash")).toHaveLength(1);
    hub.setHoldInsteadOfMash(true);
    hub.tick(1000);
    expect(names().filter((n) => n === "press:mash").length).toBeGreaterThan(5);
  });
});

describe("tilt", () => {
  it("ramps toward a held direction and back to zero", () => {
    const { hub } = setup();
    hub.press("right");
    hub.tick(100);
    const mid = hub.source.getTilt();
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    hub.tick(1000);
    expect(hub.source.getTilt()).toBe(1);
    hub.release("right");
    hub.tick(1000);
    expect(hub.source.getTilt()).toBe(0);
  });

  it("left gives negative values and opposite buttons cancel", () => {
    const { hub } = setup();
    hub.press("left");
    hub.tick(1000);
    expect(hub.source.getTilt()).toBe(-1);
    hub.press("right");
    hub.tick(1000);
    expect(hub.source.getTilt()).toBe(0);
  });

  it("device tilt is followed when no button is held, and buttons win", () => {
    const { hub, events } = setup();
    hub.setDeviceTilt(0.4);
    hub.tick(16);
    expect(hub.source.getTilt()).toBeCloseTo(0.4);
    expect(events.some((e) => e.type === "tilt" && Math.abs(e.value - 0.4) < 1e-6)).toBe(true);
    hub.press("left");
    hub.tick(1000);
    expect(hub.source.getTilt()).toBe(-1);
    hub.release("left");
    hub.setDeviceTilt(null);
    hub.tick(1000);
    expect(hub.source.getTilt()).toBe(0);
  });

  it("clamps device values", () => {
    const { hub } = setup();
    hub.setDeviceTilt(5);
    hub.tick(16);
    expect(hub.source.getTilt()).toBe(1);
  });
});

describe("point and subscribe", () => {
  it("emits clamped point events", () => {
    const { hub, events } = setup();
    hub.point(2, -1);
    expect(events).toEqual([{ type: "point", x: 1, y: 0 }]);
  });

  it("unsubscribe stops delivery", () => {
    const hub = createInputHub();
    const seen: ActionEvent[] = [];
    const off = hub.source.subscribe((e) => seen.push(e));
    hub.press("up");
    off();
    hub.release("up");
    expect(seen).toHaveLength(1);
  });
});
