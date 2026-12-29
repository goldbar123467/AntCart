import * as T from "three";
import { currents, islands } from "../course";
import { mulberry32 } from "../../game/random";
import { ahead, bare, beatStep, corners, lap, line, mouthNear, paint, snug, spot } from "./ground";
import { inStep, type Run } from "./rails";
import type { KitStyle } from "./style";

/** Marks on the road: one see-through mesh, so that shadows and the grain of
 * the surface stay visible under them. Lies just above the asphalt. */
class Wash {
  private readonly position: number[] = [];
  private readonly color: number[] = [];
  private readonly index: number[] = [];
  private point(d: number, lane: number, [r, g, b]: number[], alpha: number) {
    const p = spot(d, lane, 0.105);
    this.position.push(p.x, p.y, p.z);
    this.color.push(r, g, b, alpha);
    return this.position.length / 3 - 1;
  }
  /** Outline given as [metres ahead, metres right] of a spot on the road. */
  shape(d: number, lane: number, outline: [number, number][], hex: number, alpha: number) {
    const dye = new T.Color(hex).toArray() as number[];
    const ring = outline.map(([a, r]) => this.point(d + a, lane + r, dye, alpha));
    for (let j = 1; j + 1 < ring.length; j++) this.index.push(ring[0], ring[j], ring[j + 1]);
  }
  /** Ribbon from a to b that fades at both ends. */
  stroke(a: number, b: number, lane: (d: number) => number, half: number, hex: number, alpha: number) {
    const dye = new T.Color(hex).toArray() as number[],
      n = Math.max(3, Math.ceil((b - a) / 1.8));
    let last: [number, number] | undefined;
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        d = a + (b - a) * u,
        fade = Math.min(1, 4 * u, 4 * (1 - u)),
        x = lane(d);
      const pair: [number, number] = [this.point(d, x - half * fade, dye, alpha * fade), this.point(d, x + half * fade, dye, alpha * fade)];
      if (last) this.index.push(last[0], last[1], pair[1], last[0], pair[1], pair[0]);
      last = pair;
    }
  }
  /** Lamp light on the ground: an even middle, then one soft step to nothing. */
  pool(d: number, lane: number, long: number, wide: number, hex: number, alpha: number) {
    const dye = new T.Color(hex).toArray() as number[],
      n = 18;
    const rings = [
      [0, alpha],
      [0.5, alpha],
      [0.66, alpha * 0.6],
      [1, 0],
    ].map(([k, a]) => Array.from({ length: k ? n : 1 }, (_, j) => this.point(d + Math.cos((j * 2 * Math.PI) / n) * long * k, lane + Math.sin((j * 2 * Math.PI) / n) * wide * k, dye, a)));
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      this.index.push(rings[0][0], rings[1][j], rings[1][k]);
      for (const [low, high] of [
        [rings[1], rings[2]],
        [rings[2], rings[3]],
      ])
        this.index.push(low[j], high[j], high[k], low[j], high[k], low[k]);
    }
  }
  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.color, 4));
    g.setIndex(this.index);
    const mesh = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    mesh.name = "Road wear";
    mesh.userData.reach = 100;
    return mesh;
  }
}

const blob = (random: () => number, long: number, wide: number, n = 9): [number, number][] =>
  Array.from({ length: n }, (_, j) => {
    const a = (j * 2 * Math.PI) / n,
      r = 0.7 + random() * 0.5;
    return [Math.cos(a) * long * r, Math.sin(a) * wide * r];
  });

export function roadWear(style: KitStyle, runs: Run[]) {
  const wash = new Wash(),
    random = mulberry32(911);
  const median = (d: number, lane: number, pad: number) =>
    islands.some((m) => ahead(m.start - 4, d) > 0 && ahead(d, m.end + 4) > 0 && Math.abs(lane - m.lane) < m.half + pad);
  const moving = (d: number) => currents.some((c) => ahead(c.start - 1, d) > 0 && ahead(d, c.end + 1) > 0);
  const inside = (d: number, lane: number, pad: number) =>
    !bare(d) && !moving(d) && !median(d, lane, pad) && lane > paint(d, -1) + pad && lane < paint(d, 1) - pad;

  // Every lantern behind a rail lights its own piece of road.
  if (style.pool !== undefined)
    for (const run of runs) {
      if (run[0] !== "rail" || run[4]) continue;
      for (const [i] of inStep(run, 0)) {
        const d = i * beatStep;
        if (!bare(d) && !mouthNear(d, 2, run[1])) wash.pool(d, paint(d, run[1]) - run[1] * (2.5 - 0.7 * snug(d)), 4.4, 4 - 1.2 * snug(d), style.pool, 0.46 - 0.2 * snug(d));
      }
    }
  // The ants wear a trail along the fast line, footprints left and right.
  for (let d = 24, i = 0; d < lap - 4; d += 1.7, i++) {
    const lane = line(d) + (i % 2 ? 0.55 : -0.55);
    if (inside(d, lane, 0.6)) wash.shape(d, lane, [[0.42, 0], [0.12, 0.17], [-0.4, 0.1], [-0.4, -0.1], [0.12, -0.17]], style.trail, 0.3);
  }
  // Rubber: braking on the way in, a slide through, and one kart that ran wide.
  for (const c of corners) {
    if (c.radius > 62) continue;
    const slide = 0.9 + 26 / c.radius;
    for (const [from, to, drift, dark] of [
      [c.start - 16, c.apex + 6, 0, 0.5],
      [c.start - 4, c.end + 4, slide, 0.42],
      [c.apex - 5, c.end + 15, 1.9 * slide, 0.36],
    ]) {
      const wide = (d: number) => {
        const u = T.MathUtils.clamp((d - from) / (to - from), 0, 1);
        return T.MathUtils.clamp(line(d) - c.way * drift * u * u, paint(d, -1) + 1.4, paint(d, 1) - 1.4);
      };
      if ([from, (from + to) / 2, to].some((d) => bare(d) || moving(d) || median(d, wide(d), 1))) continue;
      for (const s of [-0.62, 0.62]) wash.stroke(from, to, (d) => wide(d) + s, 0.15, 0x0a0719, dark);
    }
  }
  // Something spilled. Most of it where karts leave the corners in a hurry.
  const spots = [...corners.filter((c) => c.radius < 80).map((c) => c.end + 6), ...Array.from({ length: 11 }, (_, i) => ((i + 0.5) * lap) / 11)];
  spots.forEach((d, i) => {
    const e = [paint(d, -1), paint(d, 1)],
      lane = e[0] + 2.2 + random() * (e[1] - e[0] - 4.4);
    if (!inside(d, lane, 1.8) || !inside(d + 4, lane, 1)) return;
    const dye = style.spill[i % style.spill.length],
      size = (1 + random() * 1.1) * (1 - 0.5 * snug(d));
    wash.shape(d, lane, blob(random, size * 2.1, size, 11), dye, 0.55);
    for (let k = 0; k < 6; k++) {
      const [a, r] = [d + size * 2 + random() * 7, lane + (random() - 0.5) * 3.4];
      if (inside(a, r, 0.3)) wash.shape(a, r, blob(random, 0.24 + random() * 0.4, 0.14 + random() * 0.2, 6), dye, 0.55);
    }
  });
  // Cracks, mended with a strip of tape at whatever angle.
  for (let i = 0; i < 9; i++) {
    const d = ((i + 0.2 + random() * 0.6) * lap) / 9,
      e = [paint(d, -1), paint(d, 1)],
      lane = e[0] + 3 + random() * (e[1] - e[0] - 6),
      a = (random() - 0.5) * 1.5;
    if (!inside(d, lane, 2.6) || mouthNear(d, 30)) continue;
    const turned = (points: [number, number][]) => points.map(([x, y]): [number, number] => [x * Math.sin(a) - y * Math.cos(a), x * Math.cos(a) + y * Math.sin(a)]);
    for (const s of [-1, 1])
      for (let k = 0, x = 0; k < 4; k++) {
        const y = s * (0.4 + k * 1.1),
          next = (random() - 0.5) * 1.2;
        wash.shape(d, lane, turned([[x - 0.12, y], [x + 0.12, y], [next + 0.09, y + s * 1.15], [next - 0.09, y + s * 1.15]]), 0x0a0719, 0.55);
        x = next;
      }
    const dye = style.accent[i % 2];
    wash.shape(d, lane, turned([[-2.3, -0.62], [2.3, -0.62], [2.05, -0.2], [2.3, 0.2], [2.05, 0.62], [-2.1, 0.62], [-2.35, 0.2], [-2.1, -0.2]]), dye, 0.86);
    for (const x of [-1.4, -0.5, 0.4, 1.3]) wash.shape(d, lane, turned([[x, -0.62], [x + 0.34, -0.62], [x + 0.62, 0.62], [x + 0.28, 0.62]]), 0xfff6dc, 0.7);
  }
  // Crumbs swept against the edges. They rush by close to the eye.
  for (let d = 2; d < lap; d += 1.9)
    for (const s of [-1, 1]) {
      const lane = paint(d, s) - s * (1.7 + random() ** 2 * 2.4);
      if (random() < 0.4 || bare(d) || moving(d) || mouthNear(d, 6, s) || median(d, lane, 0.4)) continue;
      wash.shape(d + random(), lane, blob(random, 0.1 + random() * 0.18, 0.08 + random() * 0.1, 5), style.trail, 0.5);
    }
  return wash.mesh();
}
