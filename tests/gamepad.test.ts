import { describe, expect, it, vi } from "vitest";
import { GamepadState } from "../src/ui/gamepad";

function pad(o: { axes?: number[]; down?: Record<number, number>; at?: number; mapping?: string } = {}) {
  return {
    connected: true,
    mapping: (o.mapping ?? "standard") as GamepadMappingType,
    timestamp: o.at ?? 1,
    axes: o.axes ?? [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({
      value: o.down?.[i] ?? 0,
      pressed: !!o.down?.[i],
      touched: false,
    })),
  };
}

describe("gamepad", () => {
  it("steers left as positive, like the keys, and ignores a drifting stick", () => {
    const s = new GamepadState();
    expect(s.read([pad({ axes: [0.09, -0.06] })], () => {})).toBe(false);
    expect([s.steer, s.pitch]).toEqual([0, 0]);
    s.read([pad({ axes: [-1, 0] })], () => {});
    expect(s.steer).toBeCloseTo(1);
    s.read([pad({ axes: [0.5, 0] })], () => {});
    expect(s.steer).toBeLessThan(-0.3);
    expect(s.steer).toBeGreaterThan(-0.5);
    s.read([pad({ axes: [0, 1] })], () => {});
    expect(s.pitch).toBeCloseTo(1);
    s.read([pad({ down: { 15: 1 } })], () => {});
    expect(s.steer).toBe(-1);
  });
  it("reads the triggers past their resting play", () => {
    const s = new GamepadState();
    s.read([pad({ down: { 7: 0.05, 6: 0.1 } })], () => {});
    expect([s.gas, s.brake]).toEqual([false, false]);
    s.read([pad({ down: { 7: 0.6, 5: 1 } })], () => {});
    expect([s.gas, s.brake, s.drift]).toEqual([true, false, true]);
  });
  it("reports a press once, however long it is held", () => {
    const s = new GamepadState(),
      press = vi.fn();
    const held = pad({ down: { 5: 1 } });
    for (let i = 0; i < 5; i++) s.read([held], press);
    expect(press.mock.calls).toEqual([["rightBumper"]]);
    s.read([pad()], press);
    s.read([held], press);
    expect(press).toHaveBeenCalledTimes(2);
  });
  it("follows the pad that moved last and skips unknown layouts", () => {
    const s = new GamepadState();
    const idle = pad({ at: 3 }),
      used = pad({ at: 9, axes: [-1, 0] }),
      odd = pad({ at: 20, axes: [1, 0], mapping: "" });
    s.read([null, idle, used, odd], () => {});
    expect(s.steer).toBeCloseTo(1);
    s.read([], () => {});
    expect([s.steer, s.gas]).toEqual([0, false]);
  });
  it("moves a menu once per push of the stick", () => {
    const s = new GamepadState();
    const steps: (string | null)[] = [];
    for (const y of [0, 0.5, 0.9, 1, 0.7, 0.1, -1]) {
      s.read([pad({ axes: [0, y] })], () => {});
      steps.push(s.flick());
    }
    expect(steps).toEqual([null, null, "down", null, null, null, "up"]);
  });
});
