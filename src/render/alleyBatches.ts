import * as T from "three";

/** Precompute panel UVs once. Road strips repeat vertically at independent
 * rates, so they occupy full-height columns. Signs fit into padded shelves. */
interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
}
function atlas(maps: T.Texture[], ribbon: boolean) {
  const tiles = new Map<T.Texture, Tile>();
  const edge = 4,
    width = ribbon ? Math.min(2048, 512 * maps.length) : maps.length <= 2 ? 1024 : 2048;
  let x = 0,
    y = 0,
    next = 0;
  const panels = maps
    .map((map) => {
      const source = map.image as HTMLCanvasElement;
      const scale = Math.min(1, 768 / Math.max(source.width, source.height));
      const w = ribbon ? Math.floor(width / maps.length) - edge * 2 : Math.round(source.width * scale);
      const h = ribbon ? 1024 : Math.round(source.height * scale);
      return { map, source, w, h };
    })
    .sort((a, b) => b.h - a.h);
  for (const { map, w, h } of panels) {
    if (x + w + edge * 2 > width) {
      x = 0;
      y = next;
    }
    tiles.set(map, { x: x + edge, y: ribbon ? 0 : y + edge, w, h });
    x += w + edge * 2;
    next = Math.max(next, y + h + (ribbon ? 0 : edge * 2));
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = next;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  for (const { map, source } of panels) {
    const { x, y, w, h } = tiles.get(map)!;
    c.drawImage(source, x, y, w, h);
    for (const side of [0, 1]) {
      c.drawImage(source, side * (source.width - 1), 0, 1, source.height, x + (side ? w : -edge), y, edge, h);
      if (!ribbon)
        c.drawImage(
          source,
          0,
          side * (source.height - 1),
          source.width,
          1,
          x,
          y + (side ? h : -edge),
          w,
          edge,
        );
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  if (ribbon) map.wrapT = T.RepeatWrapping;
  return { map, tiles };
}

type Solid = T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
/** Bake static transforms and colors, retaining indexed geometry and exact
 * positions for shared mesh seams. Source meshes have never been rendered. */
export function bakeStatic(parent: T.Object3D, meshes: Solid[], name: string, ribbon = false) {
  if (!meshes.length) return;
  parent.updateWorldMatrix(true, true);
  const inv = parent.matrixWorld.clone().invert();
  let count = 0,
    indices = 0;
  const maps = new Set<T.Texture>();
  for (const m of meshes) {
    const g = m.geometry;
    count += g.attributes.position.count;
    indices += g.index?.count ?? g.attributes.position.count;
    if (m.material.map) maps.add(m.material.map);
  }
  const sheet = maps.size ? atlas([...maps], ribbon) : null;
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const rgb = new T.BufferAttribute(new Uint16Array(count * 3), 3, true);
  const uv = sheet ? new T.BufferAttribute(new Float32Array(count * 2), 2) : null;
  const index = count >= 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  let vertex = 0,
    offset = 0;
  const transform = new T.Matrix4(),
    p = new T.Vector3();
  for (const mesh of meshes) {
    const { position, color, uv: source } = mesh.geometry.attributes;
    const mat = mesh.material,
      tint = mat.color;
    const tile = sheet?.tiles.get(mat.map!);
    transform.multiplyMatrices(inv, mesh.matrixWorld);
    for (let j = 0; j < position.count; j++) {
      p.fromBufferAttribute(position, j).applyMatrix4(transform);
      pos.setXYZ(vertex + j, p.x, p.y, p.z);
      if (mat.vertexColors && color)
        rgb.setXYZ(vertex + j, tint.r * color.getX(j), tint.g * color.getY(j), tint.b * color.getZ(j));
      else rgb.setXYZ(vertex + j, tint.r, tint.g, tint.b);
      if (sheet && uv && tile)
        uv.setXY(
          vertex + j,
          (tile.x + tile.w * source.getX(j)) / sheet.map.image.width,
          1 - (tile.y + tile.h * (1 - source.getY(j))) / sheet.map.image.height,
        );
    }
    const idx = mesh.geometry.index;
    for (let j = 0; j < (idx?.count ?? position.count); j++)
      index[offset++] = vertex + (idx ? idx.getX(j) : j);
    vertex += position.count;
    mesh.removeFromParent();
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", pos);
  g.setAttribute("color", rgb);
  if (uv) g.setAttribute("uv", uv);
  g.setIndex(new T.BufferAttribute(index, 1));
  const m = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
    map: sheet?.map ?? null,
    // Cut-outs share the sheet with solid boards, whose texels are all opaque.
    alphaTest: Math.max(...meshes.map((m) => m.material.alphaTest)),
  });
  const batch = new T.Mesh(g, m);
  batch.name = name;
  batch.castShadow = meshes[0].castShadow;
  parent.add(batch);
  return batch;
}

/** Metres from which nobody misses a small piece of road. installSectors()
 * switches off whatever is further away than its `userData.fade`. */
export const HAZE = 165;
const quiet = (m: Solid) => {
  m.castShadow = false;
  return m;
};

/** Only immutable roots are passed here. Keep glass and water separate, since
 * their depth ordering and framebuffer sampling cannot be batched with solids.
 * A mesh or group with `userData.laps`, such as "2,3", exists on those laps
 * only. Each such set is merged by itself and returned with its laps. */
export function bakeRoad(road: T.Group, furniture: T.Group) {
  const sets = new Map<string, { paint: Solid[]; small: Solid[]; shadow: Solid[]; prints: Solid[]; strips: Solid[]; rest: T.Mesh[] }>();
  const visit = (o: T.Object3D, laps: string) => {
    laps = o.userData.laps ?? laps;
    let set = sets.get(laps);
    if (!set) sets.set(laps, (set = { paint: [], small: [], shadow: [], prints: [], strips: [], rest: [] }));
    if (o instanceof T.Mesh && o.visible) {
      if (!(o.material instanceof T.MeshBasicMaterial) || o.material.transparent) set.rest.push(o);
      else if (!o.material.map) (o.userData.reach ? set.small : o.castShadow ? set.shadow : set.paint).push(o as Solid);
      else (o.material.map.wrapT === T.RepeatWrapping ? set.strips : set.prints).push(o as Solid);
    }
    for (const child of o.children) visit(child, laps);
  };
  visit(road, "");
  visit(furniture, "");
  return Array.from(sets).flatMap(([laps, { paint, small, shadow, prints, strips, rest }]) => {
    const home = laps ? new T.Group() : road,
      when = laps && " on lap " + laps;
    // What comes and goes is small. It gives up the shadow of its girders to
    // save a draw, and rests while it is far away in the haze.
    bakeStatic(home, laps ? [...paint, ...small, ...shadow.map(quiet)] : paint, "Road markings and barriers" + when);
    // What nobody misses from afar. On single laps there is too little of it.
    const props = bakeStatic(home, laps ? [] : small, "Barrier props");
    if (props) props.userData.reach = small[0].userData.reach;
    if (!laps) bakeStatic(home, shadow, "Girders");
    bakeStatic(home, strips, "Track panels" + when, true);
    bakeStatic(home, prints, "Track signs" + when);
    if (!laps) return [];
    if (rest.length) home.add(...rest);
    for (const o of home.children) o.userData.fade = HAZE;
    home.name = "Laps " + laps;
    road.add(home);
    return [{ laps: laps.split(",").map(Number), group: home }];
  });
}

interface District {
  name: string;
  geometry: T.BufferGeometry;
  poses: T.Matrix4[];
  far?: T.BufferGeometry | null;
  moving?: boolean;
  active?: number;
  /** Not drawn beyond this many times its own radius. */
  reach?: number;
  /** The simple shape takes over beyond this many times its own radius. */
  swap?: number;
}
/** Cull individual objects within each instance buffer. Static transforms and
 * bounds are cached at load. Upload a matrix only if a visible slot changes. */
export function installDistrict(scene: T.Scene, material: T.Material, district: District[]) {
  function layer(geometry: T.BufferGeometry, name: string, capacity: number) {
    const mesh = new T.InstancedMesh(geometry, material, capacity);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return {
      mesh,
      ids: new Int32Array(capacity).fill(-1),
      count: 0,
      nearest: Infinity,
      start: capacity,
      end: 0,
      range: { start: 0, count: 0 },
    };
  }
  const batches = district.map((source) => {
    const { name, geometry, poses, far } = source;
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    const local = geometry.boundingBox!.clone();
    if (far) {
      far.computeBoundingBox();
      local.union(far.boundingBox!);
    }
    const boxes = poses.map((m) => local.clone().applyMatrix4(m));
    const bounds = poses.map((m) => geometry.boundingSphere!.clone().applyMatrix4(m));
    const near = layer(geometry, name, poses.length);
    const low = far ? layer(far, name + " far", poses.length) : null;
    return { source, bounds, boxes, local, poses, near, low };
  });
  function submit(l: ReturnType<typeof layer>) {
    l.mesh.count = l.count;
    l.mesh.visible = l.count > 0;
    // Whole kinds are drawn at once, so go by the closest one in view. Nearer
    // kinds hide the farther ones before those are shaded.
    const layer = l.mesh.userData.layer;
    if (layer !== undefined) l.mesh.renderOrder = layer + Math.min(9, Math.sqrt(l.nearest) / 40);
    l.nearest = Infinity;
    if (l.end > l.start) {
      const matrices = l.mesh.instanceMatrix;
      // Capacity can span the whole district. Upload only slots touched by
      // this view, plus pending changes if a previous pass skipped the draw.
      const prior = matrices.updateRanges.length > 0;
      const first = prior ? Math.min(l.start * 16, l.range.start) : l.start * 16;
      const last = prior ? Math.max(l.end * 16, l.range.start + l.range.count) : l.end * 16;
      l.range.start = first;
      l.range.count = last - first;
      matrices.clearUpdateRanges();
      matrices.updateRanges.push(l.range);
      matrices.needsUpdate = true;
      l.start = l.ids.length;
      l.end = 0;
    }
    l.count = 0;
  }
  const before = scene.onBeforeRender,
    frustum = new T.Frustum(),
    clip = new T.Matrix4();
  scene.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    before.call(this, renderer, scene, camera, geometry, material, group);
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const limit = scene.fog instanceof T.Fog ? scene.fog.far : Infinity;
    const swap = renderer.shadowMap.enabled ? 82 * 82 : 42 * 42;
    for (let i = 0; i < batches.length; i++) {
      const { source, bounds, boxes, local, poses, near, low } = batches[i];
      const capacity = source.active ?? poses.length;
      for (let j = 0; j < capacity; j++) {
        const sphere = bounds[j];
        const box = boxes[j];
        if (source.moving) {
          sphere.copy(source.geometry.boundingSphere!).applyMatrix4(poses[j]);
          box.copy(local).applyMatrix4(poses[j]);
          // Three's linear fog uses view depth. A diagonal distance cutoff
          // would drop visible carriages at the sides of wide cameras.
          const e = camera.matrixWorldInverse.elements,
            p = sphere.center;
          if (-(e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]) > limit + sphere.radius) continue;
        }
        const d = camera.position.distanceToSquared(sphere.center);
        if (
          (!source.moving && d >= Math.min(limit + sphere.radius, (source.reach ?? Infinity) * sphere.radius) ** 2) ||
          !frustum.intersectsSphere(sphere) ||
          !frustum.intersectsBox(box)
        )
          continue;
        const batch = low && d > (source.swap ? (source.swap * sphere.radius) ** 2 : swap) ? low : near;
        const slot = batch.count++;
        if (d < batch.nearest) batch.nearest = d;
        if (!source.moving && batch.ids[slot] === j) continue;
        batch.ids[slot] = j;
        batch.mesh.setMatrixAt(slot, poses[j]);
        batch.start = Math.min(batch.start, slot);
        batch.end = slot + 1;
      }
      submit(near);
      if (low) submit(low);
    }
  };
}

/** Animated actors retain their world poses independently of the compact
 * visible instance buffer. Reversing direction or rendering a second camera
 * restores newly visible cars without waiting for the simulation to tick. */
export function movingFleet(
  scene: T.Scene,
  material: T.Material,
  geometry: T.BufferGeometry,
  name: string,
  capacity: number,
) {
  const fleet = {
    name,
    geometry,
    poses: Array.from({ length: capacity }, () => new T.Matrix4()),
    moving: true,
    active: capacity,
  };
  installDistrict(scene, material, [fleet]);
  return fleet;
}
