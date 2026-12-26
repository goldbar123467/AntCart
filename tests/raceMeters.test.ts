import { describe, expect, it, vi } from "vitest";
import { raceMeters } from "../src/ui/hud/raceMeters";

function harness() {
  let writes = 0;
  function slot(value = "") {
    return {
      style: { color: "" },
      get textContent() {
        return value;
      },
      set textContent(next: string) {
        value = next;
        writes++;
      },
    };
  }
  const slots: Record<string, ReturnType<typeof slot>> = {
    b: slot(),
    strong: slot(),
    span: slot(),
    ".speed-value": slot(),
    ".speed-unit": slot("MPH"),
  };
  const style = { setProperty: vi.fn() };
  const root = { innerHTML: "", querySelector: (s: string) => slots[s], style } as unknown as HTMLElement;
  const meter = raceMeters(root, root, 3);
  return { meter, style, slots, writes: () => writes };
}

describe("retained race meters", () => {
  it("switches from earned points to a projection at green even if the digits match", () => {
    const { meter, slots } = harness();
    meter.updateHud(8, 0, 215, 3);
    expect(slots.span.textContent).toContain("3 PTS");
    meter.updateHud(8, 0, 215, 0, 3);
    expect(slots.span.textContent).toContain("CUP 3rd");
    expect(slots.span.style.color).toBe("#d4ff1b");
    meter.updateHud(8, 0, 215, 3);
    expect(slots.span.style.color).toBe("");
  });
  it("updates just the changed field after initial setup", () => {
    const { meter, slots, writes } = harness();
    meter.updateHud(4, 0, 60, 300);
    expect(slots.b.textContent).toBe("4th");
    expect(slots.strong.textContent).toBe("LAP 1 / 3");
    expect(slots.span.textContent).toContain("1:00");
    const initial = writes();
    for (let i = 0; i < 60; i++) meter.updateHud(4, 0, 60 - i / 60, 300);
    expect(writes()).toBe(initial);
    meter.updateHud(4, 0, 59, 300);
    expect(writes()).toBe(initial + 1);
    expect(slots.span.textContent).toContain("0:59");
    meter.updateHud(1, 3, 34.1, 4350.5);
    expect(slots.b.textContent).toBe("1st");
    expect(slots.strong.textContent).toBe("LAP 3 / 3");
    expect(slots.span.textContent).toContain("4350 PTS");
  });
  it("reuses the unit and speed number while showing a moving speed strip", () => {
    const { meter, slots, style, writes } = harness();
    for (let i = 0; i < 60; i++) meter.updateSpeed(-21);
    expect(slots[".speed-unit"].textContent).toBe("MPH");
    expect(slots[".speed-value"].textContent).toBe("47");
    expect(writes()).toBe(1);
    expect(style.setProperty).toHaveBeenCalledOnce();
    expect(style.setProperty).toHaveBeenCalledWith("--speed", "0.5");
    meter.updateSpeed(21.12);
    expect(writes()).toBe(1);
    expect(style.setProperty).toHaveBeenCalledTimes(2);
    meter.updateSpeed(45);
    expect(slots[".speed-value"].textContent).toBe("101");
    expect(style.setProperty).toHaveBeenLastCalledWith("--speed", "1");
  });
});
