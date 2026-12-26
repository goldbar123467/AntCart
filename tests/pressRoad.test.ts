import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { chooseSurface, moveOnSurface, newTraversal, readSurfaces } from "../src/game/simulation/surfaces";
import { forkCenter } from "../src/game/simulation/junction";

const root = "public/assets/maps/press";
const road = JSON.parse(readFileSync(root + ".json", "utf8"));
const markers = JSON.parse(readFileSync(root + "/track_data.json", "utf8"));
let route: typeof import("../src/render/course");
let deck: typeof import("../src/game/simulation/deck");

beforeAll(async () => {
  vi.resetModules();
  vi.stubEnv("ANTCARTS_TRACK", "press");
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

describe("Misprint Mile", () => {
  it("leaves a level unbroken paper feed for the ink registration challenge", () => {
    expect(route.trackId).toBe("press");
    expect(road.name).toBe("Misprint Mile");
    expect(route.width).toBe(24);
    expect(road.length).toBeCloseTo(route.routeLength(), 5);
    expect(road.main).toHaveLength(route.divisions);
    expect(road.checkpoints).toHaveLength(12);
    for (let d = 0; d <= 260; d += 2) {
      const p = laneAt(d, 0);
      expect(p.y).toBe(0);
      expect(route.bank(d / road.length)).toBe(0);
      if (d <= 228) expect(Math.abs(p.z)).toBeLessThan(0.01);
    }
    const obstructions = [
      ...route.itemRows.map((t) => t * road.length),
      ...route.padDistances(road.length),
      ...route.hazards(road.length).map((h) => h.distance),
    ];
    expect(Math.min(...obstructions)).toBeGreaterThan(260);
    expect(markers.ITEM_ROW).toHaveLength(route.itemRows.length);
    for (const row of markers.ITEM_ROW) {
      expect(row.pickups).toHaveLength(7);
      for (const [i, point] of row.pickups.entries())
        expect(point.y).toBeCloseTo(route.laneHeight(row.t, (i - 3) * 3), 5);
    }
  });

  it("routes left into a raised fold with continuous progress and flush, shallow joins", () => {
    const { cutIn, cutOut, cutLength, shortcutPoint, shortcutHeight, curve } = route;
    const start = cutIn * route.routeLength(),
      end = cutOut * route.routeLength();
    expect(end - start - cutLength).toBeGreaterThan(60);
    expect(shortcutHeight(0.58)).toBeGreaterThan(13);
    for (const [u, t] of [
      [0, cutIn],
      [1, cutOut],
    ]) {
      expect(shortcutPoint(u).distanceTo(laneAt(t * route.routeLength(), forkCenter))).toBeLessThan(0.001);
      const heading = shortcutPoint(u + 0.001)
        .sub(shortcutPoint(u - 0.001))
        .normalize();
      expect(heading.angleTo(curve.getTangentAt(t))).toBeLessThan(0.58);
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
      maxGrade = Math.max(maxGrade, (96 * rise) / cutLength);
    }
    // The first steeper fold cropped the rear tires in chase view.
    expect(maxGrade).toBeLessThan(0.32);
    expect(d).toBeCloseTo(end, 3);
  });

  it("decodes the press rollers and verifies all decks plus the open launch gap", async () => {
    const { scene, parser } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(readFileSync(root + ".glb")).buffer, "");
    expect(parser.json.extensionsRequired).toContain("EXT_meshopt_compression");
    scene.updateMatrixWorld(true);
    for (const channel of [
      "PressPink",
      "PressBlue",
      "Stock",
      "Tank",
      "Launch",
      "Service",
      "Upper",
      "Collision",
    ])
      expect(scene.getObjectByName(channel)?.userData.channel).toBe(channel);
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    const collision = scene.getObjectByName("Collision") as Mesh;
    const gap = (p: Vector3) => {
      ray.ray.origin.set(p.x, 50, p.z);
      return Math.min(...ray.intersectObject(collision, false).map((hit) => Math.abs(hit.point.y - p.y)));
    };
    let worst = 0;
    for (let i = 0; i < route.divisions; i++) {
      const d = ((i + 0.5) * route.routeLength()) / route.divisions;
      if (d > route.flight.start && d < route.flight.end) {
        expect(gap(laneAt(d, 0))).toBe(Infinity);
        continue;
      }
      worst = Math.max(worst, gap(laneAt(d, [-11, -2.75, 2.75, 11][i % 4])));
      if (d > route.flight.end && d < route.highLanding.end) {
        const p = laneAt(d, route.highLanding.lane);
        p.y += route.upperOffset(d);
        worst = Math.max(worst, gap(p));
      }
    }
    for (let i = 0; i < 96; i++) worst = Math.max(worst, gap(route.shortcutPoint((i + 0.5) / 96)));
    expect(worst).toBeLessThan(0.1);
  });

  it("clears both spool apertures and the wash in sequence on three laps", () => {
    const plan = readSurfaces(markers, "press", route.routeLength(), route.width);
    expect(plan.flight.ramp).toBeGreaterThan(route.cutOut * route.routeLength());
    expect(plan.water.start).toBeGreaterThan(plan.highLanding.end + 65);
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
