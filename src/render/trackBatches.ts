import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Traversal } from "../game/simulation/surfaces";

export function finishGrid(group: T.Group) {
  const stripes = group.children as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[];
  const parts = stripes.map((m) => {
    const a = m.geometry.getAttribute("position");
    const colors = new T.BufferAttribute(new Float32Array(a.count * 3), 3);
    for (let i = 0; i < a.count; i++)
      colors.setXYZ(i, m.material.color.r, m.material.color.g, m.material.color.b);
    return m.geometry.setAttribute("color", colors);
  });
  const geom = mergeGeometries(parts)!;
  const ink = stripes[0].material.clone();
  ink.color.set(0xffffff);
  ink.vertexColors = true;
  const grid = new T.Mesh(geom, ink);
  grid.renderOrder = group.renderOrder;
  for (const g of parts) g.dispose();
  return grid;
}
// Detached transforms retain gameplay identity. Only visible copies enter the GPU buffer.
export function instancePickups(scene: T.Scene, items: { mesh: T.Object3D }[]) {
  const parts = items.map(({ mesh }) => {
    const nodes: T.Mesh[] = [];
    mesh.traverse((n) => {
      if (n instanceof T.Mesh) nodes.push(n);
    });
    return nodes;
  });
  const batches = parts[0].map((m) => {
    const batch = new T.InstancedMesh(m.geometry, m.material, items.length);
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.renderOrder = m.renderOrder;
    scene.add(batch);
    return batch;
  });
  return (p: T.Vector3) => {
    for (const b of batches) b.count = 0;
    for (let i = 0; i < items.length; i++) {
      const node = items[i].mesh;
      if (!node.visible || node.position.distanceToSquared(p) > 155 ** 2) continue;
      node.updateMatrixWorld(true);
      for (let j = 0; j < batches.length; j++) {
        const b = batches[j];
        b.setMatrixAt(b.count++, parts[i][j].matrixWorld);
      }
    }
    for (const b of batches) b.instanceMatrix.needsUpdate = true;
  };
}
export function groundShadows(scene: T.Scene, bodies: T.Group[], states: Traversal[]) {
  const g = new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
  const ink = new T.MeshBasicMaterial({
    color: 0x0a0323,
    transparent: true,
    opacity: 0.69,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const mesh = new T.InstancedMesh(g, ink, bodies.length);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const pivot = new T.Object3D();
  scene.add(mesh);
  return (high: boolean) => {
    mesh.count = 0;
    for (let i = 0; i < bodies.length; i++) {
      const kart = bodies[i],
        s = states[i];
      if (!kart.visible || s.mode === "air" || (high && i !== 0)) continue;
      const elevation = s.motion.lift;
      pivot.position.copy(kart.position);
      pivot.position.y += 0.032 - elevation;
      pivot.rotation.set(
        kart.rotation.x - s.motion.pitch,
        kart.rotation.y,
        kart.rotation.z - s.motion.bank,
        "YXZ",
      );
      pivot.scale.set(1 - elevation * 0.15, 1, 1.44 - elevation * 0.22);
      pivot.updateMatrix();
      mesh.setMatrixAt(mesh.count++, pivot.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
