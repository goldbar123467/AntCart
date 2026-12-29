import * as T from "three";
import { curve, rings, routeLength } from "./course";

// Road GLBs group vertices by dye. The only solids inside each air gap's
// trigger envelope are the ring, its rim and its fins. Separate them once
// so the camera can pass the hoop without clipping the kart or nearby AI.
export function flightHoops(road: T.Group) {
  const points = rings.map((r) => {
    const t = r.distance / routeLength(),
      p = curve.getPointAt(t),
      f = curve.getTangentAt(t);
    return new T.Vector3(p.x - r.lane * f.z, r.height, p.z + r.lane * f.x);
  });
  const ways = rings.map((r) => curve.getTangentAt(r.distance / routeLength()));
  // Between houses girders and columns stand close to a ring. Only triangles
  // that lie in its plane with all three corners belong to it.
  const partOf = (j: number, p: T.Vector3) =>
    p.distanceToSquared(points[j]) < 81 &&
    Math.abs((p.x - points[j].x) * ways[j].x + (p.z - points[j].z) * ways[j].z) < 2.5;
  const groups = points.map(() => ({ pos: [] as number[], rgb: [] as number[] }));
  const p = new T.Vector3(),
    color = new T.Vector3();
  for (const name of ["Girders", "Road markings and barriers"]) {
    const mesh = road.getObjectByName(name);
    if (!(mesh instanceof T.Mesh)) continue;
    const g = mesh.geometry as T.BufferGeometry;
    const idx = g.index!;
    const position = g.getAttribute("position");
    const colors = g.getAttribute("color");
    let kept = 0;
    for (let i = 0; i < idx.count; i += 3) {
      const slot = points.findIndex((_, j) => [0, 1, 2].every((k) => partOf(j, p.fromBufferAttribute(position, idx.getX(i + k)))));
      if (slot < 0) {
        for (let k = 0; k < 3; k++) idx.setX(kept++, idx.getX(i + k));
        continue;
      }
      const pack = groups[slot];
      for (let k = 0; k < 3; k++) {
        const vertex = idx.getX(i + k);
        p.fromBufferAttribute(position, vertex);
        color.fromBufferAttribute(colors, vertex);
        pack.pos.push(p.x, p.y, p.z);
        pack.rgb.push(color.x, color.y, color.z);
      }
    }
    if (kept < idx.count) g.setIndex(new T.BufferAttribute(idx.array.slice(0, kept), 1));
  }
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, toneMapped: false });
  const hoops = groups.map(({ pos, rgb }, i) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    const mesh = new T.Mesh(g, material);
    mesh.name = "Updraft " + i;
    road.add(mesh);
    return mesh;
  });
  return (distance: number) => {
    for (let i = 0; i < hoops.length; i++) {
      const delta = distance - rings[i].distance;
      // Restore well after the camera passes to prepare for the next lap.
      hoops[i].visible = delta < 0 || delta > 20;
    }
  };
}
