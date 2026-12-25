import * as T from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { bakeRoad, bakeStatic, installDistrict } from "../src/render/alleyBatches";
import { Batch } from "../src/render/alleyGeometry";
import { curve, shortcutHeight, shortcutPoint } from "../src/render/course";

describe("Road and scenery batching", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("preserves nested transforms, index offsets and distinct shadow casters", () => {
    const road = new T.Group(),
      posts = new T.Group();
    const assembly = new T.Group();
    road.position.z = 4;
    road.add(assembly);
    assembly.position.z = 2;
    const mesh = (color: number) => new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ color }));
    const sign = mesh(0x913279),
      girder = mesh(0xff00ff),
      water = mesh(0x006644);
    girder.castShadow = true;
    water.material.transparent = true;
    assembly.add(sign, girder, water);
    const post = mesh(0x41465a);
    post.position.z = 21;
    post.geometry = post.geometry.toNonIndexed() as T.PlaneGeometry;
    posts.add(post);
    posts.updateMatrixWorld();
    bakeRoad(road, posts);
    const merged = road.getObjectByName("Road markings and barriers") as T.Mesh;
    expect(merged.geometry.index?.count).toBe(12);
    expect(merged.geometry.attributes.position.getZ(0)).toBe(2);
    expect(merged.geometry.attributes.position.getZ(4)).toBe(17);
    expect(merged.geometry.attributes.color.getX(4)).toBeCloseTo(post.material.color.r, 4);
    expect(road.getObjectByName("Girders")?.castShadow).toBe(true);
    expect(merged.castShadow).toBe(false);
    expect(water.parent).toBe(assembly);
  });
  it("packs five independently repeating road ribbons without clamping the second UV axis", () => {
    vi.stubGlobal("document", {
      createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage: vi.fn() }) }),
    });
    const scene = new T.Group();
    const meshes = Array.from({ length: 5 }, () => {
      const map = new T.Texture();
      map.image = { width: 512, height: 1024 };
      map.wrapT = T.RepeatWrapping;
      const g = new T.PlaneGeometry(3, 3);
      g.attributes.uv.setY(0, 6.125);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ map }));
      scene.add(m);
      return m;
    });
    const batch = bakeStatic(scene, meshes, "Ramp panels", true)!;
    const uv = batch.geometry.attributes.uv;
    expect(batch.material.map!.wrapT).toBe(T.RepeatWrapping);
    expect(batch.material.map!.image.width).toBeLessThanOrEqual(2048);
    for (let i = 0; i < 5; i++) {
      expect(uv.getY(i * 4)).toBe(6.125);
      expect(uv.getX(i * 4)).toBeGreaterThan(i === 0 ? 0 : uv.getX(i * 4 - 3));
      expect(uv.getX(i * 4 + 1)).toBeLessThan(1);
    }
  });
  it("reuses instance buffers until the visible set changes, including quality switches", () => {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(68, 1, 0.1, 300);
    const geometry = new T.BoxGeometry();
    scene.fog = new T.Fog(0x002233, 12, 130);
    const material = new T.MeshBasicMaterial();
    installDistrict(scene, material, [
      {
        name: "crate",
        geometry,
        poses: [-10, -72, -165, 60].map((z) => new T.Matrix4().makeTranslation(0, 0, z)),
        far: geometry,
      },
    ]);
    const near = scene.getObjectByName("crate") as T.InstancedMesh;
    const far = scene.getObjectByName("crate far") as T.InstancedMesh;
    const sample = (enabled: boolean) => {
      const args = [{ shadowMap: { enabled } }, scene, camera] as unknown as Parameters<
        typeof scene.onBeforeRender
      >;
      scene.onBeforeRender(...args);
    };
    sample(true);
    expect([near.count, far.count]).toEqual([2, 0]);
    const version = near.instanceMatrix.version;
    sample(true);
    expect(near.instanceMatrix.version).toBe(version);
    sample(false);
    expect([near.count, far.count]).toEqual([1, 1]);
    const m = new T.Matrix4();
    far.getMatrixAt(0, m);
    expect(m.elements[14]).toBe(-72);
    scene.fog.far = 30;
    sample(false);
    expect(far.visible).toBe(false);
  });
  it("retains the emissive normal sentinel and dark linear colors in packed buffers", () => {
    const batch = new Batch();
    batch.box(0x151529, 0, 0, 0, 1, 1, 1, true);
    batch.box(0x151529, 0, 1, 0, 1, 1, 1);
    const { normal, color } = batch.finish().attributes;
    expect(normal.getX(0)).toBe(0);
    expect(normal.getX(24)).toBe(1);
    expect(color.getX(0)).toBeCloseTo(new T.Color(0x151529).r, 4);
  });
  it("supports reusable targets and identical course tangents and shortcut heights", () => {
    const reference = new T.CatmullRomCurve3(curve.points, true, "centripetal");
    reference.arcLengthDivisions = curve.arcLengthDivisions;
    const out = new T.Vector3();
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      expect(curve.getTangentAt(t, out)).toBe(out);
      expect(out.distanceTo(reference.getTangentAt(t))).toBeLessThan(1e-10);
      expect(shortcutPoint(t, out)).toBe(out);
      expect(out.y).toBeCloseTo(shortcutHeight(t), 10);
    }
  });
});
