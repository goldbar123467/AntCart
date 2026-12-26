import * as T from "three";
import { expect, it, vi } from "vitest";
import type { Signs } from "../src/render/alleySigns";

it("keeps the outer Metro bank and inside landing clear of the stationmaster and gears", async () => {
  vi.stubEnv("ANTCARTS_TRACK", "metro");
  try {
    const { clockworkStation } = await import("../src/render/metroClock");
    const { curve, laneHeight, width, trackId } = await import("../src/render/course");
    expect(trackId).toBe("metro");
    const scene = new T.Scene();
    const tick = clockworkStation(scene, { add() {} } as unknown as Signs);
    const camera = new T.PerspectiveCamera(115, 1, 0.1, 650);
    camera.position.set(-200, 200, 100);
    camera.lookAt(-200, 0, 100);
    camera.updateMatrixWorld();
    scene.traverse((part) => {
      if (part instanceof T.Mesh) part.material.side = T.DoubleSide;
    });
    const args = [{ shadowMap: { enabled: false } }, scene, camera] as unknown as Parameters<
      typeof scene.onBeforeRender
    >;
    const probe = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 1, 0), 0, 6.7);
    // These rays caught the low brace at the merge and the far gear over the
    // landing. Take the full banked surface into account on the right edge.
    for (const seconds of [0, 1.2]) {
      tick(seconds, seconds);
      scene.updateMatrixWorld(true);
      scene.onBeforeRender(...args);
      const gears = scene.getObjectByName("Brass escapement") as T.InstancedMesh;
      expect(gears.count).toBeGreaterThan(0);
      for (const [sample, side] of [
        [679, 1],
        [680, 1],
        [919, -1],
        [924, -1],
        [927, -1],
      ]) {
        const t = sample / 1024;
        const p = curve.getPointAt(t),
          f = curve.getTangentAt(t);
        for (const offset of [0, 1.6, 3.2]) {
          const x = side * (width / 2 - 1.08 - offset);
          probe.ray.origin.set(p.x - f.z * x, laneHeight(t, x) + 0.38, p.z + f.x * x);
          const hits = probe.intersectObjects(scene.children).map((hit) => hit.object.name);
          expect(hits, `Sample ${sample}, lane ${x} m`).toEqual([]);
        }
      }
    }
  } finally {
    vi.unstubAllEnvs();
  }
});
