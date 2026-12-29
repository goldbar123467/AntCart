import { longestRace } from "./simulation/grandPrix";
import { cleanLoadout, traitsOf } from "./kartParts";
import { drivers, chassis, type Build } from "./simulation/roster";

// 60 Hz physics, 15 Hz poses. The last sample can be less than four ticks
// after the previous one. Positions are world space, so shortcuts and crossing
// decks don't have to be inferred from the nearest point on the main spline.
export const HZ = 60,
  PERIOD = 4,
  STRIDE = 12;
const maxTicks = longestRace * HZ;
const maxWords = (Math.ceil(maxTicks / PERIOD) + 1) * STRIDE;
export interface Tape extends Build {
  ticks: number;
  frames: Int16Array;
}
/** Whether parts changed how this kart drives. A tape from before there were
 * parts has no gear and was driven as built. */
export const withParts = ({ kart, gear }: Pick<Tape, "kart" | "gear">): boolean =>
  !!gear && Object.values(traitsOf(kart, gear)).some((change) => change !== 0);
interface XYZ {
  x: number;
  y: number;
  z: number;
}
type Store = Pick<Storage, "getItem" | "setItem">;
export function tapeKey(track: string, mode: string) {
  return "antcarts:mixtape:v1:" + track + ":" + mode;
}
export function hasTape(track: string, mode: string) {
  try {
    return !!localStorage.getItem(tapeKey(track, mode));
  } catch {
    return false;
  }
}
/** For the garage: null without a tape, otherwise how its time was made. */
export function tapeNote(track: string, mode: string): "parts" | "built" | null {
  try {
    const { kart, gear } = JSON.parse(localStorage.getItem(tapeKey(track, mode))!);
    return withParts({ kart, gear: gear && cleanLoadout(gear) }) ? "parts" : "built";
  } catch {
    return null;
  }
}
export function saveTape(key: string, tape: Tape, storage?: Store) {
  try {
    const { frames, driver, kart, ticks, gear } = tape;
    const bytes = new Uint8Array(frames.buffer, frames.byteOffset, frames.byteLength);
    let payload = "";
    for (let offset = 0; offset < bytes.length; offset += 8192)
      payload += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    (storage ?? localStorage).setItem(key, JSON.stringify({ driver, kart, ticks, data: btoa(payload), gear }));
    return true;
  } catch {
    return false;
  }
}
export function readTape(key: string, length: number, storage?: Store): Tape | null {
  try {
    const raw = (storage ?? localStorage).getItem(key);
    if (!raw || raw.length > 3 * maxWords + 1024) return null;
    const { driver, kart, ticks, data, gear } = JSON.parse(raw);
    if (
      !Number.isInteger(driver) ||
      !drivers[driver] ||
      !Number.isInteger(kart) ||
      !chassis[kart] ||
      !Number.isInteger(ticks) ||
      ticks > maxTicks ||
      ticks < (length * HZ) / 90 ||
      typeof data !== "string"
    )
      return null;
    const bytes = atob(data);
    if (bytes.length !== (Math.ceil(ticks / PERIOD) + 1) * STRIDE * 2) return null;
    const frames = new Int16Array(bytes.length / 2),
      rawFrames = new Uint8Array(frames.buffer);
    for (let i = 0; i < bytes.length; i++) rawFrames[i] = bytes.charCodeAt(i);
    if (frames[0] !== 0 || Math.abs(frames[frames.length - STRIDE] / 10 - length) > 0.2) return null;
    for (let i = 0; i < frames.length; i += STRIDE) {
      if (i && frames[i] < frames[i - STRIDE]) return null;
      const norm = Math.hypot(frames[i + 4], frames[i + 5], frames[i + 6], frames[i + 7]);
      if (
        Math.abs(norm - 32767) > 8 ||
        Math.abs(frames[i + 8]) > 9000 ||
        Math.abs(frames[i + 9]) > 1000 ||
        frames[i + 10] < 0 ||
        frames[i + 10] > 1000 ||
        frames[i + 11] < 0 ||
        frames[i + 11] > 1000
      )
        return null;
    }
    const tape: Tape = { driver, kart, ticks, frames };
    if (gear) tape.gear = cleanLoadout(gear);
    return tape;
  } catch {
    return null;
  }
}

// Return the first time the recorded kart reached this point. When it reversed
// or waited, its pose kept changing but the distance high-water mark did not.
export function splitTime(tape: Tape, distance: number) {
  const a = tape.frames,
    dm = distance * 10;
  if (dm <= 0) return 0;
  let low = 0,
    high = a.length / STRIDE - 1;
  if (dm >= a[high * STRIDE]) return tape.ticks / HZ;
  while (high - low > 1) {
    const mid = (low + high) >>> 1;
    if (a[mid * STRIDE] < dm) low = mid;
    else high = mid;
  }
  const u = (dm - a[low * STRIDE]) / (a[high * STRIDE] - a[low * STRIDE]);
  return (low * PERIOD + u * Math.min(PERIOD, tape.ticks - low * PERIOD)) / HZ;
}

export class LapTape {
  private readonly scratch = new Int16Array(maxWords);
  private cursor = 0;
  ticks = -1;
  best: Tape | null;
  times: number[] = [];
  improved = false;
  persisted = true;
  constructor(
    private key: string,
    private length: number,
    private build: Build,
    private store?: Store,
  ) {
    this.best = readTape(key, length, store);
  }
  reset() {
    this.ticks = -1;
    this.cursor = 0;
    this.improved = false;
    this.times.length = 0;
  }
  /** Whether the kart on the road has parts that change how it drives. */
  get tuned() {
    return withParts(this.build);
  }
  get elapsed() {
    return Math.max(0, this.ticks) / HZ;
  }
  step(
    distance: number,
    p: XYZ,
    q: XYZ & { w: number },
    speed: number,
    steer: number,
    wing: number,
    prop: number,
    finish: boolean,
  ) {
    if (this.ticks < 0 && distance < 0) return;
    this.ticks++;
    if (this.ticks % PERIOD !== 0 && !finish) return;
    const i = this.cursor,
      a = this.scratch;
    if (i + STRIDE > a.length) return;
    a[i] =
      i === 0
        ? 0
        : finish
          ? Math.round(this.length * 10)
          : Math.max(a[i - STRIDE], Math.round(distance * 10));
    a[i + 1] = Math.round(p.x * 50);
    a[i + 2] = Math.round(p.y * 50);
    a[i + 3] = Math.round(p.z * 50);
    a[i + 4] = Math.round(q.x * 32767);
    a[i + 5] = Math.round(q.y * 32767);
    a[i + 6] = Math.round(q.z * 32767);
    a[i + 7] = Math.round(q.w * 32767);
    a[i + 8] = Math.round(speed * 100);
    a[i + 9] = Math.round(steer * 1000);
    a[i + 10] = Math.round(wing * 1000);
    a[i + 11] = Math.round(prop * 1000);
    this.cursor += STRIDE;
    if (!finish) return;
    this.times.push(this.elapsed);
    if (!this.best || this.ticks < this.best.ticks) {
      this.best = {
        driver: this.build.driver,
        kart: this.build.kart,
        ticks: this.ticks,
        frames: a.slice(0, this.cursor),
      };
      if (this.build.gear) this.best.gear = cleanLoadout(this.build.gear);
      this.persisted = saveTape(this.key, this.best, this.store);
      this.improved = true;
    }
    a.copyWithin(0, i, i + STRIDE);
    a[0] = 0;
    this.cursor = STRIDE;
    this.ticks = 0;
  }
}
