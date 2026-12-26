import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { chooseSurface, moveOnSurface, newTraversal, readSurfaces } from "../src/game/simulation/surfaces";
import { forkCenter } from "../src/game/simulation/junction";
import { SailRun } from "../src/game/simulation/sailRun";

const root = "public/assets/maps/loom";
const road = JSON.parse(readFileSync(root + ".json", "utf8"));
const markers = JSON.parse(readFileSync(root + "/track_data.json", "utf8"));
let route: typeof import("../src/render/course");
let deck: typeof import("../src/game/simulation/deck");

beforeAll(async () => {
  vi.resetModules();
  vi.stubEnv("ANTCARTS_TRACK", "loom");
  route = await import("../src/render/course");
  deck = await import("../src/game/simulation/deck");
});
afterAll(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

function laneAt(d: number, lane: number) {
  const t = d / route.routeLength();
  const tangent = route.curve.getTangentAt(t);
  return route.curve
    .getPointAt(t)
    .setY(route.laneHeight(t, lane))
    .addScaledVector(new Vector3(-tangent.z, 0, tangent.x), lane);
}

describe("Spindle Riot", () => {
  it("keeps a straight climb across the chasm with a clear run-up and landing", () => {
    expect(route.trackId).toBe("loom");
    expect(road.name).toBe("Spindle Riot");
    expect(route.width).toBe(26);
    expect(road.length).toBeCloseTo(route.routeLength(), 5);
    expect(road.main).toHaveLength(route.divisions);
    expect(road.checkpoints).toHaveLength(12);
    const { flight, highLanding, water } = route;
    const span = flight.end - flight.start;
    expect(span).toBeGreaterThan(145);
    expect(span).toBeLessThan(165);
    expect(route.curve.getPointAt(flight.end / road.length).z).toBeGreaterThan(250);
    expect(route.jumps).toHaveLength(0);
    for (let d = flight.start; d < flight.end; ++d) {
      const t = d / road.length;
      expect(Math.abs(laneAt(d, 0).x - 25)).toBeLessThan(1.5);
      expect(route.curve.getTangentAt(t).z).toBeGreaterThan(0.99);
      expect(route.bank(t)).toBe(0);
    }
    expect(route.glideY(flight.start)).toBe(25);
    expect(route.glideY(flight.end)).toBe(30);
    expect(Math.max(...road.main.map((p: { bank: number }) => p.bank))).toBeGreaterThan((20 * Math.PI) / 180);
    const obstructions = [
      ...route.padDistances(road.length),
      ...route.hazards(road.length).map((h) => h.distance),
      ...route.itemRows.map((t) => t * road.length),
    ];
    expect(obstructions.filter((d) => d >= flight.ramp && d <= highLanding.end)).toEqual([]);
    expect(obstructions.filter((d) => d >= water.start && d < water.end)).toEqual([]);
    expect(markers.ITEM_ROW).toHaveLength(route.itemRows.length);
    for (const row of markers.ITEM_ROW) {
      expect(row.pickups).toHaveLength(7);
      for (const [i, point] of row.pickups.entries())
        expect(point.y).toBeCloseTo(route.laneHeight(row.t, (i - 3) * 3), 5);
    }
  });

  it("takes the Bobbin Cut, winds over the spindle and rejoins without a step", () => {
    const { cutIn, cutOut, cutLength, shortcutPoint, shortcutHeight, curve } = route;
    const start = cutIn * route.routeLength(),
      end = cutOut * route.routeLength();
    expect(end - start - cutLength).toBeGreaterThan(50);
    expect(shortcutHeight(0)).toBeCloseTo(12);
    expect(shortcutHeight(0.65)).toBeCloseTo(21);
    expect(shortcutHeight(1)).toBeCloseTo(19);
    for (const [u, t] of [
      [0, cutIn],
      [1, cutOut],
    ]) {
      expect(shortcutPoint(u).distanceTo(laneAt(t * route.routeLength(), forkCenter))).toBeLessThan(0.001);
      const heading = shortcutPoint(u + 0.001)
        .sub(shortcutPoint(u - 0.001))
        .normalize();
      expect(heading.angleTo(curve.getTangentAt(t))).toBeLessThan(0.53);
    }
    const enter = (lane: number) =>
      deck.chooseDeck(start - 0.1, deck.locate(laneAt(start + 0.5, lane), start - 0.1, false), false);
    expect(enter(forkCenter)).toBe(true);
    expect(enter(0)).toBe(false);
    let d = start;
    let maxGrade = 0;
    for (let i = 1; i <= 96; i++) {
      const s = deck.locate(shortcutPoint(i / 96), d, true);
      expect(s.progress * route.routeLength()).toBeGreaterThan(d);
      d = s.progress * route.routeLength();
      const rise = shortcutHeight(i / 96) - shortcutHeight((i - 1) / 96);
      maxGrade = Math.max(maxGrade, (96 * Math.abs(rise)) / cutLength);
    }
    // Leave room for the low chase camera under full acceleration.
    expect(maxGrade).toBeLessThan(0.32);
    expect(d).toBeCloseTo(end, 3);
  });

  it("decodes the kite frames, checks all decks and keeps the launch gap open", async () => {
    const { scene, parser } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(readFileSync(root + ".glb")).buffer, "");
    expect(parser.json.extensionsRequired).toContain("EXT_meshopt_compression");
    scene.updateMatrixWorld(true);
    for (const channel of [
      "LoomRed",
      "LoomBlue",
      "LoomSilk",
      "Tank",
      "Launch",
      "Service",
      "Upper",
      "Collision",
    ])
      expect(scene.getObjectByName(channel)?.userData.channel).toBe(channel);
    // Probe the compressed diamond frames in their own tangent planes.
    // Both inner openings must clear the complete scoring radius.
    const dye = [scene.getObjectByName("LoomRed")!, scene.getObjectByName("LoomBlue")!];
    const shell = [...dye, scene.getObjectByName("LoomSilk")!, scene.getObjectByName("Girders")!];
    for (const [i, ring] of route.rings.entries()) {
      const forward = route.curve.getTangentAt(ring.distance / route.routeLength());
      const right = new Vector3(-forward.z, 0, forward.x);
      const origin = laneAt(ring.distance, ring.lane).setY(ring.height).addScaledVector(forward, -1);
      const through = new Raycaster(origin.clone(), forward, 0, 2);
      let painted = 0;
      for (let j = 0; j < 48; ++j) {
        const angle = ((j + 0.5) * Math.PI) / 24;
        const radius = right.clone().multiplyScalar(Math.cos(angle)).setY(Math.sin(angle));
        through.ray.origin.copy(origin).addScaledVector(radius, ring.radius);
        expect(through.intersectObjects(shell, false)).toHaveLength(0);
        through.ray.origin.copy(origin).addScaledVector(radius, 5.25);
        const hits = through.intersectObjects(dye, false);
        expect(hits.length).toBeGreaterThan(0);
        if (hits[0].object === dye[i]) ++painted;
      }
      expect(painted).toBe(24); // Alternating quadrants switch dye at the second kite.
    }
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    const collision = scene.getObjectByName("Collision") as Mesh;
    const gap = (p: Vector3) => {
      ray.ray.origin.set(p.x, 50, p.z);
      return Math.min(...ray.intersectObject(collision, false).map((hit) => Math.abs(hit.point.y - p.y)));
    };
    // All six pitch targets need clearance from the exported kite frames.
    const run = new SailRun(route.flight);
    for (let lap = 0; lap < 3; ++lap) {
      run.reset(lap);
      for (const { d, lane } of run.targets) {
        const p = laneAt(d, lane).setY(route.glideY(d));
        const up = new Raycaster(p, new Vector3(0, 1, 0), 0, 12);
        expect(up.intersectObject(scene, true)).toHaveLength(0);
      }
    }
    let worst = 0;
    for (let i = 0; i < route.divisions; i++) {
      const d = ((i + 0.5) * route.routeLength()) / route.divisions;
      if (d > route.flight.start && d < route.flight.end) {
        expect(gap(laneAt(d, 0))).toBe(Infinity);
        continue;
      }
      for (const lane of [-11, -2.75, 0, 2.75, 11]) worst = Math.max(worst, gap(laneAt(d, lane)));
      if (d > route.flight.end && d < route.highLanding.end) {
        const p = laneAt(d, route.highLanding.lane);
        p.y += route.upperOffset(d);
        worst = Math.max(worst, gap(p));
      }
    }
    for (let i = 0; i < 96; i++) worst = Math.max(worst, gap(route.shortcutPoint((i + 0.5) / 96)));
    expect(worst).toBeLessThan(0.1);
  });

  it("passes both kite frames and the dye vat in sequence over three laps", () => {
    const plan = readSurfaces(markers, "loom", route.routeLength(), route.width);
    expect(route.cutIn * route.routeLength()).toBeGreaterThan(plan.water.end + 65);
    expect(plan.water.start).toBeGreaterThan(plan.highLanding.end + 65);
    const summit = route.elevation(plan.flight.start / route.routeLength());
    const basin = route.elevation((plan.water.start + 80) / route.routeLength());
    expect(summit - basin).toBeCloseTo(27);
    expect(plan.water.end - plan.water.start).toBeGreaterThan(155);
    const r = newTraversal();
    for (let lap = 1; lap <= 3; lap++) {
      for (let d = 0; d < route.routeLength(); d += 0.5) {
        chooseSurface(r, plan, d, 0, false, true);
        if (r.splash) {
          expect(r.motion.wing).toBe(0);
          expect(r.rings).toBe(plan.rings.length);
        }
        moveOnSurface(r, plan, 1 / 60, route.elevation(d / route.routeLength()), 30, 0, 0, false);
      }
      expect(r.motion.prop).toBe(0);
      expect([r.flights, r.clean, r.landings, r.dips, r.exits]).toEqual(Array(5).fill(lap));
    }
  });
});
