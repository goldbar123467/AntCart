import * as T from "three";

// Keep one draw per solid material, but skip distant streets. Each triangle
// belongs to one cell. The full vertex bounds of the cell, including triangles
// crossing the grid, are tested against the view before Three uploads indices.
function sectors(g: T.BufferGeometry, shadowCaster: boolean) {
  const index = g.index!,
    pos = g.getAttribute("position");
  const cells = new Map<number, { box: T.Box3; indices: number[] }>();
  const p = new T.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const v = index.getX(i);
    const key = Math.floor(pos.getX(v) / 28) * 1024 + Math.floor(pos.getZ(v) / 28);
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
    offset: -1,
  }));
  index.setUsage(T.DynamicDrawUsage);
  // Keep one staging allocation and update only the changed span. Even with
  // an unchanged visible prefix the old path recopied the entire district.
  const range = { start: 0, count: 0 };
  let full = true;
  const original = shadowCaster ? index.array.slice() : null;
  return (f: T.Frustum, camera: T.Vector3, limit: number, shadows: boolean) => {
    if (original && shadows) {
      if (full) return;
      index.array.set(original);
      index.clearUpdateRanges();
      index.needsUpdate = true;
      g.setDrawRange(0, original.length);
      full = true;
      return;
    }
    let first = index.count,
      last = 0,
      count = 0;
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      if (!f.intersectsBox(tile.box) || tile.box.distanceToPoint(camera) >= limit) {
        tile.offset = -1;
        continue;
      }
      if (full || tile.offset !== count) {
        tile.offset = count;
        index.array.set(tile.indices, count);
        first = Math.min(first, count);
        last = count + tile.indices.length;
      }
      count += tile.indices.length;
    }
    full = false;
    g.setDrawRange(0, count);
    if (last <= first) return;
    // WebGL consumes the queue after upload. Preserve pending edits when
    // Three skipped a whole batch during a camera transition.
    if (index.updateRanges.length) {
      first = Math.min(first, range.start);
      last = Math.max(last, range.start + range.count);
      index.clearUpdateRanges();
    }
    range.start = first;
    range.count = last - first;
    index.updateRanges.push(range);
    index.needsUpdate = true;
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
      (m.castShadow && m.name !== "Girders") ||
      !m.matrixWorld.equals(identity)
    )
      return;
    const g = m.geometry as T.BufferGeometry;
    if (
      !g.index ||
      g.index.count < 6000 ||
      consumed.has(g) ||
      g.drawRange.start !== 0 ||
      g.drawRange.count !== Infinity
    )
      return;
    if (m.material.transparent || m.material.isShaderMaterial) return;
    sets.push(sectors(g, m.castShadow));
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
    for (const update of sets) update(frustum, camera.position, limit, renderer.shadowMap.enabled);
  };
}
