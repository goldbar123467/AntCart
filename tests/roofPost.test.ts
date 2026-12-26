import * as T from "three";
import { expect, it, vi } from "vitest";

it("keeps the entire rain post and animated sorting rigs clear of the roof raceway", async () => {
  vi.stubEnv("ANTCARTS_TRACK", "roof");
  try {
    const { roofPost } = await import("../src/render/roofPost");
    const { curve, laneHeight, shortcutPoint, width, water, routeLength } = await import(
      "../src/render/course"
    );
    expect(width).toBe(26);
    const scene = new T.Scene(),
      tick = roofPost(scene);
    const middle = curve.getPointAt((water.start + 75) / routeLength());
    const camera = new T.OrthographicCamera(-225, 225, 225, -225, 0.1, 500);
    camera.position.copy(middle).setY(180);
    camera.lookAt(middle);
    camera.updateMatrixWorld();
    const args = [{ shadowMap: { enabled: true } }, scene, camera] as unknown as Parameters<
      typeof scene.onBeforeRender
    >;
    const m = new T.Matrix4(),
      v = new T.Vector3();
    // Keep nearby points in a uniform grid. The cut also gets the full road width.
    const lanes = new Map<number, T.Vector3[]>();
    const key = (p: T.Vector3) => Math.floor(p.x / 6) + 1000 * Math.floor(p.z / 6);
    const add = (p: T.Vector3) => {
      for (let k = -4; k <= 4; k++)
        for (let j = -4; j <= 4; j++) {
          const id = key(p) + k * 1000 + j;
          if (!lanes.has(id)) lanes.set(id, []);
          lanes.get(id)!.push(p);
        }
    };
    for (let i = 0; i < 2048; i++) {
      const t = i / 2048;
      add(curve.getPointAt(t).setY(Math.max(laneHeight(t, -width / 2), laneHeight(t, width / 2))));
    }
    for (let i = 0; i <= 256; i++) add(shortcutPoint(i / 256));
    let side = Infinity,
      overhead = Infinity;
    function inspect(g: T.BufferGeometry, frame: T.Matrix4) {
      const a = g.getAttribute("position");
      for (let k = 0; k < a.count; k++) {
        v.fromBufferAttribute(a, k).applyMatrix4(frame);
        let d = Infinity,
          deck = 0;
        for (const p of lanes.get(key(v)) ?? []) {
          const ds = (v.x - p.x) ** 2 + (v.z - p.z) ** 2;
          if (ds < d) {
            d = ds;
            deck = p.y;
          }
        }
        if (!Number.isFinite(d)) continue;
        if (v.y > 15) overhead = Math.min(overhead, v.y - deck);
        else side = Math.min(side, Math.sqrt(d) - width * 0.5);
      }
    }
    const poses = new Set<number>();
    for (let i = 0; i < 30; i++) {
      tick(0.19);
      scene.updateMatrixWorld();
      scene.onBeforeRender(...args);
      let roots = 0,
        instances = 0;
      scene.traverseVisible((obj) => {
        if (obj instanceof T.InstancedMesh) {
          roots++;
          for (let j = 0; j < obj.count; j++) {
            instances++;
            obj.getMatrixAt(j, m);
            if (j === 0 && obj.name === "Rain post • tug") poses.add(m.elements[13]);
            inspect(obj.geometry, m.premultiply(obj.matrixWorld));
          }
        } else if (obj instanceof T.Mesh) {
          roots++;
          if (!i) inspect(obj.geometry, obj.matrixWorld);
        }
      });
      expect(roots).toBe(5);
      expect(instances).toBe(15);
    }
    console.log({ side, overhead, poses: poses.size });
    expect(poses.size).toBe(30);
    expect(Number.isFinite(side + overhead)).toBe(true);
    expect(side).toBeGreaterThan(1);
    expect(overhead).toBeGreaterThan(8);
  } finally {
    vi.unstubAllEnvs();
  }
});
