import * as T from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Batch } from "../src/render/alleyGeometry";
import type { Signs } from "../src/render/alleySigns";

describe("Express lane and water gate scenery", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  for (const track of ["tokyo", "roof", "metro"]) {
    it(`keeps ${track} geometry clear of the kart and chase camera`, async () => {
      vi.stubEnv("ANTCARTS_TRACK", track);
      vi.stubGlobal("document", {
        fonts: { load: vi.fn() },
        createElement: () => ({
          getContext: () => ({
            fillText: vi.fn(),
            fillRect: vi.fn(),
            clearRect: vi.fn(),
            beginPath: vi.fn(),
            arc: vi.fn(),
            fill: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            drawImage: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            stroke: vi.fn(),
          }),
        }),
      });
      vi.resetModules();
      const { branchCues, paintBranch } = await import("../src/render/alleyApproach");
      const { chooseDeck, projection } = await import("../src/game/simulation/deck");
      const { buildExpress } = await import("../src/render/alleyExpress");
      const {
        trackId,
        cutIn,
        routeLength,
        laneHeight,
        curve,
        water,
        width,
        shortcutPoint,
        flight,
        upperOffset,
        highLanding,
      } = await import("../src/render/course");
      expect(trackId).toBe(track);
      const { split, center, threshold, start, board } = branchCues;
      expect(split).toBeCloseTo(cutIn * routeLength());
      expect(start).toBeLessThan(board);
      expect(board).toBeLessThan(split - 40);
      const location = projection();
      location.progress = cutIn;
      for (const lane of [center, threshold - 0.02, threshold, threshold + 0.02, 0]) {
        location.lateral = lane;
        expect(chooseDeck(split - 0.5, location, false)).toBe(lane < threshold);
      }
      const entry = curve.getPointAt(cutIn),
        mouth = shortcutPoint(0);
      expect(Math.hypot(entry.x - mouth.x, entry.z - mouth.z)).toBeCloseTo(-center, 3);

      const batch = new Batch();
      const add = vi.fn();
      buildExpress(batch, { halo: new T.Texture(), add } as unknown as Signs);
      expect(add).toHaveBeenCalled();
      const g = batch.finish();
      const triangles = g.index!.count / 3;
      expect(triangles).toBeGreaterThan(0);
      expect(triangles).toBeLessThan(15000);
      // These offline tests fire thousands of rays. Give each contiguous set
      // of neighbouring scenery its own broad phase instead of testing every
      // triangle of the district against every sample.
      const mesh = new T.Group();
      const material = new T.MeshBasicMaterial({ side: T.DoubleSide });
      const point = new T.Vector3();
      for (let start = 0; start < g.index!.count; start += 600) {
        const end = Math.min(start + 600, g.index!.count);
        const box = new T.Box3();
        const submesh = new T.BufferGeometry();
        submesh.setAttribute("position", g.attributes.position);
        submesh.setIndex(g.index);
        submesh.setDrawRange(start, end - start);
        for (let i = start; i < end; i++)
          box.expandByPoint(point.fromBufferAttribute(g.attributes.position, g.index!.getX(i)));
        submesh.boundingBox = box;
        submesh.boundingSphere = box.getBoundingSphere(new T.Sphere());
        mesh.add(new T.Mesh(submesh, material));
      }
      const up = new T.Vector3(0, 1, 0);
      const ray = new T.Raycaster(undefined, up, 0, 3.6);
      function check(p: T.Vector3, f: T.Vector3, x: number, y: number) {
        ray.ray.origin.set(p.x - f.z * x, y + 0.38, p.z + f.x * x);
        const hit = ray.intersectObject(mesh)[0];
        if (hit) throw Error(`Scenery over lane at ${hit.point.toArray()}`);
      }
      for (let i = 0; i <= 100; i++) {
        const u = i / 100;
        const p = shortcutPoint(u);
        const f = shortcutPoint(u + 0.001)
          .sub(shortcutPoint(u - 0.001))
          .setY(0)
          .normalize();
        for (const x of [-3.09, 0, 3.09]) check(p, f, x, p.y);
      }

      // Scan the baked header at the fork. The old level panel crossed a
      // 23° bank and left less than one metre at the outside of Roof.
      const { installRoad } = await import("../src/render/underpass");
      const scene = new T.Scene();
      await installRoad(scene, new T.Group());
      const header = scene.getObjectByName("Track signs")!;
      expect(header).toBeDefined();
      const at = cutIn - 0.019,
        tangent = curve.getTangentAt(at),
        base = curve.getPointAt(at);
      const approach = new T.Raycaster(undefined, tangent, 0, 2);
      for (let i = -12; i <= 12; i++) {
        const lane = ((width * 0.5 - 1.08) * i) / 12;
        const y = laneHeight(at, lane);
        approach.ray.origin.set(
          base.x - tangent.z * lane - tangent.x,
          y,
          base.z + tangent.x * lane - tangent.z,
        );
        let lowerEdge = Infinity;
        for (let h = 0.25; h <= 14; h += 0.25) {
          approach.ray.origin.y = y + h;
          if (approach.intersectObject(header).length) {
            lowerEdge = h;
            break;
          }
        }
        expect(lowerEdge).toBeGreaterThanOrEqual(5.5);
        expect(lowerEdge).toBeLessThan(14);
      }

      const branch = new Batch();
      paintBranch(branch, { add } as unknown as Signs, new T.Texture());
      const marker = new T.Mesh(branch.finish(), material);
      // The overhanging side panel clears the raised edge of any curve.
      // Exclude the road paint itself from the ray by lifting its origin.
      const headroom = new T.Raycaster(undefined, up, 0, 5.1);
      for (let d = board - 2; d <= board + 2; d += 0.1) {
        const t = d / routeLength(),
          p = curve.getPointAt(t),
          f = curve.getTangentAt(t);
        for (let lane = -width / 2 + 1; lane <= -4; lane += 0.25) {
          headroom.ray.origin.set(p.x - f.z * lane, laneHeight(t, lane) + 0.38, p.z + f.x * lane);
          if (headroom.intersectObject(marker).length) throw Error(`Branch marker over lane ${lane} at ${d}`);
        }
      }
      for (const origin of [flight.end, water.start]) {
        for (let d = origin - 10; d <= origin + 8; d += 0.5) {
          const t = d / routeLength();
          const p = curve.getPointAt(t),
            f = curve.getTangentAt(t);
          for (let i = -8; i <= 8; i++) {
            const x = (i * (width / 2 - 1.08)) / 8;
            const y = laneHeight(t, x);
            check(p, f, x, y);
            if (origin === flight.end && Math.abs(x - highLanding.lane) < highLanding.halfWidth)
              check(p, f, x, y + upperOffset(d));
          }
        }
      }
    });
  }
});
