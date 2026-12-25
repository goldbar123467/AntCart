import * as T from "three";

// Keep one draw per solid material, but skip distant streets. Each triangle
// belongs to one cell. The full vertex bounds of the cell, including triangles
// crossing the grid, are tested against the view before Three uploads indices.
function sectors(g: T.BufferGeometry) {
  const index = g.index!,
    pos = g.getAttribute("position");
  const cells = new Map<number, { box: T.Box3; indices: number[] }>();
  const p = new T.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const v = index.getX(i);
    const key = Math.floor(pos.getX(v) / 48) * 1024 + Math.floor(pos.getZ(v) / 48);
    let c = cells.get(key);
    if (!c) {
      c = { box: new T.Box3(), indices: [] };
      cells.set(key, c);
    }
    for (let j = 0; j < 3; j++) {
      const id = index.getX(i + j);
      c.box.expandByPoint(p.fromBufferAttribute(pos, id));
      c.indices.push(id);
    }
  }
  const tiles = Array.from(cells.values(), ({ indices, box }) => ({
    indices: index.array instanceof Uint16Array ? new Uint16Array(indices) : new Uint32Array(indices),
    box,
    active: false,
  }));
  index.setUsage(T.DynamicDrawUsage);
  let first = true;
  return (f: T.Frustum, camera: T.Vector3, limit: number) => {
    let changed = first;
    for (const t of tiles) {
      const active = f.intersectsBox(t.box) && t.box.distanceToPoint(camera) < limit;
      if (t.active !== active) {
        changed = true;
        t.active = active;
      }
    }
    if (!changed) return;
    first = false;
    let count = 0;
    for (const t of tiles)
      if (t.active) {
        index.array.set(t.indices, count);
        count += t.indices.length;
      }
    g.setDrawRange(0, count);
    if (count) {
      index.clearUpdateRanges();
      index.addUpdateRange(0, count);
      index.needsUpdate = true;
    }
  };
}
export function installSectors(scene: T.Scene) {
  scene.updateMatrixWorld();
  const sets: ReturnType<typeof sectors>[] = [];
  const identity = new T.Matrix4();
  const consumed = new Set<T.BufferGeometry>();
  scene.traverse((m) => {
    if (
      !(m instanceof T.Mesh) ||
      m instanceof T.InstancedMesh ||
      m.castShadow ||
      !m.matrixWorld.equals(identity)
    )
      return;
    const g = m.geometry as T.BufferGeometry;
    if (
      !g.index ||
      g.index.count < 18000 ||
      consumed.has(g) ||
      g.drawRange.start !== 0 ||
      g.drawRange.count !== Infinity
    )
      return;
    if (m.material.transparent || m.material.isShaderMaterial) return;
    sets.push(sectors(g));
    consumed.add(g);
  });
  const before = scene.onBeforeRender,
    frustum = new T.Frustum(),
    clip = new T.Matrix4();
  scene.onBeforeRender = function (renderer, root, camera, geometry, material, group) {
    before.call(this, renderer, root, camera, geometry, material, group);
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const limit = scene.fog instanceof T.Fog ? scene.fog.far + 8 : Infinity;
    for (const update of sets) update(frustum, camera.position, limit);
  };
}
