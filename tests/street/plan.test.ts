import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import type { CourseDef } from "../../src/render/courses/types";
import type { Landmark } from "../../src/render/street/plan";
import { alleys } from "./alleys";

const maps = ["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt", "maki"];

async function plan(id: string, layout?: CourseDef, landmarks: Landmark[] = []) {
  vi.resetModules();
  vi.stubEnv("ANTCARTS_TRACK", id);
  if (layout) vi.doMock("../../src/render/courses/index.ts", () => ({ layouts: { [id]: layout } }));
  const course = await import("../../src/render/course");
  const { planStreet } = await import("../../src/render/street/plan");
  const start = performance.now(),
    street = planStreet({ landmarks }),
    ms = performance.now() - start;
  const { lots, towers, bends } = street;
  const built = lots.filter((l) => l.deck === 0).reduce((s, l) => s + l.wide, 0) / 2 / course.routeLength();
  if (process.env.SHOW) console.log(`${id}: ${lots.length} houses, ${towers.length} towers, ${lots.filter((l) => l.star).length} stars in ${bends.length} bends, ${Math.round(built * 100)}% of both kerbs, ${ms.toFixed(0)} ms`);
  return { ...street, ...course, built };
}
/** Everything a wall may touch, checked against every road on every lap. */
function standClear({ lots, clearance }: Awaited<ReturnType<typeof plan>>) {
  let least = Infinity;
  for (const lot of lots) {
    const top = lot.street + lot.floors * 4 + 0.8;
    expect(top).toBeLessThanOrEqual(lot.ceiling + 0.01);
    expect(lot.front.length).toBeGreaterThan(1);
    for (let i = 0; i < lot.front.length; i++) {
      const p = lot.front[i],
        q = lot.front[Math.min(i + 1, lot.front.length - 1)];
      for (const u of [0, 0.25, 0.5, 0.75])
        for (const back of [0, 0.33, 0.67, 1]) {
          const mix = (a: number, b: number, c: number, d: number) => (a * (1 - u) + b * u) * (1 - back) + (c * (1 - u) + d * u) * back;
          const x = mix(p.x, q.x, p.backX, q.backX),
            z = mix(p.z, q.z, p.backZ, q.backZ);
          least = Math.min(least, clearance(x, z, lot.foot - 3.5, top - 5.5));
        }
    }
  }
  return least;
}

// Ten maps are loaded one after the other. Give a busy machine time for it.
describe("Street walls along any road", { timeout: 20000 }, () => {
  afterEach(() => vi.doUnmock("../../src/render/courses/index.ts"));
  afterAll(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  it.each(maps)("stand at the kerb and never on a road on %s", async (id) => {
    const street = await plan(id);
    // Most of the lap runs between houses. Leaps and open water do not.
    expect(street.built).toBeGreaterThan(0.65);
    expect(standClear(street)).toBeGreaterThan(1.3);
  });
  it("line a tight street race of nine to eleven metres", async () => {
    const street = await plan("tokyo", alleys);
    expect(street.built).toBeGreaterThan(0.6);
    expect(standClear(street)).toBeGreaterThan(1.3);
    // Every tight bend has a corner house of its own on the inside.
    expect(street.lots.filter((l) => l.deck === 0 && l.turn > 45).length).toBeGreaterThan(5);
    // And nearly every one has a best front, right where a driver looks.
    expect(street.bends.length).toBeGreaterThan(12);
    expect(street.lots.filter((l) => l.star).length).toBeGreaterThan(street.bends.length * 0.7);
  });
  it("keep the view to a landmark free", async () => {
    const cat = { x: -40, z: 60, clear: 20, half: 8, views: [{ from: 40, to: 100, low: 14 }] };
    const free = await plan("tokyo", alleys, [cat]),
      { curve, routeLength, elevation, lots, towers } = free;
    for (const lot of lots) for (const p of lot.front) expect(Math.hypot(p.x - cat.x, p.z - cat.z)).toBeGreaterThan(cat.clear);
    const roofs = [
      ...lots.map((l) => ({ x: (l.front[0].x + l.front.at(-1)!.backX) / 2, z: (l.front[0].z + l.front.at(-1)!.backZ) / 2, reach: 4, top: l.street + l.floors * 4 + 0.8 })),
      ...towers.map((t) => ({ x: t.x, z: t.z, reach: t.half, top: t.top })),
    ];
    for (let d = 40; d <= 100; d += 10) {
      const eye = curve.getPointAt(d / routeLength()),
        y = elevation(d / routeLength()) + 3.6;
      for (let u = 0.05; u < 0.95; u += 0.01) {
        const [x, z] = [eye.x + (cat.x - eye.x) * u, eye.z + (cat.z - eye.z) * u];
        for (const r of roofs) if (Math.hypot(r.x - x, r.z - z) < r.reach) expect(r.top).toBeLessThan(y + (14 - y) * u + 0.6);
      }
    }
  });
});
