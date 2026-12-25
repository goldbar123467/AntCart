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

  it("leaves stable prefixes untouched, follows pending changes and restores the original caster buffer", () => {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(80, 1, 0.1, 300);
    const g = new T.BufferGeometry();
    const coords: number[] = [],
      indices: number[] = [];
    for (const [n, x] of [0, 50, -50].entries()) {
      coords.push(x, 0, -40, x + 1, 0, -40, x, 1, -40);
      for (let j = 0; j < 750; j++) indices.push(n * 3, n * 3 + 1, n * 3 + 2);
    }
    g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial());
    mesh.castShadow = true;
    mesh.name = "Girders";
    scene.add(mesh);
    installSectors(scene);
    frame(scene, camera);
    expect(g.drawRange.count).toBe(2250);
    g.index!.clearUpdateRanges();
    const version = g.index!.version;
    frame(scene, camera);
    expect(g.index!.version).toBe(version);
    camera.position.x = -24;
    frame(scene, camera);
    expect(g.index!.updateRanges).toEqual([{ start: 2250, count: 2250 }]);
    expect(g.index!.getX(2250)).toBe(6);
    camera.position.x = 24;
    frame(scene, camera);
    expect(g.index!.getX(2250)).toBe(3);
    frame(scene, camera, true);
    expect(g.drawRange.count).toBe(indices.length);
    expect(Array.from(g.index!.array)).toEqual(indices);
    frame(scene, camera, false);
    expect(g.drawRange.count).toBe(4500);
  });
});
