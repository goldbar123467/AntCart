import * as T from "three";
import { describe, it, expect } from "vitest";
import { installSectors } from "../src/render/sectors";
import { movingFleet, installDistrict } from "../src/render/alleyBatches";

function frame(scene: T.Scene, camera: T.PerspectiveCamera, shadows = false) {
  camera.updateMatrixWorld();
  const args = [{ shadowMap: { enabled: shadows } }, scene, camera] as unknown as Parameters<
    typeof scene.onBeforeRender
  >;
  scene.onBeforeRender(...args);
}

describe("Visible world geometry", () => {
  it("uses the actual facade box for tall buildings beside the frustum", () => {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(60, 1, 0.1, 180);
    const geometry = new T.BoxGeometry(8, 140, 8);
    installDistrict(scene, new T.MeshBasicMaterial(), [
      {
        name: "towers",
        geometry,
        poses: [
          new T.Matrix4().makeTranslation(-47, 0, -10),
          new T.Matrix4().makeTranslation(4, 0, -10),
          new T.Matrix4().makeTranslation(15, 0, -30),
        ],
      },
    ]);
    frame(scene, camera);
    const towers = scene.getObjectByName("towers") as T.InstancedMesh;
    expect(towers.count).toBe(2);
    expect(towers.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 32 }]);
  });

  it("restores individual moving carriages on reverse view without another simulation step", () => {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(60, 1, 0.1, 320);
    scene.fog = new T.Fog(0x222442, 1, 60);
    const cars = movingFleet(scene, new T.MeshBasicMaterial(), new T.BoxGeometry(8, 2, 4), "cars", 3);
    cars.poses[0].makeTranslation(0, 0, 15);
    cars.poses[1].makeTranslation(0, 0, -10);
    cars.poses[2].makeTranslation(0, 0, -150);
    const mesh = scene.getObjectByName("cars") as T.InstancedMesh;
    frame(scene, camera);
    expect(mesh.count).toBe(1);
    const m = new T.Matrix4();
    mesh.getMatrixAt(0, m);
    expect(m.elements[14]).toBe(-10);
    camera.rotation.y = Math.PI;
    frame(scene, camera);
    expect(mesh.count).toBe(1);
    mesh.getMatrixAt(0, m);
    expect(m.elements[14]).toBe(15);
    cars.active = 0;
    frame(scene, camera);
    expect(mesh.visible).toBe(false);
  });

  it("picks ranges of one unchanging index buffer and keeps casters inside the sun's box", () => {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(80, 1, 0.1, 300);
    const g = new T.BufferGeometry();
    const coords: number[] = [],
      indices: number[] = [];
    // Three streets ahead and one behind the camera.
    for (const [n, [x, z]] of [[0, -40], [50, -40], [-50, -40], [0, 40]].entries()) {
      coords.push(x, 0, z, x + 1, 0, z, x, 1, z);
      for (let j = 0; j < 750; j++) indices.push(n * 3, n * 3 + 1, n * 3 + 2);
    }
    g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    g.setIndex(indices);
    const paint = new T.MeshBasicMaterial();
    const mesh = new T.Mesh(g, paint);
    mesh.castShadow = true;
    mesh.name = "Girders";
    const sun = new T.DirectionalLight();
    sun.castShadow = true;
    sun.position.set(0, 50, 40);
    sun.target.position.set(0, 0, 40);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, far: 100 });
    scene.add(mesh, sun, sun.target);
    installSectors(scene);
    expect(mesh.material).toEqual([paint]);
    // Every street stays in the buffer exactly once.
    expect(Array.from(g.index!.array).sort((a, b) => a - b)).toEqual(indices.slice().sort((a, b) => a - b));
    expect(g.groups).toEqual([{ start: 0, count: 9000, materialIndex: 0 }]);
    const version = g.index!.version;
    const seen = () => {
      const streets = new Set<number>();
      for (const { start, count } of g.groups)
        for (let i = start; i < start + count; i++) streets.add(Math.floor(g.index!.getX(i) / 3));
      return Array.from(streets).sort();
    };
    scene.updateMatrixWorld();
    frame(scene, camera);
    expect(seen()).toEqual([0]);
    camera.position.x = -24;
    frame(scene, camera);
    expect(seen()).toEqual([0, 2]);
    camera.position.x = 24;
    frame(scene, camera);
    expect(seen()).toEqual([0, 1]);
    frame(scene, camera, true);
    expect(seen()).toEqual([0, 1, 3]);
    camera.position.set(0, 0, 200);
    camera.rotation.y = Math.PI;
    frame(scene, camera);
    expect(g.groups).toEqual([]);
    expect(g.index!.version).toBe(version);
    expect(g.index!.updateRanges).toEqual([]);
  });

  it("closes the narrowest gaps once a view would need too many ranges", () => {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(80, 1, 0.1, 3000);
    const coords: number[] = [],
      indices: number[] = [];
    // Alternate a street in view with one behind the camera.
    for (let n = 0; n < 24; n++) {
      const z = n % 2 ? 60 + n * 28 : -60 - n * 28;
      coords.push(0, 0, z, 1, 0, z, 0, 1, z);
      for (let j = 0; j < 400; j++) indices.push(n * 3, n * 3 + 1, n * 3 + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    g.setIndex(indices);
    scene.add(new T.Mesh(g, new T.MeshBasicMaterial()));
    installSectors(scene);
    frame(scene, camera);
    expect(g.groups.length).toBeGreaterThan(0);
    expect(g.groups.length).toBeLessThanOrEqual(5);
    const drawn = new Set<number>();
    for (const { start, count } of g.groups)
      for (let i = start; i < start + count; i++) drawn.add(Math.floor(g.index!.getX(i) / 3));
    for (let n = 0; n < 24; n += 2) expect(drawn.has(n)).toBe(true);
  });
});
