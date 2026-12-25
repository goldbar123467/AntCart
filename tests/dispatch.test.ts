import { describe, it, expect } from "vitest";
import { finishClock, compareBest, finishGap } from "../src/ui/screens/dispatch";

const race = { time: 125.453, score: 0, placement: 4, laps: 3 };
describe("Colony timing slip", () => {
  it("keeps the full race PB separate from a fast individual lap", () => {
    const session = { ...race, previousBest: 124.67, lapTimes: [42.5, 41.1, 41.853] };
    expect(compareBest(session)).toEqual({
      change: "chase",
      message: "0.78 s off PB",
      detail: "Race PB  /  2:04.67",
    });
    expect(compareBest({ ...session, trialTimes: session.lapTimes, previousBest: 41.4 })).toEqual({
      change: "record",
      message: "0.30 s faster",
      detail: "Previous Lap PB  /  0:41.40",
    });
  });
  it("does not grant PBs for unfinished races or an empty trial", () => {
    expect(compareBest({ ...race, retired: true }).change).toBe("miss");
    expect(compareBest({ ...race, trialTimes: [], retired: true }).change).toBe("miss");
    expect(compareBest({ ...race, trialTimes: [45], retired: true }).change).toBe("first");
  });
  it("compares rounded clocks consistently at the minute boundary", () => {
    expect(finishClock(59.9951)).toBe("1:00");
    expect(finishClock(59.9949)).toBe("0:59.99");
    expect(compareBest({ ...race, previousBest: 125.454 }).change).toBe("match");
    expect(
      finishGap([
        { placement: 1, name: "Rin", time: 59.9949 },
        { placement: 2, name: "You", time: 59.9951 },
      ]),
    ).toBe("0.01 s behind Rin");
  });
  it("reports distance only for a chaser still on course", () => {
    const first = { placement: 1, name: "You", time: 121 };
    const second = { placement: 2, name: "Jet", time: -1 };
    expect(finishGap([first, { ...second, gap: 7 }])).toBe("7 m clear of Jet");
    expect(finishGap([first, { ...second, time: 123.4 }])).toBe("2.40 s clear of Jet");
    expect(finishGap([{ ...first, time: -1 }, second])).toBe("Did not finish");
  });
});
