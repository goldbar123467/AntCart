import { describe, expect, it, vi } from "vitest";
import * as T from "three";
import { createFx } from "../src/render/fx";
import { installImmersion } from "../src/render/immersion";
import type { SurfacePlan } from "../src/game/simulation/surfaces";

describe("Opening-frame allocations", () => {
  it("retains a single instanced-color program and only uploads active sparks", () => {
    const scene = new T.Scene(),
      fx = createFx(scene),
      mesh = scene.children[0] as T.InstancedMesh;
    const initial = mesh.instanceColor;
    expect(initial?.usage).toBe(T.DynamicDrawUsage);
    fx.burst(new T.Vector3(), 0xbbff18, 4);
    fx.frame(0.01, new T.Group(), 0, 0, false, false);
    expect(mesh.instanceColor).toBe(initial);
    expect(mesh.count).toBe(4);
    expect(mesh.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 64 }]);
    expect(mesh.instanceColor!.updateRanges).toEqual([{ start: 0, count: 12 }]);
  });
  it.each([false, true])(
    "restores a prior render target after scene warm-up, failure=%s",
    async (failure) => {
      const scene = new T.Scene(),
        camera = new T.PerspectiveCamera();
      const lens = installImmersion(scene, { water: { surface: 0 } } as SurfacePlan, false);
      const initial = new T.WebGLRenderTarget(1, 1);
      let active = initial;
      const compileAsync = vi.fn(async () => {
        expect(active).not.toBe(initial);
        expect(active.depthTexture).toBeTruthy();
        if (failure) throw Error("driver error");
      });
      const renderer = {
        getRenderTarget: () => active,
        setRenderTarget: (t: T.WebGLRenderTarget) => {
          active = t;
        },
        compileAsync,
      } as unknown as T.WebGLRenderer;
      if (failure) await expect(lens.prepare(renderer, camera)).rejects.toThrow("driver error");
      else await lens.prepare(renderer, camera);
      expect(compileAsync).toHaveBeenCalledWith(scene, camera);
      expect(active).toBe(initial);
      lens.dispose();
      initial.dispose();
    },
  );
});
