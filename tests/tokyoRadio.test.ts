import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { Batch, ink } from "../src/render/alleyGeometry";
import type { Signs } from "../src/render/alleySigns";
import { pirateRadio } from "../src/render/tokyoRadio";

describe("Tokyo radio frontage", () => {
  it("keeps the launch and cassette approaches clear as the balconies and DJ move", () => {
    const scene = new T.Scene(),
      ground = new Batch(),
      signs = { add: vi.fn() } as unknown as Signs;
    const ctx = { fillRect() {}, beginPath() {}, arc() {}, fill() {}, fillText() {} };
    vi.stubGlobal("document", { createElement: () => ({ getContext: () => ctx }) });
    let tick: ReturnType<typeof pirateRadio>;
    try {
      tick = pirateRadio(scene, ground, signs, ink());
    } finally {
      vi.unstubAllGlobals();
    }
    const camera = new T.PerspectiveCamera(146, 1.6, 0.05, 540);
    camera.position.set(0, 120, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const args = [{ shadowMap: { enabled: true } }, scene, camera] as unknown as Parameters<
      typeof scene.onBeforeRender
    >;
    const m = new T.Matrix4(),
      v = new T.Vector3();
    let nearest = Infinity,
      highest = -Infinity;
    function check(g: T.BufferGeometry, frame: T.Matrix4) {
      const a = g.getAttribute("position");
      for (let j = 0; j < a.count; j++) {
        v.fromBufferAttribute(a, j).applyMatrix4(frame);
        nearest = Math.min(nearest, Math.abs(v.z));
        highest = Math.max(highest, v.y);
      }
    }
    check(ground.finish(), m);
    const samples = new Set<number>();
    for (let i = 0; i < 60; i++) {
      tick(i / 30);
      scene.updateMatrixWorld();
      scene.onBeforeRender(...args);
      scene.traverseVisible((obj) => {
        if (obj instanceof T.InstancedMesh) {
          for (let j = 0; j < obj.count; j++) {
            obj.getMatrixAt(j, m);
            check(obj.geometry, m.premultiply(obj.matrixWorld));
          }
        } else if (obj instanceof T.Mesh) {
          check(obj.geometry, obj.matrixWorld);
          samples.add(obj.position.y);
        }
      });
    }
    expect(samples.size).toBeGreaterThan(30);
    // Both sections are straight, 24 m wide and centered at world Z = 0.
    expect(nearest - 12).toBeGreaterThan(2);
    expect(highest).toBeLessThan(12);
  });
});
