import * as T from "three";
import { it, expect, vi } from "vitest";

vi.mock("../src/render/makiSunrise", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/render/makiSunrise")>()),
  sunrise: () => {},
}));

it("keeps the moving freight and shrimp wash clear of both Maki routes", async () => {
  vi.stubEnv("ANTCARTS_TRACK", "maki");
  try {
    const { makiMarket } = await import("../src/render/makiMarket");
    const { curve, routeLength, shortcutPoint, laneHeight, width } = await import("../src/render/course");
    const scene = new T.Scene(),
      tick = makiMarket(scene);
    const camera = new T.OrthographicCamera(-600, 600, 600, -600, 0.1, 950);
    camera.position.set(0, 500, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const args = [{ shadowMap: { enabled: true } }, scene, camera] as unknown as Parameters<
      typeof scene.onBeforeRender
    >;
    const m = new T.Matrix4(),
      v = new T.Vector3();
    // 1 m samples on the main deck and the raised Wasabi Cut. Nearby samples
    // share a grid cell to avoid checking each triangle against the whole circuit.
    const grid = new Map<number, { p: T.Vector3; half: number; dist: number; slope: number }[]>();
    const key = (p: T.Vector3) => Math.floor(p.x / 8) + 1000 * Math.floor(p.z / 8);
    const add = (p: T.Vector3, half: number, dist: number, slope: number) => {
      const data = { p, half, dist, slope };
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) {
          const id = key(p) + 1000 * i + j;
          if (!grid.has(id)) grid.set(id, []);
          grid.get(id)!.push(data);
        }
    };
    for (let d = 0; d < routeLength(); d++) {
      const t = d / routeLength();
      add(
        curve.getPointAt(t).setY(laneHeight(t)),
        width / 2,
        d,
        Math.abs(laneHeight(t, width / 2) - laneHeight(t)),
      );
    }
    for (let j = 0; j <= 130; j++) add(shortcutPoint(j / 130), 5, j - 200, 1);
    const bad = new Map<string, number>();
    const poses = new Set<number>();
    let upper = Infinity,
      lower = Infinity,
      n = 0;
    function inspect(g: T.BufferGeometry, frame: T.Matrix4, name: string) {
      const a = g.getAttribute("position");
      for (let k = 0; k < a.count; k++) {
        v.fromBufferAttribute(a, k).applyMatrix4(frame);
        let ds = Infinity,
          crest = 0,
          trough = 0,
          meter = 0;
        for (const line of grid.get(key(v)) ?? []) {
          const d = (line.p.x - v.x) ** 2 + (line.p.z - v.z) ** 2;
          if (d <= ds && d < (line.half + 1) ** 2) {
            ds = d;
            crest = line.p.y + line.slope;
            trough = line.p.y - line.slope;
            meter = line.dist;
          }
        }
        if (!Number.isFinite(ds)) continue;
        n++;
        if (v.y >= crest) upper = Math.min(upper, v.y - crest);
        else lower = Math.min(lower, trough - v.y);
        if (v.y < crest + 9 && v.y > trough - 2 && !bad.has(name)) {
          console.log(name, { meter, crest, trough }, v);
          bad.set(name, meter);
        }
      }
    }
    for (let i = 0; i < 24; i++) {
      tick(0.29);
      scene.updateMatrixWorld();
      scene.onBeforeRender(...args);
      scene.traverseVisible((o) => {
        if (o instanceof T.InstancedMesh) {
          if (i > 0 && o.instanceMatrix.version === 1) return;
          for (let j = 0; j < o.count; j++) {
            o.getMatrixAt(j, m);
            if (o.name === "Prawn Express" && j === 0) poses.add(m.elements[14]);
            inspect(o.geometry, m.premultiply(o.matrixWorld), o.name);
          }
        } else if (o instanceof T.Mesh && !i) inspect(o.geometry, o.matrixWorld, o.name);
      });
    }
    console.log({ n, upper, lower, frames: poses.size });
    expect(poses.size).toBe(24);
    expect(bad).toEqual(new Map());
    expect(upper).toBeGreaterThan(9);
    expect(lower).toBeGreaterThan(2);
  } finally {
    vi.unstubAllEnvs();
  }
}, 15000);
