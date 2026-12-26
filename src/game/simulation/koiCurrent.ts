// Distances follow the same underwater centreline as the route collider.
// Each submerged hoop spans the water column, so hopping is fair game.
export const finReach = 3.1;
const offsets = [
  [-4, 0, 4],
  [4, 0, -4],
  [-4.6, 3.3, -3.6],
] as const;

export class KoiCurrent {
  readonly stations: { distance: number; lane: number }[];
  lap = 0;
  next = 0;
  hits = 0;
  streaks = 0;
  private prev = -1;
  private lane = 0;

  constructor(water: { start: number; end: number }) {
    this.stations = [0.28, 0.51, 0.74].map((t, i) => ({
      distance: water.start + t * (water.end - water.start),
      lane: offsets[0][i],
    }));
  }

  reset(lap = 0) {
    const line = offsets[lap % offsets.length];
    this.lap = lap;
    this.prev = -1;
    this.hits = this.next = 0;
    if (lap === 0) this.streaks = 0;
    for (let i = 0; i < this.stations.length; i++) this.stations[i].lane = line[i];
  }

  // Consume a station on the first forward crossing, whether it scored or
  // not. A spin or reverse through an old gate cannot farm another award.
  tick(lap: number, d: number, lane: number, eligible: boolean) {
    if (lap !== this.lap) this.reset(lap);
    const from = this.prev,
      x = this.lane;
    this.prev = d;
    this.lane = lane;
    const gate = this.stations[this.next];
    if (!gate || d < gate.distance || from < 0 || from >= gate.distance) return 0;
    this.next++;
    const crossing = x + ((lane - x) * (gate.distance - from)) / (d - from);
    if (!eligible || Math.abs(crossing - gate.lane) > finReach) return 0;
    if (++this.hits === 2) this.streaks++;
    return this.hits;
  }
}
