import { describe, expect, it } from "vitest";

import { BOB_AMPLITUDE, FOV_DEFAULT, SNAP_STEP, clampFov, compassLabel, compassX, defaultViewSettings, easeYaw, headBob, headingDeg, normalizeAngle, parseViewSettings, snapTarget, vignetteAmount } from "./camera";

describe("view settings", () => {
  it("defaults to FOV 75 with vignette and a light head bob", () => {
    expect(defaultViewSettings(false)).toEqual({ fov: FOV_DEFAULT, vignette: true, headBob: true, snapTurn: false, slowWalk: false });
  });
  it("turns the bob off and snap turns on under reduced motion", () => {
    const s = defaultViewSettings(true);
    expect(s.headBob).toBe(false);
    expect(s.snapTurn).toBe(true);
    expect(parseViewSettings({ headBob: true }, true).headBob).toBe(false);
  });
  it("repairs broken saved values", () => {
    expect(clampFov(200)).toBe(90);
    expect(clampFov(10)).toBe(60);
    expect(clampFov(Number.NaN)).toBe(75);
    expect(parseViewSettings("x", false)).toEqual(defaultViewSettings(false));
    expect(parseViewSettings({ fov: "wide", vignette: 3 }, false)).toEqual(defaultViewSettings(false));
  });
});

describe("snap turn", () => {
  it("steps 45 degrees and lands on the grid from an odd angle", () => {
    expect(snapTarget(0, 1)).toBeCloseTo(SNAP_STEP);
    expect(snapTarget(0, -1)).toBeCloseTo(-SNAP_STEP);
    expect(snapTarget(0.1, 1)).toBeCloseTo(SNAP_STEP);
    expect(snapTarget(0.1, -1)).toBeCloseTo(0);
  });
  it("settles in roughly 0.12 s", () => {
    let yaw = 0;
    for (let i = 0; i < 8; i += 1) yaw = easeYaw(yaw, SNAP_STEP, 0.016);
    expect(yaw).toBeGreaterThan(SNAP_STEP * 0.9);
    expect(easeYaw(SNAP_STEP - 1e-5, SNAP_STEP, 0.016)).toBe(SNAP_STEP);
  });
});

describe("head bob and vignette", () => {
  it("bobs lightly only while moving and enabled", () => {
    expect(headBob(1, 0, true)).toBe(0);
    expect(headBob(1, 3, false)).toBe(0);
    let peak = 0;
    for (let s = 0; s < 3; s += 0.01) peak = Math.max(peak, Math.abs(headBob(s, 5.6, true)));
    expect(peak).toBeLessThanOrEqual(BOB_AMPLITUDE);
    expect(peak).toBeGreaterThan(0);
  });
  it("darkens the edges more when turning fast and not at all when disabled", () => {
    expect(vignetteAmount(3, 0, false)).toBe(0);
    expect(vignetteAmount(3, 0, true)).toBeGreaterThan(vignetteAmount(0, 0, true));
    expect(vignetteAmount(100, 100, true)).toBeLessThanOrEqual(1);
  });
});

describe("compass", () => {
  it("reads headings clockwise from north", () => {
    expect(headingDeg(0)).toBe(0);
    expect(headingDeg(-Math.PI / 2)).toBeCloseTo(90);
    expect(compassLabel(-Math.PI / 2)).toBe("동");
    expect(compassLabel(Math.PI / 2)).toBe("서");
    expect(compassLabel(Math.PI)).toBe("남");
  });
  it("puts left-hand targets on the left and hides targets behind", () => {
    expect(compassX(0)).toBeCloseTo(0);
    expect(compassX(0.5) ?? 0).toBeLessThan(0);
    expect(compassX(-0.5) ?? 0).toBeGreaterThan(0);
    expect(compassX(Math.PI)).toBeNull();
    expect(normalizeAngle(3 * Math.PI)).toBeCloseTo(Math.PI);
  });
});
