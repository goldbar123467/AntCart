import * as THREE from "three";
import { expect, test } from "vitest";
import { createSkids } from "../src/render/skids";

test("tyre marks cost nothing until a kart slides, then one pass", () => {
  const scene = new THREE.Scene();
  const skids = createSkids(scene);
  const mesh = scene.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  const kart = new THREE.Object3D();
  const slide = (z: number, sliding = true) => {
    kart.position.z = z;
    kart.updateMatrixWorld();
    skids.frame(kart, sliding, () => 0);
  };
  expect(mesh.visible).toBe(false);
  slide(0, false);
  slide(1);
  expect(mesh.visible).toBe(false);
  slide(2);
  expect(mesh.visible).toBe(true);
  expect(mesh.material.forceSinglePass).toBe(true);
  skids.clear();
  expect(mesh.visible).toBe(false);
});
