import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { chooseSurface, moveOnSurface, newTraversal, readSurfaces } from "../src/game/simulation/surfaces";
import { forkCenter } from "../src/game/simulation/junction";
import { ballStops, ballRadius } from "../src/game/simulation/bankShot";

const root = "public/assets/maps/tilt";
const road = JSON.parse(readFileSync(root + ".json", "utf8"));
const markers = JSON.parse(readFileSync(root + "/track_data.json", "utf8"));
let route: typeof import("../src/render/course");
let deck: typeof import("../src/game/simulation/deck");

beforeAll(async () => {
  vi.resetModules();
  vi.stubEnv("ANTCARTS_TRACK", "tilt");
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

describe("Riptide Tilt", () => {
  it("leaves room to read the steel balls before the first banked turn", () => {
    expect(route.trackId).toBe("tilt");
    expect(road.name).toBe("Riptide Tilt");
    expect(route.width).toBe(28);
    expect(road.length).toBeCloseTo(route.routeLength(), 5);
    expect(road.main).toHaveLength(route.divisions);
    expect(road.checkpoints).toHaveLength(12);
    const { flight, highLanding, water } = route;
    expect(road.length).toBeGreaterThan(1300);
    expect(road.length).toBeLessThan(1430);
    expect(route.jumps).toHaveLength(0);
    expect(ballStops).toEqual([110, 208, 306]);
    for (let d = 40; d <= 365; ++d) {
      const t = d / road.length;
      expect(route.bank(t)).toBe(0);
      expect(route.elevation(t)).toBeCloseTo(0, 9);
      expect(route.curve.getTangentAt(t).x).toBeGreaterThan(0.96);
    }
    expect(route.itemRows[0] * route.routeLength()).toBeGreaterThan(320);
    expect(route.glideY(flight.start)).toBe(24);
    expect(route.glideY(flight.end)).toBe(17);
    expect(Math.max(...road.main.map((p: { bank: number }) => p.bank))).toBeGreaterThan((20 * Math.PI) / 180);
    const obstructions = [
      ...route.padDistances(road.length),
      ...route.hazards(road.length).map((h) => h.distance),
      ...route.itemRows.map((t) => t * road.length),
    ];
    expect(obstructions.filter((d) => d >= flight.ramp && d <= highLanding.end)).toEqual([]);
    expect(obstructions.filter((d) => d >= water.start && d < water.end)).toEqual([]);
    expect(obstructions.filter((d) => d >= 40 && d <= 320)).toEqual([]);
    expect(markers.ITEM_ROW).toHaveLength(route.itemRows.length);
    for (const row of markers.ITEM_ROW) {
      expect(row.pickups).toHaveLength(7);
      for (const [i, point] of row.pickups.entries())
        expect(point.y).toBeCloseTo(route.laneHeight(row.t, (i - 3) * 3), 5);
    }
  });

  it("drops into the Drain Cut on the left and climbs out before rejoining the launch lane", () => {
    const { cutIn, cutOut, cutLength, shortcutPoint, shortcutHeight, curve } = route;
    const start = cutIn * route.routeLength(),
      end = cutOut * route.routeLength();
    expect(end - start - cutLength).toBeGreaterThan(50);
    expect(shortcutHeight(0)).toBeCloseTo(5);
    expect(shortcutHeight(0.37)).toBeCloseTo(2);
    expect(shortcutHeight(1)).toBeCloseTo(14);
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

  it("checks 55 m sightlines, score reels, launcher gap and all riding surfaces on the compressed asset", async () => {
    const { scene, parser } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(readFileSync(root + ".glb")).buffer, "");
    expect(parser.json.extensionsRequired).toContain("EXT_meshopt_compression");
    scene.updateMatrixWorld(true);
    for (const channel of [
      "TiltOrange",
      "TiltBlue",
      "TiltIvory",
      "TiltChrome",
      "Tank",
      "Launch",
      "Service",
      "Upper",
      "Collision",
    ])
      expect(scene.getObjectByName(channel)?.userData.channel).toBe(channel);
    // Probe the compressed score reels in their own tangent planes.
    // Both inner openings must clear the complete scoring radius.
    const dye = [scene.getObjectByName("TiltOrange")!, scene.getObjectByName("TiltBlue")!];
    const shell = [...dye, scene.getObjectByName("TiltIvory")!, scene.getObjectByName("Girders")!];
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
      expect(painted).toBe(48);
    }
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    const collision = scene.getObjectByName("Collision") as Mesh;
    const gap = (p: Vector3) => {
      ray.ray.origin.set(p.x, 50, p.z);
      return Math.min(...ray.intersectObject(collision, false).map((hit) => Math.abs(hit.point.y - p.y)));
    };
    // Both moving steel balls must be visible from the opposite edge of
    // the road 55 metres upstream, including the twin-ball final lap.
    for (const stop of ballStops) {
      for (const lane of [-11, 0, 11]) {
        for (const x of [-9.45, 9.45]) {
          const start = laneAt(stop - 55, lane).setY(3.2);
          const delta = laneAt(stop, x).setY(ballRadius).sub(start);
          const distance = delta.length();
          const sightline = new Raycaster(start, delta.normalize(), 0, distance);
          expect(sightline.intersectObject(scene, true)).toHaveLength(0);
        }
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

  it("exits the flooded coin return, then takes both spring reel gates in all three laps", () => {
    const plan = readSurfaces(markers, "tilt", route.routeLength(), route.width);
    expect(route.cutIn * route.routeLength()).toBeGreaterThan(plan.water.end + 35);
    expect(plan.flight.ramp).toBeGreaterThan(route.cutOut * route.routeLength() + 50);
    const summit = route.elevation(plan.flight.start / route.routeLength());
    const basin = route.elevation((plan.water.start + 80) / route.routeLength());
    expect(summit - basin).toBeCloseTo(34);
    expect(plan.water.end - plan.water.start).toBeGreaterThan(145);
    const r = newTraversal();
    for (let lap = 1; lap <= 3; lap++) {
      for (let d = 0; d < route.routeLength(); d += 0.5) {
        chooseSurface(r, plan, d, 0, false, true);
        if (r.splash) {
          expect(r.motion.wing).toBe(0);
          expect(r.flights).toBe(lap - 1);
        }
        moveOnSurface(r, plan, 1 / 60, route.elevation(d / route.routeLength()), 30, 0, 0, false);
      }
      expect(r.motion.prop).toBe(0);
      expect(r.rings).toBe(plan.rings.length);
      expect([r.flights, r.clean, r.landings, r.dips, r.exits]).toEqual(Array(5).fill(lap));
    }
  });
});
