import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { batchRacer, mergeItem } from "../src/render/racerBatch";

function packedTriangle() {
  const g = new T.BufferGeometry();
  // Nonzero offsets, independent strides, signed extrema and nonuniform scale.
  const xyz = new T.InterleavedBuffer(
    new Int16Array([9, -32768, 123, -1700, 2, 9, 1700, 32767, 0, 2, 9, 512, 1, 127, 2]),
    5,
  );
  const normals = new T.InterleavedBuffer(
    new Int8Array([7, 8, -128, 20, 14, 0, 7, 8, 0, -2, 127, 0, 7, 8, 48, 56, 11, 0]),
    6,
  );
  g.setAttribute("position", new T.InterleavedBufferAttribute(xyz, 3, 1, true));
  g.setAttribute("normal", new T.InterleavedBufferAttribute(normals, 3, 2, true));
  g.setAttribute("uv", new T.Uint16BufferAttribute([0, 65535, 50000, 13400, 1, 49152], 2, true));
  g.setAttribute(
    "color",
    new T.Uint8BufferAttribute([16, 17, 18, 3, 4, 5, 6, 99, 252, 253, 254, 255], 4, true),
  );
  g.setIndex([2, 0, 1]);
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xf28591 }));
  m.material.name = "Iris";
  m.rotation.set(0.15, -0.32, 0.4);
  m.scale.set(0.61, 1.09, 1.25);
  m.position.set(-1, 0.05, 0.15);
  return m;
}

describe("racer vertex packing", () => {
  it("matches the generic Three converters on signed interleaved input and filtered items", () => {
    const part = packedTriangle();
    const kit = new T.Group();
    kit.add(new T.Mesh(new T.BoxGeometry()), part);
    const g = mergeItem(kit, (m) => m === part);
    const source = part.geometry.attributes;
    const n = new T.Matrix3().getNormalMatrix(part.matrixWorld);
    const position = new T.Float16BufferAttribute(9, 3);
    const normal = new T.Int8BufferAttribute(9, 3, true);
    const color = new T.Uint16BufferAttribute(9, 3, true);
    for (let i = 0; i < 3; i++) {
      const p = new T.Vector3().fromBufferAttribute(source.position, i).applyMatrix4(part.matrixWorld);
      const d = new T.Vector3().fromBufferAttribute(source.normal, i).applyNormalMatrix(n);
      const c = new T.Vector3().fromBufferAttribute(source.color, i);
      position.setXYZ(i, p.x, p.y, p.z);
      normal.setXYZ(i, d.x, d.y, d.z);
      color.setXYZ(i, c.x * part.material.color.r, c.y * part.material.color.g, c.z * part.material.color.b);
    }
    expect(g.attributes.position.array).toEqual(position.array);
    expect(g.attributes.normal.array).toEqual(normal.array);
    expect(g.attributes.color.array).toEqual(color.array);
    expect(Array.from(g.attributes.styleMask.array)).toEqual([2, 2, 2]);
    expect(g.index!.array).toEqual(part.geometry.index!.array);
    expect(g.attributes.jointPaint).toBeUndefined();
    expect(g.attributes.uv).toBeUndefined();
    expect(g.boundingSphere?.radius).toBeGreaterThan(0);
    expect(part.parent).toBe(kit);
  });

  it("retains frame and attachment nodes but releases disposable clone leaves without freeing kit data", () => {
    const kit = new T.Group(),
      driver = new T.Group(),
      socket = new T.Group();
    kit.userData.racerAtlas = new T.Texture();
    const source = packedTriangle();
    const raw = source.clone();
    const onFree = vi.fn();
    source.geometry.addEventListener("dispose", onFree);
    source.material.addEventListener("dispose", onFree);
    const marker = new T.Mesh(new T.PlaneGeometry(), new T.MeshStandardMaterial());
    marker.material.name = "Outline";
    marker.userData.socket = [0, 1, 0];
    const frame = new T.Object3D();
    frame.name = "Attachment";
    kit.add(source);
    driver.add(socket);
    socket.add(raw, marker, frame);
    const racer = new T.Group();
    const rig = batchRacer(
      kit,
      racer,
      driver,
      undefined,
      [socket],
      { fan: new T.Group(), wings: [], prop: false, wing: false },
      "debug",
    );
    expect(raw.parent).toBe(null);
    expect(marker.parent).toBe(socket);
    expect(frame.parent).toBe(socket);
    expect(socket.parent).toBe(driver);
    const mesh = racer.children[0] as T.Mesh;
    const g = mesh.geometry;
    expect(Array.from(g.attributes.color.array.slice(0, 9))).toEqual([16, 17, 18, 4, 5, 6, 252, 253, 254]);
    expect(g.attributes.uv.array.slice(0, 6)).toEqual(source.geometry.attributes.uv.array);
    expect(Array.from(g.attributes.jointPaint.array.slice(0, 12))).toEqual([
      1, 0, 2, 1, 1, 0, 2, 1, 1, 0, 2, 1,
    ]);
    expect(Array.from(g.attributes.jointPaint.array.slice(-4))).toEqual([1, 1, 3, 0]);
    socket.position.set(0.25, -0.1, 0.43);
    rig.pose();
    const material = mesh.customDepthMaterial!;
    const shader = { uniforms: {}, vertexShader: "" } as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader, {} as T.WebGLRenderer);
    expect(shader.uniforms.joints.value[1]).toEqual(socket.matrix);
    rig.dispose();
    expect(source.parent).toBe(kit);
    expect(onFree).not.toHaveBeenCalled();
  });

  it("rebases large mixed indexed and implicit-index geometry without truncation", () => {
    const body = new T.Group();
    const plane = new T.Mesh(new T.PlaneGeometry(2, 2, 255, 255), new T.MeshStandardMaterial());
    const triangle = packedTriangle();
    triangle.geometry.setIndex(null);
    body.add(plane, triangle);
    const g = mergeItem(body);
    expect(g.index!.array).toBeInstanceOf(Uint32Array);
    expect(Array.from(g.index!.array.slice(-3))).toEqual([65536, 65537, 65538]);
    expect(g.attributes.color.array[0]).toBe(65535);
    expect(g.attributes.normal.array[2]).toBe(127);
  });
});
