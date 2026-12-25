import * as T from "three";
import type { Battle, Location } from "../game/simulation/battle";
import { createItem } from "./armory";
import { routeLength, cutIn, cutOut, shortcutPoint, laneTilt } from "./course";
import { pitchAt } from "../game/simulation/deck";

export function createBattleFx(
  scene: T.Scene,
  kit: T.Group,
  cars: T.Group[],
  pose: (d: number, l: number) => { position: T.Vector3; heading: number },
) {
  const gear = cars.map((car) => {
    function mount(kind: number, x: number, y: number, z: number) {
      const mesh = createItem(kit, kind);
      mesh.position.set(x, y, z);
      mesh.visible = false;
      car.add(mesh);
      return mesh;
    }
    const jets = [mount(0, -0.37, 0.38, 1.04), mount(0, 0.37, 0.38, 1.04)];
    return { jets, shell: mount(4, 0, 0.65, 0), flux: mount(5, 0, 1.86, 0) };
  });
  const pool: T.Object3D[][] = [[], [], [], []];
  const length = routeLength();
  function place(m: T.Object3D, s: Location, height: number) {
    const t = T.MathUtils.euclideanModulo(s.distance / length, 1);
    if (s.service) {
      const u = (t - cutIn) / (cutOut - cutIn),
        v = shortcutPoint(u + 0.001)
          .sub(shortcutPoint(u - 0.001))
          .normalize();
      m.position.copy(shortcutPoint(u)).addScaledVector(new T.Vector3(-v.z, 0, v.x), s.lane);
      m.rotation.set(Math.asin(v.y), Math.atan2(-v.x, -v.z), 0, "YXZ");
    } else {
      const p = pose(s.distance, s.lane);
      m.position.copy(p.position);
      m.rotation.set(pitchAt(t, s.lane), p.heading, laneTilt(t, s.lane), "YXZ");
    }
    m.position.y += height + (s.lift ?? 0);
  }
  function spawn(kind: number) {
    const o = createItem(kit, kind);
    if (kind === 1)
      for (let side = -1; side <= 1; side++) {
        const trail = new T.Line(
          new T.BufferGeometry().setFromPoints(Array.from({ length: 14 }, () => new T.Vector3())),
          new T.LineBasicMaterial({ color: side ? 0x11ccff : 0xffffff }),
        );
        trail.frustumCulled = false;
        trail.name = "arc";
        o.add(trail);
      }
    scene.add(o);
    pool[kind].push(o);
    return o;
  }
  return function frame(b: Battle, time: number) {
    gear.forEach(({ jets, shell, flux }, i) => {
      const r = b.riders[i];
      for (const j of jets) {
        j.visible = r.nitro > 0;
        if (j.visible) j.scale.z = 1.1 + 0.24 * Math.sin(65 * time);
      }
      shell.visible = r.shield > 0;
      shell.rotation.y = time * 0.94;
      flux.visible = r.phase > 0;
      flux.rotation.y = -time * 4;
      flux.position.y = 1.86 + 0.075 * Math.sin(6 * time);
    });
    const used = [0, 0, 0, 0];
    for (const s of b.shots) {
      const k = s.kind,
        mesh = pool[k][used[k]++] ?? spawn(k);
      place(mesh, s, k === 1 ? 0.85 : k === 2 ? 0.105 : 0.52);
      mesh.visible = mesh.position.distanceToSquared(cars[0].position) < 145 ** 2;
      if (!mesh.visible) continue;
      if (k === 1) {
        mesh.children[0].rotation.y = time * 12;
        for (const [index, line] of mesh.children.entries()) {
          if (!(line instanceof T.Line)) continue;
          const attr = line.geometry.attributes.position;
          for (let i = 0; i < attr.count; i++) {
            const a = i * 1.6 + index * 6.7 + Math.floor(time * 23);
            attr.setXYZ(i, 0.27 * Math.cos(a), 0.28 * Math.sin(1.86 * a), i * 0.39);
          }
          attr.needsUpdate = true;
        }
      } else if (k === 3) {
        const radius = Math.min(18, (0.48 - s.life) * 48);
        mesh.scale.set(radius / 1.16, 1, radius / 1.16);
      }
    }
    pool.forEach((all, k) => {
      for (let i = used[k]; i < all.length; i++) all[i].visible = false;
    });
  };
}
