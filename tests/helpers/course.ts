import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type Group, Mesh, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { gridLane, startOffset } from "../../src/game/simulation/grandPrix";
import { edgeOf, mouthOf } from "../../src/game/simulation/junction";
import { chooseSurface, moveOnSurface, newTraversal, readSurfaces } from "../../src/game/simulation/surfaces";

type Route = typeof import("../../src/render/course");
type Deck = typeof import("../../src/game/simulation/deck");
export interface Course {
  route: Route;
  deck: Deck;
  length: number;
  /** World position over a lane of the main road. */
  at(d: number, lane?: number): Vector3;
  road: Group;
}

/** The rules every circuit has to keep, whatever its story. `extra` adds the
 * checks that belong to one circuit alone. */
export function checkCourse(id: string, extra?: (course: () => Course) => void) {
  const base = "public/assets/maps/" + id;
  const map = JSON.parse(readFileSync(base + ".json", "utf8"));
  const triggers = JSON.parse(readFileSync(base + "/track_data.json", "utf8"));
  let c: Course;
  beforeAll(async () => {
    vi.resetModules();
    vi.stubEnv("ANTCARTS_TRACK", id);
    const route = await import("../../src/render/course");
    const deck = await import("../../src/game/simulation/deck");
    const length = route.routeLength();
    const { scene } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(readFileSync(base + ".glb")).buffer, "");
    scene.updateMatrixWorld(true);
    c = {
      route,
      deck,
      length,
      road: scene,
      at(d, lane = 0) {
        const t = (((d / length) % 1) + 1) % 1,
          n = route.curve.getTangentAt(t);
        return route.curve
          .getPointAt(t)
          .addScaledVector(new Vector3(-n.z, 0, n.x), lane)
          .setY(route.laneHeight(t, lane));
      },
    };
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  describe(map.name, () => {
    it("exports the same road the game drives on", () => {
      const { route, length } = c;
      expect(route.trackId).toBe(id);
      expect(map.length).toBeCloseTo(length, 4);
      expect(map.main).toHaveLength(route.divisions);
      expect(map.checkpoints).toHaveLength(12);
      expect(map.pads).toHaveLength(route.pads.length);
      expect(map.ITEM_ROW).toHaveLength(route.itemRows.length);
      let off = 0;
      route.centerline().forEach((p, i) => {
        const q = map.main[i],
          t = i / route.divisions;
        off = Math.max(off, p.distanceTo(new Vector3(q.x, q.y, q.z)), Math.abs(route.bank(t) - q.bank));
        off = Math.max(off, Math.abs(route.edges(t).left - q.l), Math.abs(route.verge(t).right - q.vr));
      });
      expect(off).toBeLessThan(0.00001);
    });

    it("closes the lap smoothly and lines the grid up on level road", () => {
      const { route, length } = c;
      expect(route.curve.getTangentAt(0).angleTo(route.curve.getTangentAt(1))).toBeLessThan(0.02);
      for (let i = 0; i < 7; i++) {
        const { left, right } = route.edges(1 + startOffset(i) / length);
        expect(gridLane(i)).toBeGreaterThan(1.6 - left);
        expect(gridLane(i)).toBeLessThan(right - 1.6);
      }
      for (let d = -20; d < 30; d += 5) expect(Math.abs(c.at(d).y - c.at(0).y)).toBeLessThan(0.7);
    });

    it("never folds the inside of a corner and always moves a kart forward", () => {
      const { route, deck, length } = c;
      const state = deck.projection();
      let forward = Infinity,
        sideways = 0;
      for (const side of [-1, 0, 1]) {
        let previous = 0;
        for (let d = 1; d < length - 1; d += 1) {
          const { min, max } = deck.roadLimits(d, 0);
          const lane = side < 0 ? min : side ? max : 0;
          const s = deck.locate(c.at(d, lane), previous, false, state);
          forward = Math.min(forward, s.progress * length - previous);
          sideways = Math.max(sideways, Math.abs(s.lateral - lane));
          previous = s.progress * length;
        }
      }
      expect(forward).toBeGreaterThan(0.3);
      expect(sideways).toBeLessThan(0.3);
      for (let i = 0; i < route.divisions; i++) {
        const t = i / route.divisions,
          k = route.curvature(t);
        const e = route.edges(t),
          v = route.verge(t);
        const inside = k > 0 ? e.left + v.left : e.right + v.right;
        expect(1 / Math.max(Math.abs(k), 1e-6)).toBeGreaterThan(inside + 1);
      }
    });

    it("asks for real driving: tight corners, changes of width and choices", () => {
      const { route, length } = c;
      let tightest = Infinity,
        narrow = Infinity,
        wide = 0;
      for (let i = 0; i < route.divisions; i++) {
        const t = i / route.divisions,
          { left, right } = route.edges(t);
        tightest = Math.min(tightest, 1 / Math.max(1e-6, Math.abs(route.curvature(t))));
        narrow = Math.min(narrow, left + right);
        wide = Math.max(wide, left + right);
      }
      expect(tightest).toBeLessThan(24);
      expect(wide - narrow).toBeGreaterThan(6);
      expect(route.forks.length + route.verges.length + route.islands.length).toBeGreaterThanOrEqual(4);
      expect(route.forks.length).toBeGreaterThanOrEqual(2);
      // Something has to change while the story unfolds.
      expect([...route.forks, ...route.verges, ...route.islands, ...route.cones].some((x) => x.laps)).toBe(true);
      expect(length).toBeGreaterThan(1050);
      // Three laps have to fit into the longest race the game allows.
      expect(length).toBeLessThan(2050);
    });

    it("keeps every branch flush at both mouths, open and moving forward", () => {
      const { route, deck, length } = c;
      let end = 0;
      for (const [i, f] of route.forks.entries()) {
        const split = deck.splits[i],
          mouth = mouthOf(split),
          deckEdge = edgeOf(split);
        const start = f.cutIn * length;
        expect(start).toBeGreaterThan(end);
        end = f.cutOut * length;
        for (const [a, b] of [
          [route.flight.ramp - 5, route.highLanding.end],
          [route.water.start - 5, route.water.end + 5],
        ])
          expect(end < a || start > b).toBe(true);
        for (const [u, d] of [
          [0, start],
          [1, end],
        ]) {
          expect(f.point(u).distanceTo(c.at(d, mouth))).toBeLessThan(0.2);
          const e = route.edges(d / length);
          // A lane of a wide road needs all of its deck there. An alley only has
          // to start where a kart can be.
          expect(f.side < 0 ? e.left : e.right).toBeGreaterThan(Math.abs(mouth) + (split.run ? 1.5 : deckEdge + 0.9));
        }
        let previous = start;
        for (let k = 1; k <= 96; k++) {
          for (const lane of [-deckEdge, deckEdge]) {
            const pose = deck.servicePose(start + ((end - start) * k) / 96, lane, {
              position: new Vector3(),
              heading: 0,
              pitch: 0,
            });
            if (k > 2 && k < 94)
              expect(Math.abs(deck.locate(pose.position, previous, true).lateral - lane)).toBeLessThan(0.4);
          }
          const s = deck.locate(f.point(k / 96), previous, true);
          expect(s.progress * length).toBeGreaterThan(previous);
          previous = s.progress * length;
        }
        const enter = (lane: number, lap: number) => {
          const d = start + 0.3;
          return deck.chooseDeck(start - 0.3, deck.locate(c.at(d, lane), start, false), false, false, lap);
        };
        for (const lap of [0, 1, 2]) {
          const open = !f.laps || f.laps.includes(lap + 1);
          if (split.run) {
            // Nobody is taken into an alley. Whoever steers through its opening
            // is let in, and stands before a wall on the laps it is shut.
            expect(enter(mouth, lap)).toBe(false);
            const p = f.point((split.run + 9) / f.length);
            expect(!!deck.throughMouth(p, start + split.run + 6, p.y, false, lap)).toBe(open);
          } else {
            expect(enter(mouth, lap)).toBe(open);
            expect(enter(0, lap)).toBe(false);
            expect(enter(-mouth, lap)).toBe(false);
          }
        }
        expect(deck.splits[i].length).toBeGreaterThan(25);
      }
    });

    it("leaves room beside every median and puts nothing inside one", () => {
      const { route, deck, length } = c;
      for (const o of route.islands) {
        for (let d = o.start; d <= o.end; d += 2) {
          const { min, max } = deck.pavedLimits(d);
          const half = route.islandHalf(o, d);
          // A cart in a street leaves 3.2 m from wall to cart, enough for one.
          const { left, right } = route.edges(d / length);
          const room = left + right < 14 ? 1.7 : 3;
          expect(o.lane - half - min).toBeGreaterThan(room);
          expect(max - (o.lane + half)).toBeGreaterThan(room);
        }
        const inside = (d: number, lane: number) =>
          d > o.start - 3 && d < o.end + 3 && Math.abs(lane - o.lane) < o.half + 1.2;
        for (const p of [...route.pads, ...route.cones]) expect(inside(p.distance, p.lane)).toBe(false);
        for (const t of route.itemRows) for (const lane of route.itemLanes(t)) expect(inside(t * length, lane)).toBe(false);
      }
      for (const p of [...route.pads, ...route.cones]) {
        const { min, max } = deck.pavedLimits(p.distance);
        expect(p.lane).toBeGreaterThan(min - 0.5);
        expect(p.lane).toBeLessThan(max + 0.5);
      }
      for (const d of [...route.pads, ...route.cones].map((p) => p.distance).concat(route.itemRows.map((t) => t * length)))
        expect(d > route.flight.start && d < route.flight.end).toBe(false);
    });

    it("has a collision surface under every deck and none in the glide", () => {
      const { route, deck, length } = c;
      const collision = c.road.getObjectByName("Collision") as Mesh;
      expect(collision).toBeDefined();
      const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 9);
      const gap = (p: Vector3) => {
        down.ray.origin.set(p.x, p.y + 4, p.z);
        return Math.min(...down.intersectObject(collision, false).map((hit) => Math.abs(hit.point.y - p.y)));
      };
      let worst = 0;
      for (let i = 0; i < route.divisions; i++) {
        const d = ((i + 0.5) * length) / route.divisions;
        if (d > route.flight.start && d < route.flight.end) {
          if (i % 6 === 0) expect(gap(c.at(d))).toBe(Infinity);
          continue;
        }
        if (route.gaps.some((g) => d > g.start - 1 && d < g.end + 1)) continue;
        const { min, max } = deck.roadLimits(d, 0);
        const lane = [min + 0.4, 0, max - 0.4][i % 3];
        worst = Math.max(worst, gap(c.at(d, lane)));
        if (route.highLanding.raised && d > route.flight.end && d < route.highLanding.end) {
          const p = c.at(d, route.highLanding.lane);
          p.y += route.upperOffset(d);
          worst = Math.max(worst, gap(p));
        }
      }
      for (const f of route.forks)
        for (let i = 0; i < 96; i++) {
          const u = (i + 0.5) / 96;
          if (!f.gap || u < f.gap.start - 0.02 || u > f.gap.end + 0.02) worst = Math.max(worst, gap(f.point(u)));
        }
      expect(worst).toBeLessThan(0.3);
    });

    it("flies the glide and swims the water once a lap for three laps", () => {
      const { route, length } = c;
      const plan = readSurfaces(triggers, id, length, route.width);
      const kart = newTraversal();
      for (let lap = 1; lap <= 3; lap++) {
        for (let d = 0; d < length; d += 0.5) {
          chooseSurface(kart, plan, d, 0, false, true);
          moveOnSurface(kart, plan, 1 / 60, route.elevation(d / length), 30, 0, 0, false);
        }
        expect([kart.flights, kart.dips, kart.exits]).toEqual([lap, lap, lap]);
      }
    });

    it("tells its story on every lap, in lines short enough to read", () => {
      const { story } = c.route;
      for (const lap of [1, 2, 3]) expect(story.filter((b) => b.lap === lap).length).toBeGreaterThanOrEqual(2);
      for (const b of story) {
        expect(b.say.length).toBeLessThanOrEqual(46);
        expect(b.at).toBeLessThan(c.length);
      }
    });
    extra?.(() => c);
  });
}
