import { it, expect, describe } from "vitest";
import { AdaptiveScale, detectTier, renderRatio } from "../src/render/quality";
import { Pad, stickAxes, stickRadius } from "../src/ui/touch";
import { stepArcadeKart, createArcadeKartState, DEFAULT_ARCADE_KART_CONFIG } from "../src/game/arcadeKart";

describe("touch ownership", () => {
  it.each([
    [320, 65],
    [390, 70.2],
    [768, 80],
  ])("keeps the steering and glider radius at height %i", (height, radius) => {
    expect(stickRadius(height)).toBeCloseTo(radius);
    const p = new Pad();
    p.begin(1, "stick", 127, 208);
    p.move(1, 127, 208 + radius, radius);
    expect(p.pitch).toBeCloseTo(1);
    p.move(1, 127, 208 - radius, radius);
    expect(p.pitch).toBeCloseTo(-1);
    p.move(1, 127 - 0.5 * radius, 208, radius);
    expect(p.steer).toBeCloseTo((0.5 - 0.135) / 0.865);
    expect(p.pitch).toBeCloseTo(0);
  });
  it("uses the actual thumb, independent of where the edge readout is drawn", () => {
    const p = new Pad();
    const radius = stickRadius(320);
    p.begin(7, "stick", 33, 288);
    const contact = p.move(7, 33, 288, radius);
    expect(p.steer).toBeCloseTo(0);
    expect(p.pitch).toBeCloseTo(0);
    expect(p.move(7, 33, 223, radius)).toBe(contact);
    expect(p.steer).toBeCloseTo(0);
    expect(p.pitch).toBeCloseTo(-1);
    p.move(7, 33, 288, radius);
    expect(p.pitch).toBeCloseTo(0);
  });
  it("holds steering and drift after a third finger fires and lifts", () => {
    const p = new Pad();
    expect(p.begin(4, "stick", 152, 123)).toBe(true);
    expect(p.begin(6, "stick", 50, 200)).toBe(false);
    p.move(4, 108, 76, 70);
    const { steer, pitch } = p;
    expect(steer).toBeGreaterThan(0.5);
    expect(pitch).toBeLessThan(-0.5);
    p.begin(5, "drift", 324, 324);
    expect(p.begin(8, "item", 441, 150)).toBe(true);
    expect(p.begin(9, "item", 443, 150)).toBe(false);
    p.end(9);
    p.end(8);
    expect(p.steer).toBe(steer);
    expect(p.pitch).toBe(pitch);
    expect(p.drift).toBe(true);
    p.end(4);
    p.end(4);
    expect(p.drift).toBe(true);
    p.reset();
    expect(p.contacts.size).toBe(0);
    expect(p.drift).toBe(false);
  });
  it("countersteers without retracing an oversized swipe", () => {
    const p = new Pad();
    p.begin(42, "stick", 110, 151);
    p.move(42, 310, 151, 70);
    expect(p.steer).toBe(-1);
    p.move(42, 240, 151, 70);
    expect(p.steer).toBeCloseTo(0);
    p.move(42, 190, 151, 70);
    expect(p.steer).toBeGreaterThan(0.6);
  });
  it("filters jitter, limits diagonals, and preserves analog travel", () => {
    expect(stickAxes(5, 4, 70)).toEqual({ dx: 0, dy: 0 });
    const { dx, dy } = stickAxes(150, -180, 70);
    expect(Math.hypot(dx, dy)).toBeCloseTo(1);
    const drive = (n: number) =>
      stepArcadeKart(
        createArcadeKartState({ speed: 20 }),
        {
          controls: { forward: true, left: true, backward: false, right: false, steerAxis: n },
          speedLimit: 33,
          boostTimer: 0,
          finished: false,
          deltaSeconds: 1 / 60,
        },
        DEFAULT_ARCADE_KART_CONFIG,
      );
    expect(drive(0.5).steer).toBeCloseTo(drive(1).steer * 0.5);
  });
  it("does not release a shared button until the last pointer is gone", () => {
    const p = new Pad();
    p.begin(1, "brake", 0, 0);
    p.begin(2, "brake", 0, 0);
    p.end(1);
    expect(p.brake).toBe(true);
    p.end(2);
    expect(p.brake).toBe(false);
    p.begin(3, "left", 0, 0);
    p.begin(4, "right", 0, 0);
    expect(p.steer).toBe(0);
    p.end(4);
    expect(p.steer).toBe(1);
  });
});
describe("device quality", () => {
  it("caps real drawing ratios for high-DPI screens", () => {
    expect(renderRatio(4, true, "high", 1)).toBe(1.5);
    expect(renderRatio(4, false, "high", 1)).toBe(2);
    expect(renderRatio(2.5, true, "low", 0.75)).toBe(0.75);
    expect(detectTier(false, 4, 4, "Intel UHD")).toBe("medium");
    expect(detectTier(true, 6, 3, "Adreno")).toBe("low");
    expect(detectTier(false, 12, 16, "RTX 5070")).toBe("high");
  });
  it("waits two seconds, drops gradually, and recovers with hysteresis", () => {
    const s = new AdaptiveScale();
    const frames = (n: number, fps: number) => {
      for (let i = 0; i < n; i++) s.tick(1 / fps);
    };
    frames(59, 30);
    expect(s.scale).toBe(1);
    frames(1, 30);
    expect(s.scale).toBe(0.9375);
    frames(240, 30);
    expect(s.scale).toBe(0.75);
    frames(479, 60);
    expect(s.scale).toBe(0.75);
    frames(1, 60);
    expect(s.scale).toBe(0.8125);
    frames(180, 45);
    expect(s.scale).toBe(0.8125);
    s.reset();
    expect(s.scale).toBe(1);
  });
});
