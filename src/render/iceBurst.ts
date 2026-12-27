import * as T from "three";
import { surgeLife, surgeSpeed, type ShaveRun } from "../game/simulation/shaveRun";
import { curve, laneHeight, laneTilt, routeLength } from "./course";

// One faceted curling sheet with a broken, syrup-stained lip. Local X spans
// the real hit width. The middle stays low to keep the next corner visible.
export function shaveGeometry() {
  const vertices: number[] = [],
    colors: number[] = [];
  const ink = new T.Color(0x141431),
    berry = new T.Color(0xff146c);
  const white = new T.Color(0xffffee),
    blue = new T.Color(0x047cdc),
    cyan = new T.Color(0x60faff);
  type P = [number, number, number];
  function tri(color: T.Color, a: P, b: P, c: P) {
    vertices.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  function strip(a: P, b: P, c: P, d: P, color: T.Color, accent = color) {
    tri(color, a, b, c);
    tri(accent, c, d, a);
  }
  for (const side of [-1, 1]) {
    const line = (i: number): P[] => {
      const u = i / 14,
        x = side * u,
        z = 1.1 * u * u;
      const chip = Math.abs(Math.sin(6.81 * i + 0.33 * side * i));
      const h = 0.41 + u * 0.52 + chip * (0.37 + u * 0.81);
      const lip = x * (0.78 + 0.22 * u) - 0.03 * side * chip * u;
      return [
        [x, -0.46, z + 0.78],
        [x, 0.19, z + 0.69],
        [x, 0.42 * h, z + 0.23],
        [x, (0.48 + 0.2 * chip) * h, z],
        [lip, 0.83 * h, z + 0.11],
        [lip, h, z + 0.27],
        [lip, h + 0.075, z + 0.23],
        [x, 0.12, z - 0.9],
      ];
    };
    for (let i = 0; i < 14; i++) {
      const a = line(i),
        b = line(i + 1);
      strip(a[0], b[0], b[1], a[1], blue);
      strip(a[1], b[1], b[2], a[2], blue, i % 3 ? cyan : white);
      strip(a[2], b[2], b[3], a[3], cyan, i % 2 ? blue : white);
      strip(a[3], b[3], b[4], a[4], i % 3 ? berry : cyan, berry);
      strip(a[4], b[4], b[5], a[5], white);
      strip(a[5], b[5], b[6], a[6], ink);
      strip(a[6], b[6], b[7], a[7], blue);
      if (i % 2) {
        const x = a[6][0],
          y = a[6][1] + 0.24,
          z = a[6][2];
        const left: P = [x - 0.029, y + 0.08, z],
          right: P = [x + 0.036, y + 0.08, z];
        tri(i % 3 ? white : berry, left, right, [x + 0.02 * side, y + 0.42, z + 0.2]);
        tri(cyan, right, left, [x - 0.01 * side, y - 0.08, z]);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return geometry;
}

export function installShavings(scene: T.Scene, run: ShaveRun) {
  const mesh = new T.Mesh(
    shaveGeometry(),
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
  mesh.name = "Slush front";
  mesh.visible = false;
  scene.add(mesh);
  const length = routeLength(),
    a = new T.Vector3(),
    b = new T.Vector3();
  const pos = mesh.geometry.getAttribute("position") as T.BufferAttribute;
  const shape = pos.array.slice();
  pos.setUsage(T.DynamicDrawUsage);
  mesh.geometry.computeBoundingSphere();
  mesh.geometry.boundingSphere!.radius += 1.3;
  return (time: number) => {
    const w = run.wave;
    mesh.visible = w.life > 0;
    if (!mesh.visible) return;
    const t = ((w.distance - surgeSpeed * w.lag) % length) / length;
    curve.getPointAt(t, mesh.position);
    curve
      .getPointAt(t + 0.0006, b)
      .sub(curve.getPointAt(t - 0.0006, a))
      .setY(0)
      .normalize();
    mesh.position.x -= w.lane * b.z;
    mesh.position.z += w.lane * b.x;
    mesh.position.y = laneHeight(t, w.lane) + 0.1;
    const slope = Math.atan2(laneHeight(t + 0.001, w.lane) - laneHeight(t - 0.001, w.lane), length * 0.002);
    mesh.rotation.set(slope, Math.atan2(-b.x, -b.z), laneTilt(t, w.lane), "YXZ");
    const h = Math.min(1, (surgeLife - w.life) * 9, w.life * 7);
    // The pressure ridge ripples outward. Keep its foot in the ice.
    const phase = time * 17;
    for (let j = 0; j < shape.length; j += 3) {
      const u = shape[j],
        y = shape[j + 1],
        crest = Math.max(0, y - 0.18);
      const ripple = Math.sin(phase - 12 * Math.abs(u) + 2 * y);
      pos.setXYZ(j / 3, u, y + crest * ripple * 0.19, shape[j + 2] + ripple * crest * 0.14);
    }
    pos.needsUpdate = true;
    mesh.scale.set(w.width, h, 1);
  };
}
