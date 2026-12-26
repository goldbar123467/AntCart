import * as T from "three";
import { inkPaint, MAX_JOINTS, MAX_PAINTS, polished, rigidDepth, unlit } from "./toon";

const tiles = ["Iris", "Axle", "Vents", "Badge", "Rubber", "Wing"] as const;
const outline = new T.Color(0x110c25);

interface Source {
  mesh: T.Mesh;
  joint: number;
  bind: T.Matrix4;
}
interface Painted {
  name: string;
  color: T.Color;
}

/** Flatten immutable child transforms. The nearest animated ancestor owns a vertex. */
function collect(root: T.Object3D, bones: T.Object3D[], accept?: (m: T.Mesh) => boolean): Source[] {
  root.updateMatrixWorld(true);
  const result: Source[] = [];
  root.traverse((part) => {
    if (!(part instanceof T.Mesh) || (accept && !accept(part))) return;
    let joint = -1;
    for (let n: T.Object3D | null = part; n && joint < 0; n = n.parent) joint = bones.indexOf(n);
    const bind = new T.Matrix4();
    if (joint >= 0) bind.copy(bones[joint].matrixWorld).invert();
    bind.multiply(part.matrixWorld);
    result.push({ mesh: part, joint: Math.max(joint, 0), bind });
  });
  return result;
}

function indexCount(m: T.Mesh): number {
  return m.geometry.index?.count ?? m.geometry.attributes.position.count;
}

function merge(sources: Source[], paints?: Painted[]): T.BufferGeometry {
  const count = sources.reduce((total, part) => total + part.mesh.geometry.attributes.position.count, 0);
  const elements = sources.reduce((total, part) => total + indexCount(part.mesh), 0);
  const geometry = new T.BufferGeometry();
  // Local joint positions fit in a few metres. Binary16 vertex storage keeps
  // sub-millimetre precision near the torso and leaves world matrices highp.
  const position = new T.Float16BufferAttribute(count * 3, 3);
  const normal = new T.BufferAttribute(new Int8Array(count * 3), 3, true);
  const uv = new T.BufferAttribute(new Uint16Array(count * 2), 2, true);
  // Keep near-black ink distinct on static items. Racers carry their dark
  // paint in full-precision uniforms and only need bytes for secondary tint.
  const colors = new T.BufferAttribute(paints ? new Uint8Array(count * 3) : new Uint16Array(count * 3), 3, true);
  const styleMask = new T.BufferAttribute(new Uint8Array(count), 1);
  const metadata = new T.BufferAttribute(new Uint8Array(count * 4), 4);
  const indices = new T.BufferAttribute(count < 65536 ? new Uint16Array(elements) : new Uint32Array(elements), 1);
  const vector = new T.Vector3();
  const normalMatrix = new T.Matrix3();
  let start = 0, cursor = 0;
  for (const { mesh, joint, bind } of sources) {
    const src = mesh.geometry as T.BufferGeometry;
    const attrs = src.attributes;
    const mat = mesh.material as T.MeshStandardMaterial;
    const name = mat.name;
    const ink = name === "Outline";
    const paint = ink ? outline : mat.color;
    let paintIndex = 0;
    if (paints) {
      paintIndex = paints.findIndex(p => p.name === name);
      if (paintIndex < 0) paintIndex = paints.push({ name, color: paint }) - 1;
    }
    const mode = ink ? 3 : unlit.test(name) ? 2 : polished.test(name) ? 1 : 0;
    const tile = tiles.findIndex(t => t === name) + 1;
    if (tile && !attrs.uv) throw new Error("Missing atlas UVs on " + name);
    normalMatrix.getNormalMatrix(bind);
    const n = attrs.position.count;
    for (let i = 0; i < n; i++) {
      const dst = start + i;
      vector.fromBufferAttribute(attrs.position, i).applyMatrix4(bind);
      position.setXYZ(dst, vector.x, vector.y, vector.z);
      vector.fromBufferAttribute(attrs.normal, i).applyNormalMatrix(normalMatrix);
      normal.setXYZ(dst, vector.x, vector.y, vector.z);
      const color = attrs.color;
      if (color) vector.fromBufferAttribute(color, i);
      else vector.set(1, 1, 1);
      if (!paints) {
        vector.set(vector.x * paint.r, vector.y * paint.g, vector.z * paint.b);
        styleMask.setX(dst, mode);
      }
      colors.setXYZ(dst, vector.x, vector.y, vector.z);
      if (paints) {
        if (tile) uv.setXY(dst, attrs.uv.getX(i), attrs.uv.getY(i));
        metadata.setXYZW(dst, joint, paintIndex, mode, tile);
      }
    }
    const numIndices = indexCount(mesh);
    for (let i = 0; i < numIndices; i++) indices.setX(cursor++, start + (src.index?.getX(i) ?? i));
    start += n;
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", normal);
  geometry.setAttribute("color", colors);
  if (paints) {
    geometry.setAttribute("uv", uv);
    geometry.setAttribute("jointPaint", metadata);
  } else geometry.setAttribute("styleMask", styleMask);
  geometry.computeBoundingSphere();
  return geometry;
}

/** Static item draw, suitable for InstancedMesh. Emit in local kit coordinates. */
export function mergeItem(model: T.Object3D, filter?: (part: T.Mesh) => boolean): T.BufferGeometry {
  return merge(collect(model, [], filter));
}

export interface FoldableParts {
  fan: T.Group;
  wings: { inner: T.Object3D; outer: T.Group }[];
  wing: boolean;
  prop: boolean;
}

interface DrawSet {
  geometry: T.BufferGeometry;
  hydro: number;
  wing: number;
}

interface Assembly {
  near: DrawSet;
  far?: DrawSet;
  paints: Painted[];
}

function assemble(
  body: T.Object3D, distant: T.Object3D | undefined, bones: T.Object3D[], parts: FoldableParts,
): Assembly {
  const paints: Painted[] = [];
  const fan = collect(parts.fan, bones);
  const wings = parts.wings.flatMap(wing => collect(wing.inner, bones));
  const hydro = fan.reduce((sum, p) => sum + indexCount(p.mesh), 0);
  const wing = wings.reduce((sum, p) => sum + indexCount(p.mesh), 0);
  function level(sources: Source[]): DrawSet {
    // One contiguous draw range covers any of body, body+wing, fan+body or all three.
    const geometry = merge([...fan, ...sources, ...wings], paints);
    geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0.4), 3.4);
    return { geometry, hydro, wing };
  }
  const near = level(collect(body, bones));
  const far = distant ? level(collect(distant, [])) : undefined;
  if (paints.length > MAX_PAINTS) throw new Error("Racer paint palette exceeds uniform budget");
  return { near, far, paints };
}

export function batchRacer(
  kit: T.Group, racer: T.Group, body: T.Object3D, distant: T.Group | undefined,
  actor: T.Object3D[], parts: FoldableParts, key: string,
  atlas: T.Texture = kit.userData.racerAtlas,
) {
  const bones = [body, ...actor, parts.fan, ...parts.wings.flatMap(w => [w.inner, w.outer])];
  if (bones.length > MAX_JOINTS) throw new Error("Racer hinge count exceeds uniform budget");
  const parents = bones.map(b => b.parent ? bones.indexOf(b.parent) : -1);
  const matrices = Array.from({ length: MAX_JOINTS }, () => new T.Matrix4());
  const paints = Array.from({ length: MAX_PAINTS }, () => new T.Vector4(1, 1, 1, 0));
  const palette = { matrices, paints, atlas };
  const baked = assemble(body, distant, bones, parts);

  const material = inkPaint(0xffffff, true, palette);
  material.vertexColors = true;
  const shadow = rigidDepth(palette);
  const drawSets: DrawSet[] = [];
  function draw(input: DrawSet) {
    drawSets.push(input);
    const mesh = new T.Mesh(input.geometry, material);
    mesh.name = key;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.customDepthMaterial = shadow;
    return mesh;
  }
  const lod = baked.far ? new T.LOD() : undefined;
  if (lod && baked.far) {
    lod.addLevel(draw(baked.near), 0);
    lod.addLevel(draw(baked.far), kit.userData.mobile ? 11 : 14, 0.1);
    racer.add(lod);
  } else {
    racer.add(draw(baked.near));
  }

  const inks = new Map<string, T.Vector4>();
  baked.paints.forEach(({ name }, i) => inks.set(name, paints[i]));
  const defaults = baked.paints;
  function reset() {
    defaults.forEach(({ color }, i) => paints[i].set(color.r, color.g, color.b, 0));
  }
  // Distant bodies are baked to joint 0 and have no moving axles or heads.
  // Attachments remain animated at both distances, independently of the driver.
  const fanIndex = actor.length + 1;
  function move(first: number, end: number) {
    for (let i = first; i < end; ++i) {
      const bone = bones[i], parent = parents[i];
      bone.updateMatrix();
      if (parent < 0) matrices[i].copy(bone.matrix);
      else matrices[i].multiplyMatrices(matrices[parent], bone.matrix);
    }
  }
  function pose() {
    move(1, fanIndex);
  }
  let range = -1;
  function poseFlight() {
    if (parts.prop) move(fanIndex, fanIndex + 1);
    if (parts.wing) move(fanIndex + 1, bones.length);
    const state = Number(parts.prop) + Number(parts.wing) * 2;
    if (state === range) return;
    range = state;
    for (const set of drawSets) {
      // The folded chassis has no extended wingtips. Avoid drawing a near
      // opponent whose enlarged flight bound grazes the rear of the camera.
      set.geometry.boundingSphere!.radius = parts.wing ? 3.4 : 2.15;
      const start = parts.prop ? 0 : set.hydro;
      const end = set.geometry.index!.count - (parts.wing ? 0 : set.wing);
      set.geometry.setDrawRange(start, end - start);
    }
  }
  reset();
  move(0, bones.length);
  poseFlight();
  function dispose() {
    for (const set of drawSets) set.geometry.dispose();
    material.dispose();
    shadow.dispose();
  }
  return { pose, poseFlight, lod, inks, reset, dispose };
}
