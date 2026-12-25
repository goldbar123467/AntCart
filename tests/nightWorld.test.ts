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
        createElement: () => ({
          getContext: () => ({
            fillText: vi.fn(),
            fillRect: vi.fn(),
            clearRect: vi.fn(),
            beginPath: vi.fn(),
            arc: vi.fn(),
            fill: vi.fn(),
          }),
        }),
      });
      vi.resetModules();
      const { buildExpress } = await import("../src/render/alleyExpress");
      const {
        trackId,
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
      const batch = new Batch();
      const add = vi.fn();
      buildExpress(batch, { halo: new T.Texture(), add } as unknown as Signs);
      expect(add).toHaveBeenCalled();
      const g = batch.finish();
      const triangles = g.index!.count / 3;
      expect(triangles).toBeGreaterThan(0);
      expect(triangles).toBeLessThan(15000);
      const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }));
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
