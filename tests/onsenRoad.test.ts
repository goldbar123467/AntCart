import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { chooseSurface, moveOnSurface, newTraversal, readSurfaces } from "../src/game/simulation/surfaces";
import { forkCenter } from "../src/game/simulation/junction";

const file = "public/assets/maps/onsen";
const data = JSON.parse(readFileSync(file + ".json", "utf8"));
const triggers = JSON.parse(readFileSync(file + "/track_data.json", "utf8"));
let route: typeof import("../src/render/course");
let deck: typeof import("../src/game/simulation/deck");

beforeAll(async () => {
  vi.resetModules();
  vi.stubEnv("ANTCARTS_TRACK", "onsen");
  route = await import("../src/render/course");
  deck = await import("../src/game/simulation/deck");
});
afterAll(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Koi Kiln Springs", () => {
  it("separates the bath, bamboo chute, flight and finish and retains all seven pickup rows", () => {
    const { curve, width, cutIn, cutOut, water, flight, highLanding, divisions, itemRows } = route;
    expect(route.trackId).toBe("onsen");
    expect(width).toBe(25);
    expect(data.length).toBeCloseTo(route.routeLength(), 5);
    expect(curve.getTangentAt(0).angleTo(curve.getTangentAt(1))).toBeLessThan(0.002);
    expect(data.main).toHaveLength(divisions);
    expect(data.checkpoints).toHaveLength(12);
    expect(data.pads).toHaveLength(route.padLanes.length);
    expect(itemRows).toHaveLength(7);
    const gates = [
      0,
      water.start,
      water.exitRamp,
      water.end,
      cutIn * data.length,
      cutOut * data.length,
      flight.ramp,
      flight.start,
      flight.end,
      highLanding.end,
      data.length,
    ];
    expect(gates.every((d, i) => i === 0 || d > gates[i - 1])).toBe(true);
    itemRows.forEach((t, i) => {
      const row = triggers.ITEM_ROW[i];
      expect(row.pickups).toHaveLength(7);
      expect(row.t).toBeCloseTo(t, 6);
      expect(row.pickups[3].y).toBeCloseTo(route.elevation(t), 5);
    });
  });
  it("keeps both bamboo mouths flush and the chute open through the left gate", () => {
    const { cutIn, cutOut, curve, bank, shortcutPoint, cutLength, routeLength } = route;
    const length = routeLength();
    expect((cutOut - cutIn) * length - cutLength).toBeGreaterThan(50);
    for (const [u, t] of [
      [0, cutIn],
      [1, cutOut],
    ]) {
      const dir = curve.getTangentAt(t);
      const main = curve
        .getPointAt(t)
        .setY(route.elevation(t))
        .addScaledVector(new Vector3(-dir.z, 0, dir.x), forkCenter);
      expect(main.distanceTo(shortcutPoint(u))).toBeLessThan(0.001);
      expect(bank(t)).toBe(0);
    }
    const t = cutIn + 0.45 / length,
      v = curve.getTangentAt(t),
      prior = cutIn * length - 0.2;
    const gate = (lane: number) =>
      deck.locate(curve.getPointAt(t).addScaledVector(new Vector3(-v.z, 0, v.x), lane), prior, false);
    expect(deck.chooseDeck(prior, gate(forkCenter), false)).toBe(true);
    expect(deck.chooseDeck(prior, gate(0), false)).toBe(false);
    let d = cutIn * length;
    for (let i = 1; i <= 96; i++) {
      const pos = deck.locate(shortcutPoint(i / 96), d, true);
      expect(pos.progress * length).toBeGreaterThan(d);
      d = pos.progress * length;
    }
    expect(d).toBeCloseTo(cutOut * length, 3);
  });
  it("decodes the coloured carp and checks the collision strip below each riding surface", async () => {
    const { scene, parser } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(readFileSync(file + ".glb")).buffer, "");
    expect(parser.json.extensionsRequired).toContain("EXT_meshopt_compression");
    scene.updateMatrixWorld(true);
    for (const name of [
      "KoiBlue",
      "KoiRed",
      "Pith",
      "Bamboo",
      "BambooGold",
      "Tank",
      "Launch",
      "Upper",
      "Collision",
    ])
      expect(scene.getObjectByName(name)?.userData.channel).toBe(name);
    const collider = scene.getObjectByName("Collision") as Mesh;
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    const gap = (p: Vector3) => {
      ray.ray.origin.set(p.x, 50, p.z);
      return Math.min(...ray.intersectObject(collider, false).map((hit) => Math.abs(hit.point.y - p.y)));
    };
    let error = 0;
    for (let i = 0; i < route.divisions; i++) {
      const t = (i + 0.5) / route.divisions;
      const d = t * route.routeLength();
      const p = route.curve.getPointAt(t);
      const dir = route.curve.getTangentAt(t);
      if (d > route.flight.start && d < route.flight.end) {
        expect(gap(p)).toBe(Infinity);
        continue;
      }
      const onLane = (lane: number) =>
        p
          .clone()
          .addScaledVector(new Vector3(-dir.z, 0, dir.x), lane)
          .setY(route.laneHeight(t, lane));
      error = Math.max(error, gap(onLane([-11, -2.75, 2.75, 11][i % 4])));
      if (d > route.flight.end && d < route.highLanding.end) {
        const upper = onLane(route.highLanding.lane);
        upper.y += route.upperOffset(d);
        error = Math.max(error, gap(upper));
      }
    }
    for (let i = 0; i < 96; i++) error = Math.max(error, gap(route.shortcutPoint((i + 0.5) / 96)));
    expect(error).toBeLessThan(0.1);
  });
  it("retracts the propeller before flight and clears the late landing on three laps", () => {
    const plan = readSurfaces(triggers, "onsen", route.routeLength(), route.width);
    const rider = newTraversal();
    for (let lap = 1; lap <= 3; lap++) {
      for (let d = 0; d < route.routeLength(); d += 0.5) {
        chooseSurface(rider, plan, d, 0, false, true);
        if (rider.launch) expect(rider.motion.prop).toBe(0);
        moveOnSurface(rider, plan, 1 / 60, route.elevation(d / route.routeLength()), 30, 0, 0, false);
      }
      expect(rider.rings).toBe(2);
      expect(rider.motion.wing).toBe(0);
      expect([rider.dips, rider.exits, rider.flights, rider.clean, rider.landings]).toEqual(
        Array(5).fill(lap),
      );
    }
  });
});
