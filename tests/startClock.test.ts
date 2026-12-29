import { afterEach, describe, expect, it, vi } from "vitest";
import { bowlLands, bowlThrown, breath, countSeconds, setCount, startClock, strikesAt } from "../src/game/startClock";
import { driveAudio } from "../src/game/sound";

describe("the count", () => {
  it("rings on 3, 2, 1 and GO, after a held breath", () => {
    expect(breath).toBeGreaterThan(0.5);
    const rung: number[] = [];
    let last = 0;
    for (let count = countSeconds + breath; count > -1; count -= 1 / 60) {
      const n = strikesAt(count);
      expect(n).toBeGreaterThanOrEqual(last);
      if (n > last) rung.push(count);
      last = n;
    }
    expect(rung).toHaveLength(4);
    rung.forEach((count, i) => expect(Math.abs(count - (countSeconds - i))).toBeLessThan(0.02));
  });
  it("says how long ago the last bell was", () => {
    for (const [count, since] of [[2.75, 0.25], [1.4, 0.6], [0.5, 0.5], [-0.3, 0.3], [-20, 20]]) {
      setCount(count, false);
      expect(startClock.since).toBeCloseTo(since);
    }
  });
  it("wakes the street from the far end towards the grid and never puts it back to sleep", () => {
    let edge = Infinity;
    for (let count = countSeconds + breath; count > -2; count -= 1 / 120) {
      setCount(count, true);
      expect(startClock.wake).toBeLessThanOrEqual(edge + 1e-9);
      edge = startClock.wake;
    }
    expect(edge).toBe(-Infinity);
    setCount(3.5, true);
    expect(startClock.wake).toBeGreaterThan(100);
    // The grid at x -110 only lights up on GO itself.
    setCount(0.01, true);
    expect(startClock.wake).toBeGreaterThan(-103);
    setCount(3.5, false);
    expect(startClock.wake).toBe(-Infinity);
  });
  it("wakes a course of its own from where the course says", () => {
    const light = [300, 60, -14, -70, -420] as const;
    light.slice(0, 4).forEach((x, n) => {
      // Just before the next bell the light has arrived.
      setCount(countSeconds + 0.001 - n, true, startClock, light);
      expect(startClock.wake).toBeCloseTo(x, 0);
    });
  });
  it("lets the bowl land between the bells, with time left to look at the throttle", () => {
    expect(bowlThrown).toBeGreaterThan(bowlLands);
    expect(bowlLands).toBeGreaterThan(1.2);
  });
});

function fakeAudio() {
  const made: { kind: string; node: Record<string, unknown> }[] = [];
  const param = () => ({
    value: 0,
    setTargetAtTime: vi.fn(function (this: { value: number }, v: number) { this.value = v; }),
    setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(),
  });
  const node = (kind: string) => {
    const n: Record<string, unknown> = {
      gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(),
      connect: (to: unknown) => to, disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(),
    };
    made.push({ kind, node: n });
    return n;
  };
  class Context {
    state = "running";
    currentTime = 0;
    destination = {};
    resume = async () => {};
    close = async () => {};
    decodeAudioData = async (track: unknown) => track;
    createGain = () => node("gain");
    createOscillator = () => node("tone");
    createBufferSource = () => node("loop");
    createBiquadFilter = () => node("filter");
    createStereoPanner = () => node("pan");
  }
  vi.stubGlobal("AudioContext", Context);
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("fetch", async (url: string) => ({ arrayBuffer: async () => url }));
  const loops = (track: string) => made.filter((m) => m.kind === "loop" && m.node.buffer === "/assets/" + track + ".mp3").map((m) => m.node);
  return { made, loops };
}
afterEach(() => vi.unstubAllGlobals());

describe("the sound of the start", () => {
  it("strikes a bell on each count and starts the song anew on GO", async () => {
    const { made, loops } = fakeAudio();
    const drive = driveAudio();
    await drive.start();
    drive.strike();
    const count = made.filter((m) => m.kind === "tone").length;
    expect(count).toBeGreaterThan(1);
    drive.strike(true);
    expect(made.filter((m) => m.kind === "tone").length).toBeGreaterThan(2 * count);
    drive.startSong();
    const [before, after] = loops("circuit");
    expect(before.stop).toHaveBeenCalled();
    expect(after.start).toHaveBeenCalled();
  });
  it("keeps the song silent while everybody waits, and lets the neighbours rev", async () => {
    const { made, loops } = fakeAudio();
    const drive = driveAudio();
    await drive.start();
    const songGain = () => made.filter((m) => m.kind === "gain").map((m) => m.node.gain as { value: number });
    drive.update(0, true, false, 0, "road", 1, true);
    expect(loops("engine")).toHaveLength(4);
    const waiting = songGain().map((g) => g.value);
    drive.update(0.1, true, false, 0, "road");
    const racing = songGain().map((g) => g.value);
    // Exactly the song comes back when the wait is over.
    expect(racing.some((v, i) => waiting[i] === 0 && Math.abs(v - 0.26) < 1e-9)).toBe(true);
    for (const kart of loops("engine").slice(1)) expect(kart.stop).toHaveBeenCalled();
  });
  it("only hushes the neighbours when somebody pauses the count", async () => {
    const { loops } = fakeAudio();
    const drive = driveAudio();
    await drive.start();
    drive.update(0, true, false, 0, "road", 0, true);
    const kart = loops("engine")[1];
    const pitch = (kart.playbackRate as { value: number }).value;
    drive.update(0, false, true, 0, "road", 0, true);
    expect(kart.stop).not.toHaveBeenCalled();
    drive.update(0, true, false, 0, "road", 0, true);
    expect(loops("engine")).toHaveLength(4);
    // Back to the menu: they stop, and nobody drives off.
    drive.update(0, false, false, 0, "road");
    expect(kart.stop).toHaveBeenCalled();
    expect((kart.playbackRate as { value: number }).value).toBeCloseTo(pitch);
  });
  it("answers the throttle of a kart that stands still", async () => {
    const { loops } = fakeAudio();
    const drive = driveAudio();
    await drive.start();
    const engine = loops("engine")[0].playbackRate as { value: number };
    drive.update(0, true, false, 0, "road", 0, true);
    const idle = engine.value;
    drive.update(0, true, false, 0, "road", 1, true);
    expect(engine.value).toBeGreaterThan(idle * 1.8);
  });
  it("says nothing when sound is off", async () => {
    const { made } = fakeAudio();
    const drive = driveAudio();
    await drive.start();
    drive.mute(true);
    drive.strike(true);
    expect(made.some((m) => m.kind === "tone")).toBe(false);
  });
});
