import * as T from "three";

/** How a face takes light. "rail" ignores the compass, so that a barrier keeps
 * its value round a bend. "sun" shades from the same side as the scenery. */
export type Tone = "rail" | "sun" | "lit";
const SUN = new T.Vector3(-0.45, 0.8, -0.4).normalize();
// Paint times k plus a little sky, for tops, sides and undersides.
const TONES = [
  [1, 0, 0, 0],
  [0.72, 0.0072, 0.0057, 0.0225],
  [0.46, 0.0022, 0.0015, 0.012],
];

/** Collects flat-coloured solids into one indexed geometry. Colours are final:
 * the material is unlit and everything merges into the road's single draw. */
export class Mold {
  private readonly position: number[] = [];
  private readonly color: number[] = [];
  private readonly index: number[] = [];
  private readonly dyes = new Map<number, number[]>();
  private readonly u = new T.Vector3();
  private readonly v = new T.Vector3();

  private shade(hex: number, level: number) {
    const key = hex * 4 + level;
    let rgb = this.dyes.get(key);
    if (!rgb) {
      const c = new T.Color(hex).toArray() as number[],
        [k, ...sky] = TONES[level];
      this.dyes.set(key, (rgb = c.map((x, i) => x * k + sky[i] * (1 - x * k))));
    }
    return rgb;
  }
  private level(a: T.Vector3, b: T.Vector3, c: T.Vector3, tone: Tone) {
    if (tone === "lit") return 0;
    const n = this.u.subVectors(b, a).cross(this.v.subVectors(c, a)).normalize();
    if (tone === "rail") return n.y > 0.5 ? 0 : n.y > -0.5 ? 1 : 2;
    const light = n.dot(SUN);
    return light > 0.18 ? 0 : light > -0.4 ? 1 : 2;
  }
  /** Corners run counter-clockwise seen from outside. */
  quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, hex: number, tone: Tone = "sun") {
    // A quad may close to a triangle. Judge its slope by its longer diagonal.
    const flat = a.distanceToSquared(b) < 1e-8;
    const rgb = this.shade(hex, flat ? this.level(a, c, d, tone) : this.level(a, b, c, tone));
    const at = this.position.length / 3;
    for (const p of [a, b, c, d]) {
      this.position.push(p.x, p.y, p.z);
      this.color.push(rgb[0], rgb[1], rgb[2]);
    }
    this.index.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  /** Turn a profile of [radius, height, dye of the band above it] about the
   * local Y axis. This one shape makes cans, spools, buckets, rolls and caps. */
  lathe(m: T.Matrix4, profile: readonly (readonly [r: number, y: number, dye?: number])[], sides = 10, tone: Tone = "sun", lit?: number) {
    // What stands there at half its size needs no more than six sides.
    const size = m.getMaxScaleOnAxis();
    if (size < 0.8) sides = Math.min(sides, Math.max(6, Math.round(sides * size)));
    const ring = (r: number, y: number) =>
      Array.from({ length: sides }, (_, j) => {
        const a = (2 * Math.PI * (j + 0.5)) / sides;
        return new T.Vector3(r * Math.sin(a), y, r * Math.cos(a)).applyMatrix4(m);
      });
    let low = ring(profile[0][0], profile[0][1]);
    for (let i = 1; i < profile.length; i++) {
      const [r, y] = profile[i],
        dye = profile[i - 1][2],
        high = ring(r, y);
      if (dye !== undefined)
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides;
          this.quad(low[j], low[k], high[k], high[j], dye, dye === lit ? "lit" : tone);
        }
      low = high;
    }
  }
  box(m: T.Matrix4, x: number, y: number, z: number, w: number, h: number, d: number, hex: number, tone: Tone = "sun") {
    const p = [-1, 1].flatMap((k) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => new T.Vector3(x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2).applyMatrix4(m)),
    );
    for (const [a, b, c, e] of [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3]]) this.quad(p[a], p[b], p[c], p[e], hex, tone);
  }
  /** A straight round stick between two points. `dye` may change per facet. */
  stick(a: T.Vector3, b: T.Vector3, r0: number, r1: number, sides: number, dye: number | ((j: number) => number), tone: Tone = "sun") {
    const along = b.clone().sub(a).normalize();
    const u = new T.Vector3(0, 1, 0).cross(along);
    if (u.lengthSq() < 0.01) u.set(1, 0, 0);
    u.normalize();
    const v = along.clone().cross(u);
    const ring = (c: T.Vector3, r: number) =>
      Array.from({ length: sides }, (_, j) => {
        const t = (2 * Math.PI * j) / sides;
        return c.clone().addScaledVector(u, r * Math.cos(t)).addScaledVector(v, r * Math.sin(t));
      });
    const p = ring(a, r0),
      q = ring(b, r1);
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      this.quad(p[j], p[k], q[k], q[j], typeof dye === "number" ? dye : dye(j), tone);
    }
  }
  /** A flat outline of points, fanned from its middle. */
  plate(points: T.Vector3[], hex: number, tone: Tone = "lit") {
    const mid = points.reduce((s, p) => s.add(p), new T.Vector3()).divideScalar(points.length);
    for (let i = 0; i < points.length; i += 2)
      this.quad(mid, points[i], points[(i + 1) % points.length], points[(i + 2) % points.length], hex, tone);
  }
  get empty() {
    return !this.index.length;
  }
  get triangles() {
    return this.index.length / 3;
  }
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.color, 3));
    g.setIndex(this.index);
    return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }));
  }
}
