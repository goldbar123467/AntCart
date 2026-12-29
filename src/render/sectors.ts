import * as T from "three";

const CELL = 28;
// A visible cell is drawn as a range of one index buffer that never changes.
// Drawing a few hidden triangles costs less than another call, so near ranges
// merge and only the widest hidden gaps split a batch.
const RUNS = 5;
const GAP = 900;

interface Tile {
  box: T.Box3;
  start: number;
  end: number;
}

// Neighbours on this curve are neighbours in the street, which keeps a view
// to a handful of long ranges.
function curve(x: number, z: number) {
  let key = 0;
  for (let bit = 0; bit < 10; bit++) key += (((x >> bit) & 1) * 2 + ((z >> bit) & 1)) * 4 ** bit;
  return key;
}

// Keep one material, but skip distant streets. Each triangle belongs to one
// cell. The full vertex bounds of the cell, including triangles crossing the
// grid, are what the view is tested against.
//
// This used to rewrite and upload the visible indices whenever the view
// changed: up to 590 KB in one frame, in the middle of a corner. Now the order
// is settled once at load and a frame only picks ranges.
function sectors(mesh: T.Mesh) {
  const g = mesh.geometry as T.BufferGeometry;
  const index = g.index!,
    pos = g.getAttribute("position");
  const cells = new Map<number, { box: T.Box3; indices: number[] }>();
  const p = new T.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const v = index.getX(i);
    const key = curve(Math.floor(pos.getX(v) / CELL) + 512, Math.floor(pos.getZ(v) / CELL) + 512);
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
  const tiles: Tile[] = [];
  let at = 0;
  for (const [, { box, indices }] of Array.from(cells).sort((a, b) => a[0] - b[0])) {
    index.array.set(indices, at);
    tiles.push({ box, start: at, end: at + indices.length });
    at += indices.length;
  }
  index.needsUpdate = true;
  // Three draws a mesh with a material list once per group. The pool keeps a
  // moving camera from allocating.
  const pool = Array.from({ length: RUNS }, () => ({ start: 0, count: 0, materialIndex: 0 }));
  pool[0].count = index.count;
  g.groups = [pool[0]];
  mesh.material = [mesh.material as T.Material];
  const starts = new Uint32Array(tiles.length),
    ends = new Uint32Array(tiles.length),
    nears = new Float32Array(tiles.length);
  // `reach` gives the distance to a box in view, or a negative number.
  return (reach: (box: T.Box3) => number) => {
    let runs = 0;
    for (const tile of tiles) {
      const near = reach(tile.box);
      if (near < 0) continue;
      if (runs && tile.start - ends[runs - 1] < GAP) {
        ends[runs - 1] = tile.end;
        nears[runs - 1] = Math.min(nears[runs - 1], near);
      } else {
        starts[runs] = tile.start;
        nears[runs] = near;
        ends[runs++] = tile.end;
      }
    }
    while (runs > RUNS) {
      let near = 1;
      for (let i = 2; i < runs; i++)
        if (starts[i] - ends[i - 1] < starts[near] - ends[near - 1]) near = i;
      ends[near - 1] = ends[near];
      nears[near - 1] = Math.min(nears[near - 1], nears[near]);
      starts.copyWithin(near, near + 1, runs);
      ends.copyWithin(near, near + 1, runs);
      nears.copyWithin(near, near + 1, runs);
      runs--;
    }
    // Nearest first, so that close walls hide the streets behind them before
    // those are shaded.
    g.groups.length = runs;
    for (let i = 0; i < runs; i++) {
      const run = pool[i];
      run.start = starts[i];
      run.count = ends[i] - starts[i];
      let at = i;
      for (; at > 0 && nears[at - 1] > nears[i]; at--) g.groups[at] = g.groups[at - 1];
      g.groups[at] = run;
      const near = nears[i];
      nears.copyWithin(at + 1, at, i);
      nears[at] = near;
    }
  };
}
export function installSectors(scene: T.Scene) {
  scene.updateMatrixWorld();
  const sets: ReturnType<typeof sectors>[] = [],
    casters: ReturnType<typeof sectors>[] = [],
    // Small things rest beyond `userData.reach` metres, cell by cell.
    details: { update: ReturnType<typeof sectors>; reach: number }[] = [],
    fading: { mesh: T.Mesh; box: T.Box3; reach: number }[] = [];
  const identity = new T.Matrix4();
  const consumed = new Set<T.BufferGeometry>();
  let sun: T.DirectionalLight | undefined;
  scene.traverse((m) => {
    if (m instanceof T.DirectionalLight && m.castShadow) sun = m;
    if (m instanceof T.Mesh && m.userData.fade > 0 && m.visible)
      fading.push({ mesh: m, box: new T.Box3().setFromObject(m), reach: m.userData.fade });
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
      g.groups.length ||
      g.drawRange.start !== 0 ||
      g.drawRange.count !== Infinity
    )
      return;
    // Flat, see-through marks may be drawn in any order. Who has many of them
    // says so with a reach.
    if (Array.isArray(m.material) || (m.material.transparent && !m.userData.reach) || m.material.isShaderMaterial) return;
    if (m.userData.reach > 0) details.push({ update: sectors(m), reach: m.userData.reach });
    else (m.castShadow ? casters : sets).push(sectors(m));
    consumed.add(g);
  });
  const before = scene.onBeforeRender,
    frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    eye = new T.Vector3();
  let limit = Infinity,
    shade: T.Frustum | null = null;
  const inView = (box: T.Box3) => {
    if (!frustum.intersectsBox(box)) return -1;
    const near = box.distanceToPoint(eye);
    return near < limit ? near : -1;
  };
  // The depth pass draws the same ranges, so a caster also needs whatever can
  // throw a shadow into view from behind the camera.
  const inLight = (box: T.Box3) => {
    const near = inView(box);
    return near < 0 && shade && shade.intersectsBox(box) ? box.distanceToPoint(eye) : near;
  };
  scene.onBeforeRender = function (renderer, root, camera, geometry, material, group) {
    before.call(this, renderer, root, camera, geometry, material, group);
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    eye.setFromMatrixPosition(camera.matrixWorld);
    limit = scene.fog instanceof T.Fog ? scene.fog.far + 8 : Infinity;
    shade = null;
    if (sun && renderer.shadowMap.enabled) {
      sun.shadow.updateMatrices(sun);
      shade = sun.shadow.getFrustum();
    }
    for (const { mesh, box, reach } of fading) mesh.visible = box.distanceToPoint(eye) < reach;
    for (const update of sets) update(inView);
    for (const update of casters) update(inLight);
    for (const { update, reach } of details)
      update((box) => {
        const near = inView(box);
        return near < reach ? near : -1;
      });
  };
}
