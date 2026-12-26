import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { entryLine, forkCenter } from "../src/game/simulation/junction";
import { plates, offset } from "../src/game/simulation/sushiRun";

let route: typeof import("../src/render/course");
let deck: typeof import("../src/game/simulation/deck");
let length: number;

beforeAll(async () => {
  vi.resetModules();
  vi.stubEnv("ANTCARTS_TRACK", "maki");
  route = await import("../src/render/course");
  deck = await import("../src/game/simulation/deck");
  length = route.routeLength();
});

afterAll(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

function position(d: number, lane: number) {
  const t = d / length;
  const tangent = route.curve.getTangentAt(t);
  return route.curve
    .getPointAt(t)
    .setY(route.laneHeight(t, lane))
    .addScaledVector(new Vector3(-tangent.z, 0, tangent.x), lane);
}

describe("Maki Switch conveyor alignment", () => {
  it("keeps the grid and three switches readable, with room to choose the left fork", () => {
    expect(route.trackId).toBe("maki");
    expect(route.width).toBe(26);
    expect(length).toBeGreaterThan(1400);
    expect(length).toBeLessThan(1500);
    for (const d of [-17, -11, -5, 0, ...plates]) {
      const t = ((length + d) % length) / length;
      expect(route.curve.getTangentAt(t).x).toBeGreaterThan(0.998);
      expect(route.elevation(t)).toBe(0);
      expect(route.bank(t)).toBe(0);
    }
    expect(route.cutIn * length - plates[plates.length - 1]).toBeGreaterThan(38);
    const objects = [
      ...route.padDistances(length),
      ...route.hazards(length).map((h) => h.distance),
      ...route.itemRows.map((t) => t * length),
    ];
    for (const d of objects) {
      expect(d).toBeGreaterThan(260);
      expect(d).toBeLessThan(length - 20);
      expect(d < route.flight.ramp || d > route.highLanding.end).toBe(true);
      expect(d < route.water.start || d > route.water.end).toBe(true);
    }
  });

  it("keeps both outer lines and the centre moving forward through each fold", () => {
    // Project physical positions back to the engine at half-metre intervals.
    // A fold tighter than the road radius would reverse the inside racing line.
    let worstLane = 0,
      worstProgress = 0,
      centreError = 0,
      minForward = Infinity;
    const state = deck.projection();
    for (const lane of [-11.8, 0, 11.8]) {
      let previous = 0;
      for (let d = 0.5; d < length - 0.5; d += 0.5) {
        const s = deck.locate(position(d, lane), previous, false, state);
        const measured = s.progress * length;
        minForward = Math.min(minForward, measured - previous);
        worstLane = Math.max(worstLane, Math.abs(s.lateral - lane));
        worstProgress = Math.max(worstProgress, Math.abs(measured - d));
        if (lane === 0) centreError = Math.max(centreError, Math.abs(measured - d));
        previous = measured;
      }
    }
    expect(minForward).toBeGreaterThan(0.35);
    expect(worstLane).toBeLessThan(0.05);
    expect(centreError).toBeLessThan(0.01);
    // Projection uses the baked tangents at 512 anchors. Even on the
    // inside of a return drum, stay within a tenth of one anchor interval.
    expect(worstProgress).toBeLessThan(length / route.divisions / 10);
    expect(route.bank(1198 / length)).toBeGreaterThan(Math.PI / 9);
    expect(route.bank(1370 / length)).toBeLessThan(-Math.PI / 9);
  });

  it("lets left-lane racers enter and leave the Wasabi Cut at road height", () => {
    const { cutIn, cutOut, cutLength, shortcutPoint, shortcutHeight, curve } = route;
    const start = cutIn * length,
      end = cutOut * length;
    expect(end - start - cutLength).toBeGreaterThan(45);
    expect(cutLength / 24).toBeLessThan((end - start) / 32);
    const enter = (lane: number) =>
      deck.chooseDeck(start - 0.15, deck.locate(position(start + 0.35, lane), start - 0.15, false), false);
    expect(enter(forkCenter)).toBe(true);
    expect(enter(entryLine + 0.2)).toBe(false);
    for (const [u, d] of [
      [0, start],
      [1, end],
    ]) {
      const v = shortcutPoint(u + 0.001).sub(shortcutPoint(u - 0.001));
      expect(v.angleTo(curve.getTangentAt(d / length))).toBeLessThan(0.67);
      expect(shortcutPoint(u).distanceTo(position(d, forkCenter))).toBeLessThan(0.001);
      expect(route.bank(d / length)).toBe(0);
    }
    let previous = start,
      grade = 0;
    for (let i = 1; i <= 192; ++i) {
      const s = deck.locate(shortcutPoint(i / 192), previous, true);
      expect(s.progress * length).toBeGreaterThan(previous);
      previous = s.progress * length;
      grade = Math.max(
        grade,
        (Math.abs(shortcutHeight(i / 192) - shortcutHeight((i - 1) / 192)) * 192) / cutLength,
      );
    }
    expect(grade).toBeLessThan(0.29);
    expect(previous).toBeCloseTo(end, 3);
    expect(route.flight.ramp - end).toBeGreaterThan(70);
  });

  it("keeps the switches visible and the fork rideable on the compressed road", async () => {
    const asset = Uint8Array.from(readFileSync("public/assets/maps/maki.glb"));
    const { scene, parser } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(asset.buffer, "");
    expect(parser.json.extensionsRequired).toContain("EXT_meshopt_compression");
    scene.updateMatrixWorld(true);
    const collision = scene.getObjectByName("Collision") as Mesh;
    const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    const gap = (p: Vector3) => {
      down.ray.origin.set(p.x, 50, p.z);
      return Math.min(...down.intersectObject(collision, false).map((hit) => Math.abs(hit.point.y - p.y)));
    };
    for (const d of plates)
      for (const lane of [-offset, offset]) {
        const eye = position(d - 48, -lane).setY(3.2);
        const delta = position(d, lane).setY(0.1).sub(eye);
        const sightline = new Raycaster(eye, delta.clone().normalize(), 0, delta.length());
        expect(sightline.intersectObject(scene, true)).toHaveLength(0);
      }
    let worst = 0;
    for (let i = 0; i < 96; ++i) {
      const u = (i + 0.5) / 96;
      const slope = route.shortcutPoint(u + 0.001).sub(route.shortcutPoint(u - 0.001));
      const side = new Vector3(-slope.z, 0, slope.x).normalize();
      for (const lane of [-3, 0, 3])
        worst = Math.max(worst, gap(route.shortcutPoint(u).addScaledVector(side, lane)));
    }
    expect(worst).toBeLessThan(0.05);
    for (let i = 0; i < route.divisions; ++i) {
      const d = (length * (i + 0.5)) / route.divisions;
      if (d > route.flight.start && d < route.flight.end) {
        expect(gap(position(d, 0))).toBe(Infinity);
        continue;
      }
      for (const lane of [-11, 0, 11]) worst = Math.max(worst, gap(position(d, lane)));
      if (d > route.flight.end && d < route.highLanding.end) {
        const p = position(d, route.highLanding.lane);
        p.y += route.upperOffset(d);
        worst = Math.max(worst, gap(p));
      }
    }
    expect(worst).toBeLessThan(0.15);
  });

  it("provides a straight launch, two updraft lanes and a separate rinse tank", () => {
    const { flight, water, highLanding, rings } = route;
    expect(flight.end - flight.start).toBeGreaterThan(130);
    for (let d = flight.ramp; d <= flight.end; d++) {
      expect(route.curve.getTangentAt(d / length).x).toBeLessThan(-0.998);
      expect(route.bank(d / length)).toBe(0);
    }
    expect(rings).toHaveLength(2);
    for (const r of rings) {
      expect(r.distance).toBeGreaterThan(flight.start);
      expect(r.distance).toBeLessThan(flight.end);
      expect(r.height).toBeCloseTo(route.elevation(r.distance / length) + 2.1);
    }
    expect(route.upperOffset(flight.end)).toBeCloseTo(5.2);
    expect(route.upperOffset(highLanding.end)).toBe(0);
    expect(water.start - highLanding.end).toBeGreaterThan(100);
    expect(route.elevation((water.start + 80) / length)).toBeCloseTo(water.surface - 10);
    for (const seam of [
      flight.ramp,
      flight.start,
      flight.end,
      highLanding.end,
      water.start,
      water.exitRamp,
      water.end,
      length,
    ]) {
      const dy = route.elevation((seam + 0.01) / length) - route.elevation((seam - 0.01) / length);
      expect(Math.abs(dy)).toBeLessThan(0.012);
    }
  });
});
