import { describe, expect, it, vi } from "vitest";
import * as T from "three";
import { createFx } from "../src/render/fx";
import { installImmersion } from "../src/render/immersion";
import { revealAll, splitInstancing } from "../src/render/warmup";
import type { SurfacePlan } from "../src/game/simulation/surfaces";

describe("Opening-frame allocations", () => {
  it("shows the renderer everything once, then puts the scene back", () => {
    const scene = new T.Scene(),
      before = scene.onBeforeRender;
    const near = new T.Mesh(),
      far = new T.Mesh(),
      lod = new T.LOD();
    lod.addLevel(near, 0);
    lod.addLevel(far, 40);
    far.visible = false;
    const shelf = new T.Group(),
      lamp = new T.PointLight(),
      item = new T.InstancedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial(), 4),
      proxy = new T.Mesh();
    shelf.visible = false;
    item.count = 0;
    item.visible = false;
    proxy.name = "Collision";
    proxy.visible = false;
    shelf.add(lamp, item);
    scene.add(lod, shelf, proxy);
    const restore = revealAll(scene);
    expect([near, far, shelf, item].every((x) => x.visible)).toBe(true);
    expect(item.count).toBe(1);
    expect(item.frustumCulled).toBe(false);
    expect(lod.autoUpdate).toBe(false);
    // Another lamp would compile a second set of programs.
    expect(lamp.visible).toBe(false);
    expect(proxy.visible).toBe(false);
    expect(scene.onBeforeRender).not.toBe(before);
    restore();
    expect([near.visible, far.visible, shelf.visible, item.visible, lamp.visible]).toEqual([
      true, false, false, false, true,
    ]);
    expect(item.count).toBe(0);
    expect(item.frustumCulled).toBe(true);
    expect(lod.autoUpdate).toBe(true);
    expect(scene.onBeforeRender).toBe(before);
  });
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
  it("gives instanced meshes their own copy of a shared opaque material", () => {
    const scene = new T.Scene(),
      shared = new T.MeshBasicMaterial({ color: 0x123456 }),
      glass = new T.MeshBasicMaterial({ transparent: true }),
      alone = new T.MeshBasicMaterial();
    shared.onBeforeCompile = () => {};
    const crowd = (m: T.Material) => new T.InstancedMesh(new T.BufferGeometry(), m, 2);
    const a = crowd(shared),
      b = crowd(shared),
      c = crowd(glass),
      d = crowd(alone);
    const road = new T.Mesh(new T.BufferGeometry(), [shared]);
    scene.add(road, new T.Mesh(new T.BufferGeometry(), glass), a, b, c, d);
    splitInstancing(scene);
    const twin = a.material as T.MeshBasicMaterial;
    expect(twin).not.toBe(shared);
    expect(b.material).toBe(twin);
    expect(twin.color.getHex()).toBe(0x123456);
    expect(twin.onBeforeCompile).toBe(shared.onBeforeCompile);
    expect(twin.customProgramCacheKey()).toBe(shared.customProgramCacheKey());
    expect(road.material).toEqual([shared]);
    expect(c.material).toBe(glass);
    expect(d.material).toBe(alone);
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
        compile: vi.fn(),
        render: vi.fn(),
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
