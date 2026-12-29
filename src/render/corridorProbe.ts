import * as THREE from "three";
import { cones, curve, edges, flight, forks, gaps, highLanding, islandHalf, islands, laneHeight, present, routeLength, upperOffset, verge } from "./course";

// Browser checks call this through window.antcartsCorridor(). It looks for any
// drawn triangle inside the space a kart and the chase camera need, on every
// deck, by testing short segments up, along and across the road.

type Soup = { v: Float32Array; owner: Uint16Array; names: string[] };
const cell = 6;
const key = (x: number, z: number) => Math.floor(x / cell) * 73856093 ^ Math.floor(z / cell) * 19349663;

function collect(scene: THREE.Object3D, skip: (o: THREE.Object3D) => boolean): Soup {
  const out: number[] = [],
    owner: number[] = [],
    names: string[] = [];
  const p = new THREE.Vector3(),
    m = new THREE.Matrix4();
  const visit = (o: THREE.Object3D) => {
    // Distant props switch themselves off. They still stand where they stand.
    if ((!o.visible && !o.userData.fade) || skip(o)) return;
    if (o instanceof THREE.Mesh && o.geometry?.attributes.position) {
      const { position } = o.geometry.attributes,
        index = o.geometry.index;
      const count = index ? index.count : position.count;
      const from = o.geometry.drawRange.start,
        to = Math.min(count, from + o.geometry.drawRange.count);
      names.push(o.name || o.userData.channel || o.parent?.name || o.material?.name || o.type);
      const copies = o instanceof THREE.InstancedMesh ? o.count : 1;
      for (let k = 0; k < copies; k++) {
        m.copy(o.matrixWorld);
        if (o instanceof THREE.InstancedMesh) m.multiply(new THREE.Matrix4().fromArray(o.instanceMatrix.array, k * 16));
        for (let i = from; i + 2 < to; i += 3) {
          for (let j = 0; j < 3; j++) {
            p.fromBufferAttribute(position, index ? index.getX(i + j) : i + j).applyMatrix4(m);
            out.push(p.x, p.y, p.z);
          }
          owner.push(names.length - 1);
        }
      }
    }
    o.children.forEach(visit);
  };
  visit(scene);
  return { v: Float32Array.from(out), owner: Uint16Array.from(owner), names };
}

/** Lists obstructions as {deck, d, lane, height, by}. `from` and `to` are lap metres. */
export function probeCorridor(scene: THREE.Scene, skip: (o: THREE.Object3D) => boolean, lap = 1, from = 0, to = Infinity) {
  scene.updateMatrixWorld(true);
  const length = routeLength();
  const segments: { a: THREE.Vector3; b: THREE.Vector3; deck: string; d: number; lane: number }[] = [];
  const add = (deck: string, d: number, lane: number, a: THREE.Vector3, b: THREE.Vector3) => segments.push({ a, b, deck, d, lane });
  function deck(name: string, end: number, at: (d: number, lane: number, up: number) => THREE.Vector3, limits: (d: number) => [number, number] | null) {
    for (let d = 0; d < end; d += 1.6) {
      const l = limits(d);
      if (!l) continue;
      const n = Math.max(2, Math.ceil((l[1] - l[0]) / 1.5));
      for (let i = 0; i <= n; i++) {
        const lane = l[0] + ((l[1] - l[0]) * i) / n;
        // Medians and cones are solid on purpose.
        if (name === "main" && islands.some((o) => present(o, lap) && d > o.start - 3 && d < o.end + 3 && Math.abs(lane - o.lane) < islandHalf(o, d) + 1.6)) continue;
        if (name === "main" && cones.some((c) => Math.abs(c.distance - d) < 3.4 && Math.abs(c.lane - lane) < 2.4)) continue;
        add(name, d, lane, at(d, lane, 0.45), at(d, lane, 3.5));
        for (const h of [0.6, 1.7, 3.1]) {
          add(name, d, lane, at(d, lane, h), at(d + 1.6, lane, h));
          if (i < n) add(name, d, lane, at(d, lane, h), at(d, lane + (l[1] - l[0]) / n, h));
        }
      }
    }
  }
  const main = (d: number, lane: number, up: number, lift = 0) => {
    const t = THREE.MathUtils.euclideanModulo(d / length, 1),
      p = curve.getPointAt(t),
      n = curve.getTangentAt(t);
    return new THREE.Vector3(p.x - n.z * lane, laneHeight(t, lane) + up + lift, p.z + n.x * lane);
  };
  deck("main", length, main, (d) => {
    if (d < from || d > to || gaps.some((g) => d > g.start - 2 && d < g.end + 2)) return null;
    const t = d / length,
      e = edges(t),
      v = verge(t, lap);
    // A kart keeps its middle 1.08 m from a rail and is not quite as wide.
    const low = -e.left - v.left + 0.5;
    // Under the raised landing the ordinary road ends at its supports.
    const right = highLanding.raised && d > flight.start && d < highLanding.end ? highLanding.lane - highLanding.halfWidth - 1 : e.right + v.right - 0.5;
    return [low, right];
  });
  deck("landing", length, (d, lane, up) => main(d, lane, up, upperOffset(d)), (d) =>
    highLanding.raised && d > flight.end + 1 && d < highLanding.end - 3 && d >= from && d <= to
      ? [highLanding.lane - highLanding.halfWidth + 0.5, highLanding.lane + highLanding.halfWidth - 0.5] : null);
  for (const f of forks) {
    if (!present(f, lap) || f.cutOut * length < from || f.cutIn * length > to) continue;
    deck(f.name, f.length, (d, lane, up) => {
      const u = d / f.length,
        p = f.point(u);
      const n = f.point(u + 0.002).sub(f.point(u - 0.002)).setY(0).normalize();
      return p.add(new THREE.Vector3(-n.z * lane, up, n.x * lane));
    }, (d) => (f.gap && d / f.length > f.gap.start && d / f.length < f.gap.end ? null : [0.5 - f.half, f.half - 0.5]));
  }

  // Only triangles that share a cell with the corridor are worth keeping.
  const wanted = new Map<number, number[]>();
  for (const s of segments) for (const p of [s.a, s.b]) wanted.set(key(p.x, p.z), []);
  const soup = collect(scene, skip);
  const { v } = soup;
  for (let t = 0; t < soup.owner.length; t++) {
    const o = t * 9;
    const x0 = Math.min(v[o], v[o + 3], v[o + 6]),
      x1 = Math.max(v[o], v[o + 3], v[o + 6]);
    const z0 = Math.min(v[o + 2], v[o + 5], v[o + 8]),
      z1 = Math.max(v[o + 2], v[o + 5], v[o + 8]);
    if ((x1 - x0) * (z1 - z0) > 4e6) continue; // sky and sea
    for (let x = Math.floor(x0 / cell) * cell; x <= x1; x += cell)
      for (let z = Math.floor(z0 / cell) * cell; z <= z1; z += cell) wanted.get(key(x, z))?.push(t);
  }
  const ray = new THREE.Ray(),
    [A, B, C, hit] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const found = new Map<string, { deck: string; d: number; lane: number; height: number; by: string; hits: number; at: number[] }>();
  for (const s of segments) {
    ray.origin.copy(s.a);
    const reach = ray.direction.subVectors(s.b, s.a).length();
    ray.direction.normalize();
    for (const k of new Set([key(s.a.x, s.a.z), key(s.b.x, s.b.z)]))
      for (const t of wanted.get(k)!) {
        A.fromArray(v, t * 9);
        B.fromArray(v, t * 9 + 3);
        C.fromArray(v, t * 9 + 6);
        if (!ray.intersectTriangle(A, B, C, false, hit) || hit.distanceTo(s.a) > reach) continue;
        const by = soup.names[soup.owner[t]];
        const id = `${s.deck}|${Math.round(s.d / 8)}|${by}`;
        const old = found.get(id);
        if (old) old.hits++;
        else found.set(id, { deck: s.deck, d: Math.round(s.d), lane: +s.lane.toFixed(1), height: +(hit.y - s.a.y + 0.45).toFixed(1), by, hits: 1, at: [hit.x, hit.y, hit.z].map((n) => +n.toFixed(1)) });
      }
  }
  return { segments: segments.length, triangles: soup.owner.length, found: [...found.values()].sort((a, b) => a.d - b.d) };
}

/** What stands between the camera and the kart, and how far round the bend the
 * road can be seen. The scenery is read once, so build it anew for another lap. */
export function sight(scene: THREE.Scene, skip: (o: THREE.Object3D) => boolean) {
  scene.updateMatrixWorld(true);
  const { v, owner, names } = collect(scene, skip);
  const e1 = new THREE.Vector3(),
    e2 = new THREE.Vector3(),
    q = new THREE.Vector3(),
    w = new THREE.Vector3(),
    s = new THREE.Vector3(),
    a = new THREE.Vector3();
  /** The first thing in the way from one point to another, or null. */
  const block = (from: THREE.Vector3, to: THREE.Vector3) => {
    const ray = to.clone().sub(from);
    const x0 = Math.min(from.x, to.x), x1 = Math.max(from.x, to.x), z0 = Math.min(from.z, to.z), z1 = Math.max(from.z, to.z);
    let first = 0.995, by = -1;
    for (let i = 0, k = 0; i < v.length; i += 9, k++) {
      if (Math.max(v[i], v[i + 3], v[i + 6]) < x0 || Math.min(v[i], v[i + 3], v[i + 6]) > x1 ||
          Math.max(v[i + 2], v[i + 5], v[i + 8]) < z0 || Math.min(v[i + 2], v[i + 5], v[i + 8]) > z1) continue;
      a.fromArray(v, i);
      e1.fromArray(v, i + 3).sub(a);
      e2.fromArray(v, i + 6).sub(a);
      q.crossVectors(ray, e2);
      const det = e1.dot(q);
      if (Math.abs(det) < 1e-9) continue;
      s.subVectors(from, a);
      const u = s.dot(q) / det;
      if (u < 0 || u > 1) continue;
      w.crossVectors(s, e1);
      const r = ray.dot(w) / det;
      if (r < 0 || u + r > 1) continue;
      const t = e2.dot(w) / det;
      if (t > 0.02 && t < first) [first, by] = [t, k];
    }
    return by < 0 ? null : { by: names[owner[by]], at: from.clone().addScaledVector(ray, first) };
  };
  /** Share of the picture covered by things nearer than `reach`, and by what.
   * `solid` says whether a point counts, so that the road itself does not. */
  const clutter = (camera: THREE.PerspectiveCamera, reach: number, solid: (p: THREE.Vector3) => boolean) => {
    const eye = camera.position,
      close: number[] = [];
    for (let i = 0, k = 0; i < v.length; i += 9, k++) {
      if (Math.min(v[i], v[i + 3], v[i + 6]) > eye.x + reach || Math.max(v[i], v[i + 3], v[i + 6]) < eye.x - reach ||
          Math.min(v[i + 2], v[i + 5], v[i + 8]) > eye.z + reach || Math.max(v[i + 2], v[i + 5], v[i + 8]) < eye.z - reach) continue;
      close.push(k);
    }
    const by: Record<string, number> = {},
      wide = 24, tall = 14, dir = new THREE.Vector3();
    let covered = 0;
    for (let x = 0; x < wide; x++)
      for (let y = 0; y < tall; y++) {
        dir.set(((x + 0.5) / wide) * 2 - 1, ((y + 0.5) / tall) * 2 - 1, 0.5).unproject(camera).sub(eye).normalize();
        let first = reach, hit = -1;
        for (const k of close) {
          const i = k * 9;
          a.fromArray(v, i);
          e1.fromArray(v, i + 3).sub(a);
          e2.fromArray(v, i + 6).sub(a);
          q.crossVectors(dir, e2);
          const det = e1.dot(q);
          if (Math.abs(det) < 1e-9) continue;
          s.subVectors(eye, a);
          const u = s.dot(q) / det;
          if (u < 0 || u > 1) continue;
          w.crossVectors(s, e1);
          const r = dir.dot(w) / det;
          if (r < 0 || u + r > 1) continue;
          const t = e2.dot(w) / det;
          if (t > camera.near && t < first) [first, hit] = [t, k];
        }
        if (hit < 0 || !solid(q.copy(eye).addScaledVector(dir, first))) continue;
        covered++;
        by[names[owner[hit]]] = (by[names[owner[hit]]] ?? 0) + 1;
      }
    return { share: covered / (wide * tall), by };
  };
  return { block, clutter, names };
}
