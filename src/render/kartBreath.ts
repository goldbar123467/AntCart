import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// The two small things that make a standing kart look switched on: smoke from
// the pipe, and the light a player may bolt under the floor.

export interface Puffs {
  joints: T.Group[];
  pose(dt: number, speed: number, rev: number): void;
}

const gone = 1e-3;
/** Two cel shaded balls of smoke on joints of their own. They are merged into the
 * racer, so they cost no draw call, and shrink to nothing as soon as it drives. */
export function tailPuffs(pipe: T.Vector3): Puffs {
  // Three balls in a heap read as smoke. One alone reads as table tennis.
  const ball = mergeGeometries(
    [[0, 0, 0, 0.072], [0.062, -0.022, 0.02, 0.05], [-0.05, -0.03, 0.03, 0.046]].map(([x, y, z, r]) =>
      new T.SphereGeometry(r, 11, 7).translate(x, y, z),
    ),
  );
  const count = ball.attributes.position.count;
  const smoke = new T.Mesh(ball, new T.MeshStandardMaterial({ color: 0xe9e2ff, name: "Puff" }));
  // The ink line is the same ball turned inside out. See Contour in toon.ts.
  const back = ball.clone();
  const index = back.index!.array as Uint16Array;
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  back.setAttribute("color", new T.BufferAttribute(new Uint8Array(count * 3).fill(110), 3, true));
  const line = new T.Mesh(back, new T.MeshStandardMaterial({ name: "Contour" }));
  let clock = 0;
  const joints = [0, 1].map((i) => {
    const joint = new T.Group();
    joint.name = "Puff" + i;
    joint.add(smoke.clone(), line.clone());
    joint.position.set(0, pipe.y + 0.05, pipe.z - 0.75);
    joint.scale.setScalar(gone);
    return joint;
  });
  let calm = 0;
  return {
    joints,
    pose(dt, speed, rev) {
      calm = T.MathUtils.damp(calm, Math.abs(speed) < 2 ? 1 : 0, 6, dt);
      clock += dt * (0.85 + 1.5 * rev);
      joints.forEach((joint, i) => {
        const beat = clock + i * 0.5,
          age = beat % 1;
        // Out fast, up slowly, and it pops small instead of fading.
        const out = 1 - (1 - age) ** 3,
          size = Math.min(1, age * 5) * Math.min(1, (1 - age) * 3.2);
        const side = Math.sin(Math.floor(beat) * 2.4 + i) * 0.09;
        const scale = calm * size * (0.5 + 0.55 * age) * (1 + 0.5 * rev);
        // The ink line has a width of its own and would stay behind as a dot. So
        // a ball that is gone waits inside the body.
        if (scale < 0.06) {
          joint.position.set(0, pipe.y + 0.05, pipe.z - 0.75);
          joint.scale.setScalar(gone);
          return;
        }
        joint.position.set(pipe.x + side * out, pipe.y + 0.05 + 0.3 * age, pipe.z + 0.06 + 0.42 * out);
        joint.scale.setScalar(scale);
      });
    },
  };
}

/** Light on the road under the floor: a bright tube around the tub, one clean
 * step, and a short soft edge. Painted into the corners, so it needs no texture. */
export function neonUnder(hex: string): T.Mesh {
  const around = 56;
  // Radius of each ring and how much light it carries.
  const rings = [
    [0, 0.16],
    [0.6, 0.3],
    [0.66, 0.34],
    [0.68, 1],
    [0.735, 1],
    [0.755, 0.42],
    [0.87, 0.3],
    [1, 0],
  ] as const;
  const paint = new T.Color(hex);
  const position: number[] = [],
    color: number[] = [],
    index: number[] = [];
  rings.forEach(([r, light], ring) => {
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      // A rounded box follows the kart better than an ellipse.
      const box = (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4) ** -0.25;
      position.push(Math.cos(a) * r * box * 1.32, 0, Math.sin(a) * r * box * 1.72);
      color.push(paint.r * light, paint.g * light, paint.b * light);
      if (ring && i < around) {
        const b = ring * (around + 1) + i,
          c = b - around - 1;
        index.push(c, b + 1, b, c, c + 1, b + 1);
      }
    }
  });
  const geometry = new T.BufferGeometry()
    .setAttribute("position", new T.Float32BufferAttribute(position, 3))
    .setAttribute("color", new T.Float32BufferAttribute(color, 3))
    .setIndex(index);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false,
      side: T.DoubleSide,
    }),
  );
  mesh.name = "Underglow";
  mesh.position.set(0, 0.03, -0.05);
  mesh.userData.glow = hex;
  return mesh;
}
