import * as T from "three";
import type { StartClock } from "../game/startClock";
import { curve, edges, laneHeight, routeLength } from "./course";

// The soup that boiled over: a crest that fills the street from house to house
// and a long shallow film behind it. The simulation says where its front is,
// this only draws it.

const across = 9,
  back = 22,
  reach = 46;
/** Height of the soup this many metres behind its front. */
const swell = (m: number) => (m < 0 ? 0 : m < 3.2 ? 2.5 * Math.sin((m / 3.2) * 1.75) : Math.max(0.16, 2.46 * Math.exp(-(m - 3.2) / 4.6)));

export function soupWave(scene: T.Scene, calm: boolean) {
  const rows = back + 1,
    count = rows * across;
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
    ink = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  const index: number[] = [];
  for (let i = 0; i < back; i++)
    for (let j = 0; j + 1 < across; j++) {
      const a = i * across + j;
      index.push(a, a + across, a + 1, a + 1, a + across, a + across + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", pos);
  g.setAttribute("color", ink);
  g.setIndex(index);
  const mat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide });
  mat.userData.awake = true;
  const mesh = new T.Mesh(g, mat);
  mesh.name = "Soup";
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData.passable = true;
  scene.add(mesh);
  const length = routeLength();
  const [broth, deep, foam, noodle] = [0xffa92e, 0xd86a12, 0xfff3cf, 0xffe28a].map((c) => new T.Color(c));
  const p = new T.Vector3(),
    n = new T.Vector3(),
    c = new T.Color();
  /** Metres behind the front of each row, close together in the crest. */
  const rowsAt = Array.from({ length: rows }, (_, i) => (i / back) ** 1.9 * reach);
  return (soup: StartClock["soup"], time: number) => {
    mesh.visible = soup.on;
    if (!soup.on) return;
    let k = 0;
    for (const m of rowsAt) {
      const d = soup.front - m,
        t = T.MathUtils.euclideanModulo(d / length, 1),
        { left, right } = edges(t);
      curve.getPointAt(t, p);
      curve.getTangentAt(t, n);
      for (let j = 0; j < across; j++) {
        const u = j / (across - 1),
          lane = -left - 0.5 + (left + right + 1) * u;
        // Tongues run ahead of it, higher along the houses.
        const lick = calm ? 0 : 0.5 * Math.sin(time * 6 + j * 1.9) + 0.35 * Math.sin(time * 9.7 + j * 3.1);
        const h = swell(m + lick) * (0.86 + 0.28 * Math.abs(2 * u - 1)) + (calm ? 0 : 0.05 * Math.sin(time * 5 + d * 0.7 + j));
        const lean = m < 3.2 ? lick * 0.6 : 0;
        pos.setXYZ(k, p.x - n.z * lane + n.x * lean, laneHeight(t, lane) + 0.1 + h, p.z + n.x * lane + n.z * lean);
        const bubble = Math.sin(d * 2.1 + j * 4.7) + Math.sin(d * 0.9 - j * 2.3 + time * 2);
        if (m < 0.5 || (m > 2 && m < 4.6)) c.copy(foam);
        else if (m < 2) c.copy(deep);
        else c.copy(bubble > 1.35 ? noodle : bubble < -1.2 ? deep : broth);
        ink.setXYZ(k++, c.r, c.g, c.b);
      }
    }
    pos.needsUpdate = ink.needsUpdate = true;
  };
}
