import * as T from "three";
import type { Battle, Location } from "../game/simulation/battle";
import { createItem } from "./armory";
import { routeLength, cutIn, cutOut, shortcutPoint, laneTilt } from "./course";
import { pitchAt } from "../game/simulation/deck";

// Aegis has one translucent glass layer. All other models are a single draw.
// Grow only if a long-lived projectile pool exceeds its previous high water mark.
function instancePool(scene: T.Scene, kit: T.Group, kind: number, capacity: number) {
  const parts = createItem(kit, kind).children as T.Mesh[];
  const meshes: T.InstancedMesh[] = [];
  function allocate() {
    for (const previous of meshes) {
      previous.removeFromParent();
      previous.dispose();
    }
    meshes.length = 0;
    for (const part of parts) {
      const mesh = new T.InstancedMesh(part.geometry, part.material, capacity);
      mesh.name = part.name;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.visible = mesh.frustumCulled = false;
      scene.add(mesh);
      meshes.push(mesh);
    }
  }
  allocate();
  let count = 0;
  return {
    start(max: number) {
      count = 0;
      if (max <= capacity) return;
      capacity = Math.max(max, capacity * 2);
      allocate();
    },
    push(matrix: T.Matrix4) {
      for (const m of meshes) m.setMatrixAt(count, matrix);
      count++;
    },
    finish() {
      for (const m of meshes) {
        m.visible = count > 0;
        m.count = count;
        if (count) m.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// Three zigzag filaments per shock orb, with shared index and color buffers.
function shockTrails(scene: T.Scene) {
  const points = 14;
  const vertex = new T.Vector3();
  const trails = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ vertexColors: true }));
  trails.visible = trails.frustumCulled = false;
  trails.name = "Arcs";
  scene.add(trails);
  let positions: T.BufferAttribute;
  let used = 0;
  return {
    start(max: number) {
      used = 0;
      if (!max || positions?.count >= max * points * 3) return;
      const capacity = Math.max(8, max * 2) * points * 3;
      positions = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage);
      const colors = new T.BufferAttribute(new Uint8Array(capacity * 3), 3, true);
      const index: number[] = [];
      const blue = new T.Color(0x11ccff), white = new T.Color(0xffffff);
      for (let i = 0; i < capacity; i++) {
        const c = Math.floor(i / points) % 3 === 1 ? white : blue;
        colors.setXYZ(i, c.r, c.g, c.b);
        if (i % points !== 0) index.push(i - 1, i);
      }
      trails.geometry.dispose();
      trails.geometry = new T.BufferGeometry()
        .setAttribute("position", positions).setAttribute("color", colors).setIndex(index);
    },
    add(matrix: T.Matrix4, time: number) {
      for (let j = 1; j <= 3; j++) {
        for (let i = 0; i < points; i++) {
          const a = i * 1.6 + j * 6.7 + Math.floor(time * 23);
          vertex.set(0.27 * Math.cos(a), 0.28 * Math.sin(1.86 * a), i * 0.39).applyMatrix4(matrix);
          positions.setXYZ(used++, vertex.x, vertex.y, vertex.z);
        }
      }
    },
    finish() {
      trails.visible = used > 0;
      if (!used) return;
      positions.needsUpdate = true;
      trails.geometry.setDrawRange(0, used / points * (points - 1) * 2);
    },
  };
}

export function createBattleFx(
  scene: T.Scene,
  kit: T.Group,
  cars: T.Group[],
  pose: (d: number, l: number) => { position: T.Vector3; heading: number },
) {
  const pool = Array.from({ length: 6 }, (_, i) => instancePool(scene, kit, i, cars.length * 2));
  const arcs = shockTrails(scene);
  const counts = new Uint32Array(6);
  counts[0] = cars.length * 2;
  counts[4] = counts[5] = cars.length;
  const local = new T.Object3D(), matrix = new T.Matrix4();
  const shot = new T.Object3D();
  function mount(car: T.Group, kind: number, x: number, y: number, z: number, angle: number, stretch = 1) {
    local.position.set(x, y, z);
    local.rotation.y = angle;
    local.scale.z = stretch;
    local.updateMatrix();
    pool[kind].push(matrix.multiplyMatrices(car.matrixWorld, local.matrix));
  }
  const length = routeLength();
  const start = new T.Vector3(), end = new T.Vector3(), right = new T.Vector3();
  function place(m: T.Object3D, s: Location, height: number) {
    const t = T.MathUtils.euclideanModulo(s.distance / length, 1);
    if (s.service) {
      const u = (t - cutIn) / (cutOut - cutIn),
        v = shortcutPoint(u + 0.001, end)
          .sub(shortcutPoint(u - 0.001, start))
          .normalize();
      shortcutPoint(u, m.position).addScaledVector(right.set(-v.z, 0, v.x), s.lane);
      m.rotation.set(Math.asin(v.y), Math.atan2(-v.x, -v.z), 0, "YXZ");
    } else {
      const p = pose(s.distance, s.lane);
      m.position.copy(p.position);
      m.rotation.set(pitchAt(t, s.lane), p.heading, laneTilt(t, s.lane), "YXZ");
    }
    m.position.y += height + (s.lift ?? 0);
  }
  return function frame(b: Battle, time: number) {
    counts.fill(0, 1, 4);
    for (const s of b.shots) counts[s.kind]++;
    for (let i = 0; i < pool.length; i++) pool[i].start(counts[i]);
    arcs.start(counts[1]);
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i], r = b.riders[i];
      if (!car.visible || !(r.nitro > 0 || r.shield > 0 || r.phase > 0)) continue;
      car.updateWorldMatrix(true, false);
      if (r.nitro > 0) {
        const stretch = 1.1 + 0.24 * Math.sin(65 * time);
        mount(car, 0, -0.37, 0.38, 1.04, 0, stretch);
        mount(car, 0, 0.37, 0.38, 1.04, 0, stretch);
      }
      if (r.shield > 0) mount(car, 4, 0, 0.65, 0, time * 0.94);
      if (r.phase > 0) mount(car, 5, 0, 1.86 + 0.075 * Math.sin(6 * time), 0, -time * 4);
    }
    for (const s of b.shots) {
      const k = s.kind;
      place(shot, s, k === 1 ? 0.85 : k === 2 ? 0.105 : 0.52);
      if (shot.position.distanceToSquared(cars[0].position) >= 145 ** 2) continue;
      const size = k === 3 ? Math.min(18, (0.48 - s.life) * 48) / 1.16 : 1;
      shot.scale.set(size, 1, size);
      shot.updateMatrix();
      if (k === 1) {
        arcs.add(shot.matrix, time);
        shot.matrix.multiply(matrix.makeRotationY(time * 12));
      }
      pool[k].push(shot.matrix);
    }
    for (const p of pool) p.finish();
    arcs.finish();
  };
}
