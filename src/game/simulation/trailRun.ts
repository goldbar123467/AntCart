import type { FlightMode } from "./flight";

// Consume events from the local driver, never rival animations, held buttons
// or historical lap records. A qualifying move stays banked until this run ends.
export class TrailRun {
  ready = false;
  boosts = 0;

  constructor(readonly track: string) {}

  reset() {
    this.ready = false;
    this.boosts = 0;
  }

  release(mode: FlightMode) {
    if (mode === "air") return;
    this.boosts++;
    if (this.track === "tokyo" && this.boosts >= 2) this.ready = true;
    if (this.track === "metro" && mode === "water") this.ready = true;
  }

  land(clean: boolean, upper: boolean, trick: boolean) {
    if (!clean) return;
    if (this.track === "roof" && upper) this.ready = true;
    if (this.track === "yuzu" && trick) this.ready = true;
  }

  overprint(mask: number) {
    if (this.track === "press" && mask === 7) this.ready = true;
  }

  serve() {
    if (this.track === "ice") this.ready = true;
  }

  snag(hits: number) {
    if (this.track === "loom" && hits === 2) this.ready = true;
  }

  graze(count: number) {
    if (this.track === "tilt" && count >= 2) this.ready = true;
  }

  express(lanes: number) {
    if (this.track === "maki" && lanes === 3) this.ready = true;
  }

  goldGate(hitsThisDive: number) {
    if (this.track === "onsen" && hitsThisDive === 3) this.ready = true;
  }
}
