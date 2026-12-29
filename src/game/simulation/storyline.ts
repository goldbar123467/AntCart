import type { Beat } from "../../render/courses/types";

/** Hands out each caption once, as the kart reaches its spot on its lap. */
export class Storyline {
  private readonly told: boolean[];
  constructor(private readonly beats: readonly Beat[], private readonly lapLength: number) {
    this.told = beats.map(() => false);
  }
  reset() {
    this.told.fill(false);
  }
  /** Laps count from 0. A beat that was passed long ago, on a branch perhaps,
   * is dropped rather than told about something that is out of sight. */
  tick(lap: number, distance: number): string | undefined {
    const d = distance - lap * this.lapLength;
    let line: string | undefined;
    this.beats.forEach((b, i) => {
      if (this.told[i] || b.lap !== lap + 1 || d < b.at) return;
      this.told[i] = true;
      if (d < b.at + 45) line = b.say;
    });
    return line;
  }
}
