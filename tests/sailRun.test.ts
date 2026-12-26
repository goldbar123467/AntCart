import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SailRun, sailReach } from "../src/game/simulation/sailRun";
import {
  chooseSurface,
  moveOnSurface,
  newTraversal,
  type SurfacePlan,
} from "../src/game/simulation/surfaces";
import { TrailRun } from "../src/game/simulation/trailRun";
import { flightDesign, TrailArt } from "../src/render/flightTrails";

const data = JSON.parse(readFileSync("public/assets/maps/loom/track_data.json", "utf8"));
const plan: SurfacePlan = data.surfaces;
const f = plan.flight;

function glide(run: SailRun, lap: number, aim: boolean, lift: boolean, level: boolean, speed = 31) {
  const s = newTraversal(),
    events: number[] = [];
  for (let d = f.start - 2; d < f.end + 4; d += speed / 120) {
    const t = d < run.targets[0].d + 1 ? run.targets[0] : run.targets[1];
    const lane = aim ? t.lane : -10;
    chooseSurface(s, plan, d, lane, false, true);
    const u = (d - f.start) / (f.end - f.start);
    const baseline = 25 + 5 * u + 36 * u * (1 - u);
    moveOnSurface(s, plan, 1 / 120, baseline, speed, 0, lift && (!level || u < 0.56) ? -0.88 : 0, false);
    const e = run.update(lap, s, true);
    if (e) events.push(e);
  }
  return events;
}
describe("Spindle Riot", () => {
  it.each([24, 31, 44])("lets players pull up and level out at %s m/s on all three laps", (speed) => {
    const r = new SailRun(f);
    const s = newTraversal();
    s.d = data.length - 0.01;
    r.update(0, s, true);
    for (let lap = 0; lap < 3; lap++) {
      expect(glide(r, lap, true, true, true, speed)).toEqual([1, 2, 3]);
      expect([r.hits, r.paired, r.banks]).toEqual([2, lap + 1, lap + 1]);
      expect([r.boost, r.guard]).toEqual(lap === 2 ? [3.6, 8] : [2.4, 4]);
    }
    expect(r.targets[1].lane).toBeGreaterThan(sailReach);
    r.reset();
    expect(r.targets.every((t) => !t.taken)).toBe(true);
    expect(r.paired + r.hits + r.banks + r.boost + r.guard).toBe(0);
  });
  it("does not credit hands-off, distant passes or release from a missed bank", () => {
    const r = new SailRun(f);
    expect(glide(r, 0, true, false, true)).toEqual([]);
    expect(glide(r, 0, true, true, true)).toEqual([]);
    expect(glide(r, 1, false, true, true)).toEqual([]);
    expect(glide(r, 2, true, true, false)).toEqual([1, 2]);
    expect([r.boost, r.guard, r.hits]).toEqual([0, 0, 2]);
  });
  it("cannot harvest again while in reverse, during a different lap or crossing on the road", () => {
    const r = new SailRun(f),
      s = newTraversal();
    s.d = f.start;
    s.mode = "air";
    s.launch = true;
    r.update(0, s, true);
    s.launch = false;
    s.motion.lift = 4;
    s.motion.pitch = 0.3;
    s.d = r.targets[0].d + 0.2;
    expect(r.update(0, s, true)).toBe(1);
    s.d -= 2;
    expect(r.update(0, s, false)).toBe(0);
    s.d += 2;
    expect(r.update(0, s, true)).toBe(0);
    s.d = r.targets[1].d + 1;
    expect(r.update(1, s, true)).toBe(0);
    expect(r.hits).toBe(0);
    s.mode = "road";
    s.launch = true;
    expect(r.update(2, s, true)).toBe(0);
  });
  it("requires a pair from the current glide, even when the touchdown is hard", () => {
    const trail = new TrailRun("loom");
    trail.land(true, true, true);
    trail.snag(1);
    expect(trail.ready).toBe(false);
    trail.snag(2);
    expect(trail.ready).toBe(true);
    trail.reset();
    expect(trail.ready).toBe(false);
    const other = new TrailRun("ice");
    other.snag(2);
    expect(other.ready).toBe(false);
  });
  it("uses one bounded, animated pair of dragon masks above and below water", () => {
    const art = new TrailArt(flightDesign("loom")!);
    const g = art.mesh.geometry;
    const p = g.getAttribute("position");
    for (const water of [false, true]) {
      const before = p.array.slice();
      art.begin(water, 1, 0.23, 0.32);
      for (const s of [-1, 1]) art.paint(1, s, s * 1.8, 0.7, 0.2);
      art.finish();
      expect(g.getAttribute("position")).toBe(p);
      expect(g.drawRange.count).toBeGreaterThan(100);
      expect(g.drawRange.count).toBeLessThanOrEqual(g.index!.count);
      expect(p.array.every(Number.isFinite)).toBe(true);
      expect(p.array.some((v, i) => v !== before[i])).toBe(true);
    }
  });
});
