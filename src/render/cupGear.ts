import * as T from "three";
import { cups, type CupId } from "../game/simulation/cups";

type P = [number, number, number];
const ink = 0x100a28,
  edge = 0x42326d,
  paper = 0xfffbe4;
const pink = 0xff187a,
  cyan = 0x12ffff,
  red = 0xff391d,
  gold = 0xffd42b;
const ice = 0x42e6ff,
  frost = 0xeeffff,
  cobalt = 0x2052cf,
  coral = 0xff3544;

// Keep ink, teeth and small warning-red details. Gold is divided into a
// pale glint, warm face, copper fold and a dark violet reflected edge.
const foilInks: Record<number, number> = {
  [pink]: 0xff9415,
  [cyan]: 0xffdd22,
  [red]: 0xffcc18,
  [gold]: 0xff9415,
  [0xe42332]: 0xcf4d0d,
  [0xff7a28]: 0xffef70,
  [0xed5030]: 0xe56311,
  [ice]: 0xffda20,
  [frost]: 0xfff5a1,
  [cobalt]: 0xe76806,
};

// Coordinates in centimetres from the crest centre. Paint the facets directly,
// including the underside. No lighting or additional uniforms on the kart shader.
class Badge {
  constructor(private readonly foil: boolean) {}
  readonly vertices: number[] = [];
  readonly colors: number[] = [];
  readonly indices: number[] = [];
  readonly reel: number[] = [];
  jaw = Infinity;
  fins = Infinity;

  face(color: number, ...points: P[]) {
    const c = new T.Color(this.foil ? (foilInks[color] ?? color) : color);
    const start = this.vertices.length / 3;
    for (const point of points) {
      this.vertices.push(...point);
      this.colors.push(c.r, c.g, c.b);
    }
    for (let j = 2; j < points.length; ++j) this.indices.push(start, start + j - 1, start + j);
  }

  disc(color: number, x: number, y: number, z: number, radius: number, count = 10) {
    const rim: P[] = [];
    for (let i = 0; i < count; ++i) {
      const a = (Math.PI * 2 * i) / count;
      rim.push([x + Math.cos(a) * radius, y + Math.sin(a) * radius, z]);
    }
    this.face(color, ...rim);
  }

  // A pin through the helmet crown with a striped spring.
  pin(y: number, color: number, inset: number, spacing: number) {
    for (const s of [-1, 1]) {
      this.face(ink, [-2.5, y, inset + s * 2], [2.5, y, inset + s * 2], [2.5, -7, s * 2], [-2.5, -7, s * 2]);
      this.face(edge, [s * 2.5, y, inset - 2], [s * 2.5, y, inset + 2], [s * 2.5, -7, 2], [s * 2.5, -7, -2]);
      for (let a = y + 3; a < -12; a += spacing) {
        const z = (point: number) => inset * ((point + 7) / (y + 7)) + s * 2.5;
        this.face(color, [-3, a, z(a)], [3, a + 2, z(a + 2)], [3, a + 5, z(a + 5)], [-3, a + 3, z(a + 3)]);
      }
    }
  }
}

function shark(b: Badge) {
  // The swept dorsal extends through both sides of a crimped folded shell.
  b.face(ink, [-14, 12, 0], [13, 36, -1], [9, 21, 1], [14, 10, 0]);
  for (const d of [-1, 1]) {
    const patch = (color: number, z: number, ...p: [number, number][]) =>
      b.face(color, ...p.map(([x, y]): P => [x, y, z * d]));
    patch(cobalt, 1.4, [-10, 13], [9, 31], [6, 22], [10, 12]);
    patch(ice, 1.7, [-10, 13], [9, 31], [0, 15]);
    patch(coral, 1.9, [-2, 20], [9, 31], [7, 25]);
    patch(ink, 4, [-27, 3], [-21, 13], [0, 20], [21, 13], [27, 3], [21, -10], [0, -16], [-21, -10]);
    patch(0x7d144a, 4.4, [-19, -3], [19, -3], [12, -18], [-12, -18]);
    patch(coral, 4.6, [-12, -13], [0, -9], [12, -13], [0, -20]);
    for (const s of [-1, 1]) {
      const facet = (shade: number, z: number, ...p: [number, number][]) =>
        b.face(shade, ...p.map(([x, y]): P => [s * x, y, z * d]));
      // Broad blue eyebrows over the flipper pawls, interrupted by a danger stripe.
      facet(cobalt, 5, [0, 17], [20, 11], [25, 3], [20, -6], [0, -3]);
      facet(ice, 5.3, [0, 17], [20, 11], [6, -2], [0, -5]);
      facet(frost, 5.6, [0, 17], [12, 13], [0, 9]);
      facet(ink, 5.9, [4, 5], [22, 9], [16, -1], [8, 0]);
      facet(coral, 6.2, [8, 4], [19, 7], [15, 1], [10, 1]);
      facet(frost, 6.4, [11, 4], [14, 5], [12, 2]);
      facet(ink, 6.6, [0, -3], [19, 0], [16, -7], [0, -9]);
      facet(paper, 7, [0, -3], [9, -2], [5, -10]);
      facet(paper, 7, [10, -2], [18, -1], [13, -8]);
    }
  }
  for (const s of [-1, 1]) {
    b.face(ink, [0, 20, 4], [21 * s, 13, 4], [21 * s, 13, -4], [0, 20, -4]);
    b.face(edge, [21 * s, 13, 4], [27 * s, 3, 4], [27 * s, 3, -4], [21 * s, 13, -4]);
    b.face(ink, [21 * s, -10, 4], [27 * s, 3, 4], [27 * s, 3, -4], [21 * s, -10, -4]);
  }
  // The chin opens around the two pins. Both rows of teeth stay legible
  // when viewed from the back of the kart or the front of the garage.
  b.jaw = b.vertices.length;
  for (const d of [-1, 1]) {
    for (const s of [-1, 1]) {
      const cut = (color: number, z: number, ...p: [number, number][]) =>
        b.face(color, ...p.map(([x, y]): P => [x * s, y, z * d]));
      cut(ink, 7.3, [0, -13], [24, -4], [16, -17], [0, -21]);
      cut(ice, 7.6, [0, -16], [21, -7], [14, -16], [0, -19]);
      cut(paper, 7.9, [0, -15], [8, -12], [0, -10]);
      cut(paper, 7.9, [9, -12], [17, -9], [9, -6]);
    }
  }
  b.fins = b.vertices.length;
  for (const s of [-1, 1]) {
    // These two flippers are cut from a single sheet with a raised fold.
    const tip: P = [s * 46, -17, 1],
      root: P = [s * 20, 1, 0];
    b.face(ink, root, [s * 37, 4, 0], tip, [s * 24, -10, 0]);
    for (const d of [-1, 1]) {
      const p = (x: number, y: number, z: number): P => [s * x, y, z * d];
      b.face(ice, p(21, 0, 1), p(36, 2, 1), p(42, -13, 2), p(31, -4, 5));
      b.face(cobalt, p(21, 0, 1), p(31, -4, 5), p(42, -13, 2), p(25, -8, 1));
      b.face(frost, p(32, 1, 3), p(36, 2, 2), p(41, -10, 4));
      b.face(coral, p(36, -6, 5), p(39, -5, 5), p(42, -13, 3));
      // The two-colour weave changes hands before the forked loose end.
      b.face(ink, p(32, 3, 1), p(41, 11, 1), p(56, 3, 0), p(43, 0, 2));
      b.face(coral, p(35, 3, 2), p(41, 9, 2), p(52, 3, 1), p(43, 1, 3));
      b.face(gold, p(39, 2, 4), p(43, 10, 3), p(47, 7, 3));
      b.face(ink, p(40, 0, 1), p(52, -4, 1), p(43, -6, 1));
      b.face(ice, p(41, -1, 2), p(49, -4, 2), p(44, -5, 2));
      b.disc(ink, s * 23, -3, d * 8.2, 5.8, 4);
      b.disc(gold, s * 23, -3, d * 8.5, 3.7, 4);
    }
  }
}

function reaper(b: Badge) {
  // Fold the ragged tips back into space. The cassette spool is the left socket.
  for (const s of [-1, 1]) {
    b.face(ink, [s * 19, 15, -1], [s * 41, 23, 8], [s * 29, 3, 7], [s * 17, -9, 0]);
    b.face(ink, [s * 19, 9, 0], [s * 37, -10, 8], [s * 18, -13, 0]);
    b.face(pink, [s * 20, 9, 1], [s * 38, 18, 9], [s * 30, 8, 8], [s * 18, 5, 2]);
    b.face(pink, [s * 20, 3, 3], [s * 33, -9, 10], [s * 20, -6, 3]);
    b.face(cyan, [s * 24, 3, 4], [s * 33, 8, 8], [s * 22, 1, 4]);
    b.face(pink, [s * 20, 9, -2], [s * 38, 18, 4], [s * 30, 8, 3], [s * 18, 5, -1]);
    b.face(pink, [s * 20, 3, -1], [s * 33, -9, 4], [s * 20, -6, -1]);
    // Keyline the bones under the jaw, behind the enamel.
    b.face(ink, [-24, -17 * s - 1, 1], [-24, -17 * s - 9, 1], [24, 17 * s - 9, 1], [24, 17 * s - 1, 1]);
    b.face(edge, [s * 21, 14, -4], [s * 21, 14, 4], [s * 18, -11, 4], [s * 18, -11, -4]);
    b.face(edge, [s * 21, 14, -4], [s * 21, 14, 4], [0, 20, 4], [0, 20, -4]);
    b.face(edge, [s * 18, -11, 4], [s * 18, -11, -4], [s * 9, -20, -4], [s * 9, -20, 4]);
  }
  b.face(edge, [-9, -20, 4], [-9, -20, -4], [9, -20, -4], [9, -20, 4]);
  for (const d of [-1, 1]) {
    for (const s of [-1, 1]) {
      b.face(
        cyan,
        [-24, -17 * s - 3, d * 2],
        [-24, -17 * s - 7, d * 2],
        [24, 17 * s - 7, d * 2],
        [24, 17 * s - 3, d * 2],
      );
      b.disc(ink, 24 * s, -21, d * 2.5, 5, 6);
      b.disc(cyan, 24 * s, -21, d * 3, 3.5, 6);
    }
    const patch = (color: number, z: number, ...p: [number, number][]) =>
      b.face(color, ...p.map(([x, y]): P => [x, y, z * d]));
    patch(ink, 4, [-21, 14], [0, 20], [21, 14], [18, -11], [9, -20], [-9, -20], [-18, -11]);
    patch(paper, 5, [-17, 9], [-4, 14], [15, 13], [16, -4], [10, -9], [-11, -9], [-17, -4]);
    patch(paper, 5.25, [-9, -6], [9, -6], [7, -15], [-8, -15]);
    patch(pink, 6, [-18, 5], [-17, 12], [0, 18], [18, 13], [17, 9]);
    patch(ink, 6.2, [1, 2], [14, 6], [12, -3], [4, -4]);
    patch(ink, 6, [-3, -9], [0, -5], [3, -9]);
    for (const x of [-4, 2]) patch(ink, 6, [x, -11], [x + 2, -11], [x + 2, -16], [x, -16]);
    b.disc(ink, -8, 0, d * 6.5, 7.4);
    b.disc(cyan, -8, 0, d * 7, 5.7);
    const first = b.vertices.length;
    for (let i = 0; i < 3; ++i) {
      const a = (i * Math.PI * 2) / 3;
      b.disc(ink, -8 + Math.sin(a) * 3, Math.cos(a) * 3, d * 7.5, 1.85, 5);
    }
    for (let i = first; i < b.vertices.length; i += 3) b.reel.push(i);
  }
}

function manta(b: Badge) {
  for (const s of [-1, 1]) {
    // Split tail and a deep pleat under each wing.
    b.face(ink, [0, -5, 0], [s * 15, -26, 5], [s * 2, -20, 2]);
    b.face(gold, [0, -7, 1], [s * 12, -23, 5.5], [s * 4, -18, 3]);
    b.face(ink, [0, 1, 0], [s * 48, 21, 5], [s * 31, -7, 12], [s * 7, -14, 3]);
    b.face(ink, [s * 48, 21, 5], [s * 19, 11, -6], [0, 1, 0]);
    b.face(ink, [0, 20, 10], [s * 17, 4, 6], [s * 17, 4, -6], [0, 20, -10]);
    b.face(0xed5030, [s * 3, 18.5, 8], [s * 15, 7, 5], [s * 15, 7, -5], [s * 3, 18.5, -8]);
    b.face(ink, [0, -17, 9], [s * 17, 4, 6], [s * 17, 4, -6], [0, -17, -9]);
    for (const d of [-1, 1]) {
      const fold = (x: number, y: number, z: number): P => [x * s, y, z + d];
      const tip = fold(44, 18, 5),
        root = fold(1, 1, 0),
        corner = fold(30, -5, 12);
      b.face(paper, root, tip, corner);
      b.face(0xe42332, root, corner, fold(8, -12, 3));
      b.face(gold, root, tip, fold(19, 10, -6));
      b.face(red, fold(25, 3, 9 + d), fold(40, 15, 6 + d), fold(31, -2, 11 + d));
      b.face(ink, [0, 20, d * 10], [s * 17, 4, d * 6], [0, -17, d * 9]);
      b.face(s > 0 ? red : 0xff7a28, [0, 17, d * 12], [s * 14, 4, d * 7], [0, -14, d * 11]);
    }
  }
  for (const d of [-1, 1]) {
    b.disc(ink, 0, 3, d * 12.5, 9, 8);
    b.disc(gold, 0, 3, d * 13, 7.5, 8);
    b.face(paper, [-6, 3, d * 14], [-1, 9, d * 14], [1, 4, d * 14]);
  }
}

// Head-local helmet crown, crest height and clearance ahead of the feelers.
// The lower end of every pin sits at Z = -5 cm inside the crown.
const sockets: Record<string, readonly [number, number, number]> = {
  Pilot: [50, 102, -23],
  BruiserHead: [45, 99, -16],
  RebelHead: [39, 95, -16],
  PhantomHead: [34, 86, -14],
};

const templates = {
  pirate: { draw: reaper, pin: cyan, depth: 0.69 },
  fold: { draw: manta, pin: gold, depth: 0.46 },
  rip: { draw: shark, pin: coral, depth: 0.62 },
} satisfies Record<CupId, { draw: (b: Badge) => void; pin: number; depth: number }>;

/** `head` is the driver's head joint and its live transform in kart space. */
export function makeCupGear(id: CupId, head: { name: string; matrix: T.Matrix4 }, foil = false) {
  const ray = id === "fold";
  const template = templates[id];
  const [crown, height, fore] = sockets[head.name] ?? sockets.Pilot;
  // Reserve enough headroom above the dorsal in the smallest garage view.
  const lift = height - (id === "rip" ? 8 : 0);
  const art = new Badge(foil);
  art.pin(crown - lift, template.pin, -5 - fore, id === "rip" ? 14 : 6);
  const endPin = art.vertices.length;
  template.draw(art);
  // Thin metal plate and folded paper. A deeper central boss hides the
  // opposite wing in the low three-quarter garage camera.
  for (let i = endPin + 2; i < art.vertices.length; i += 3) art.vertices[i] *= template.depth;
  const geometry = new T.BufferGeometry();
  const attr = new T.Float32BufferAttribute(art.vertices, 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", attr);
  geometry.setAttribute("color", new T.Float32BufferAttribute(art.colors, 3));
  geometry.setIndex(art.indices);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  mesh.name = cups.find((cup) => cup.id === id)!.trophy;
  mesh.matrixAutoUpdate = false;
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, lift / 100, fore / 100), 0.8);

  function pose(t: number, pace: number, turn: number, action = 0) {
    // The rigid shader uses the same source joints on its private model tree.
    mesh.matrix.copy(head.matrix);
    mesh.matrixWorldNeedsUpdate = true;
    const phase = Math.sin(6 * t) + pace * Math.sin(16 * t);
    const angle = 0.038 * phase + turn * 0.12;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const v = art.vertices;
    const a = Math.cos(t * 7),
      b = Math.sin(t * 7);
    const snap = action * (0.99 + 0.05 * Math.sin(26 * t));
    const liftFin = Math.sin(snap * 0.92),
      swingFin = Math.cos(snap * 0.92);
    for (let i = 0; i < v.length; i += 3) {
      let x = v[i],
        y = v[i + 1];
      if (i >= art.fins) {
        const side = Math.sign(x),
          dx = Math.abs(x) - 23,
          dy = y + 3;
        x = side * (23 + dx * swingFin - dy * liftFin);
        y = dx * liftFin + dy * swingFin - 3;
      } else if (i >= art.jaw) {
        y -= snap * 8 * (1 - Math.abs(x) / 24);
      } else if (id === "rip" && i < endPin) {
        // Compress the striped shaft under the jaw so it cannot show
        // through the centre of the throat when the mouth opens.
        const alongPin = (y + lift - crown) / (lift - crown - 7);
        y -= alongPin * (11 + snap * 8);
      }
      const hinge = Math.max(0, y + lift - crown);
      const tip = Math.max(0, Math.abs(x) - (ray ? 15 : id === "rip" ? 31 : 22));
      attr.array[i] = (x * c - hinge * s) * 0.01;
      attr.array[i + 1] = (lift + y + hinge * (c - 1) + x * s + tip * phase * 0.13) * 0.01;
      attr.array[i + 2] = (fore + v[i + 2] + tip * phase * 0.08) * 0.01;
    }
    for (let j = 0; j < art.reel.length; ++j) {
      const i = art.reel[j];
      const x = v[i] + 8,
        y = v[i + 1];
      const dx = x * a - y * b - x,
        dy = x * b + y * a - y;
      attr.array[i] += (dx * c - dy * s) * 0.01;
      attr.array[i + 1] += (dx * s + dy * c) * 0.01;
    }
    attr.needsUpdate = true;
  }
  return {
    id,
    foil,
    mesh,
    pose,
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
