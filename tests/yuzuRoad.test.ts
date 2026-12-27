import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { chooseSurface, moveOnSurface, newTraversal, readSurfaces } from "../src/game/simulation/surfaces";

const base = "public/assets/maps/yuzu";
const map = JSON.parse(readFileSync(base + ".json", "utf8"));
const triggers = JSON.parse(readFileSync(base + "/track_data.json", "utf8"));
let route: typeof import("../src/render/course");
let deck: typeof import("../src/game/simulation/deck");

beforeAll(async () => {
  vi.resetModules();
  vi.stubEnv("ANTCARTS_TRACK", "yuzu");
  route = await import("../src/render/course");
  deck = await import("../src/game/simulation/deck");
});
afterAll(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Yuzu Breakwater", () => {
  it("keeps the closing seam, road banks, cargo rows and checkpoints aligned", () => {
    const { curve, routeLength, width, divisions, bank, centerline, itemRows, padLanes } = route;
    expect(route.trackId).toBe("yuzu");
    expect(map.length).toBeCloseTo(routeLength(), 5);
    expect(width).toBe(26);
    expect(curve.getTangentAt(0).angleTo(curve.getTangentAt(1))).toBeLessThan(0.002);
    expect(map.main).toHaveLength(divisions);
    expect(map.checkpoints).toHaveLength(12);
    expect(map.pads).toHaveLength(padLanes.length);
    expect(map.ITEM_ROW).toHaveLength(6);
    itemRows.forEach((t, i) => {
      expect(triggers.ITEM_ROW[i].pickups).toHaveLength(7);
      expect(map.ITEM_ROW[i].t).toBeCloseTo(t, 5);
      expect(triggers.ITEM_ROW[i].pickups[3].y).toBeCloseTo(route.elevation(t), 5);
    });
    let maxError = 0;
    centerline().forEach((point, i) => {
      const { x, y, z, bank: angle } = map.main[i];
      maxError = Math.max(
        maxError,
        point.distanceTo(new Vector3(x, y, z)),
        Math.abs(bank(i / divisions) - angle),
      );
    });
    expect(maxError).toBeLessThan(0.000002);
  });

  it("knows which way the road bends, for charging a drift", () => {
    const { curve, routeLength } = route;
    const lap = routeLength();
    // Heading grows to the left, as the steering does.
    const heading = (d: number) => {
      const t = curve.getTangentAt((((d / lap) % 1) + 1) % 1);
      return Math.atan2(-t.x, -t.z);
    };
    const turn = (d: number) => {
      const by = heading(d + 6) - heading(d - 6);
      return Math.atan2(Math.sin(by), Math.cos(by)) / 12;
    };
    let corners = 0,
      straights = 0;
    for (let d = 0; d < lap; d += 4) {
      const near = Array.from({ length: 14 }, (_, i) => turn(d - 15 + i * 3));
      if (Math.abs(turn(d)) > 1 / 80) {
        corners++;
        expect(deck.bendAt(d, Math.sign(turn(d)), 25)).toBeGreaterThan(0.95);
      }
      if (near.every((k) => Math.abs(k) < 1 / 200)) {
        straights++;
        expect(deck.bendAt(d, 1, 25)).toBeLessThan(0.05);
        expect(deck.bendAt(d, -1, 25)).toBeLessThan(0.05);
      }
    }
    expect(corners).toBeGreaterThan(20);
    expect(straights).toBeGreaterThan(5);
    expect(deck.bendAt(0, 1, 25, true)).toBe(1);
  });

  it("decodes collision strips with continuous drivable main, bridge and upper routes", async () => {
    const binary = readFileSync(base + ".glb");
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const { scene, parser } = await loader.parseAsync(Uint8Array.from(binary).buffer, "");
    expect(parser.json.extensionsRequired).toContain("EXT_meshopt_compression");
    scene.updateMatrixWorld(true);
    for (const channel of ["Collision", "Rind", "Pith", "Juice", "Tank", "Service", "Launch", "Upper"]) {
      expect(scene.getObjectByName(channel)?.userData.channel).toBe(channel);
    }
    const { divisions, curve, routeLength, laneHeight, shortcutPoint, upperOffset } = route;
    const collider = scene.getObjectByName("Collision") as Mesh;
    const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    function gap(p: Vector3) {
      down.ray.origin.set(p.x, 35, p.z);
      return Math.min(...down.intersectObject(collider, false).map((hit) => Math.abs(hit.point.y - p.y)));
    }
    let maxGap = 0;
    for (let i = 0; i < divisions; i++) {
      const t = (i + 0.5) / divisions;
      const d = t * routeLength();
      const n = curve.getTangentAt(t);
      const lane = i % 3 === 0 ? 0 : i % 3 === 1 ? -8 : 8;
      const at = (l: number) =>
        curve
          .getPointAt(t)
          .addScaledVector(new Vector3(-n.z, 0, n.x), l)
          .setY(laneHeight(t, l));
      if (d > route.flight.start && d < route.flight.end) {
        expect(gap(at(0))).toBe(Infinity);
        continue;
      }
      maxGap = Math.max(maxGap, gap(at(lane)));
      if (d > route.flight.end && d < route.highLanding.end) {
        const p = at(route.highLanding.lane);
        p.y += upperOffset(d);
        maxGap = Math.max(maxGap, gap(p));
      }
    }
    for (let i = 0; i < 96; i++) maxGap = Math.max(maxGap, gap(shortcutPoint((i + 0.5) / 96)));
    // Meshopt meter-space quantization and piecewise linear collision
    // interpolation through banked bends stay within a tire's sidewall.
    expect(maxGap).toBeLessThan(0.1);
  });

  it("enters and leaves the raised left cut on level pavement with forward progress", () => {
    const { cutIn, cutOut, shortcutPoint, cutLength, curve, bank, routeLength } = route;
    const length = routeLength();
    expect((cutOut - cutIn) * length - cutLength).toBeGreaterThan(30);
    expect(route.highLanding.end).toBeLessThan(cutIn * length);
    expect(cutOut * length).toBeLessThan(route.water.start);
    for (const [u, t] of [
      [0, cutIn],
      [1, cutOut],
    ]) {
      const dir = curve.getTangentAt(t);
      const mouth = curve
        .getPointAt(t)
        .addScaledVector(new Vector3(-dir.z, 0, dir.x), -7.6)
        .setY(route.elevation(t));
      expect(mouth.distanceTo(shortcutPoint(u))).toBeLessThan(0.001);
      expect(bank(t)).toBe(0);
    }
    let prior = cutIn * length;
    for (let i = 1; i <= 96; i++) {
      const pos = deck.locate(shortcutPoint(i / 96), prior, true);
      expect(pos.progress * length).toBeGreaterThan(prior);
      prior = pos.progress * length;
    }
    expect(prior).toBeCloseTo(cutOut * length, 3);
  });

  it("flies through both citrus wheels and releases the propeller on every lap", () => {
    const plan = readSurfaces(triggers, "yuzu", route.routeLength(), route.width);
    const kart = newTraversal();
    for (let lap = 1; lap <= 3; lap++) {
      for (let d = 0; d < route.routeLength(); d += 0.5) {
        chooseSurface(kart, plan, d, 0, false, true);
        moveOnSurface(kart, plan, 1 / 60, route.elevation(d / route.routeLength()), 30, 0, 0, false);
      }
      expect(kart.rings).toBe(2);
      expect([kart.flights, kart.clean, kart.landings, kart.dips, kart.exits]).toEqual(Array(5).fill(lap));
      expect(kart.motion.prop).toBe(0);
    }
  });
});
