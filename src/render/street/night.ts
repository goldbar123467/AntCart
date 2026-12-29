import * as T from "three";
import { mulberry32 } from "../../game/random";
import { startClock } from "../../game/startClock";
import { clearance, curve, edges, flight, forks, gaps, laneHeight, routeLength, verge, water } from "../course";
import { luckyCats, type Seat } from "./cats";
import { districts, townPlan, type District, type DistrictName, type Town } from "./district";
import { crowd, type Stand } from "./crowd";
import { floorHeight, planStreet, type Corner, type Lot, type Quarter, type StreetPlan, type Wishes } from "./plan";
import { columnNames, PAIR, paintStreet, shopNames, type Tile } from "./sheet";
import { paintShows, showNames } from "./shows";

// The street race at night, in full colour, along any road. plan.ts says where
// a house stands, sheet.ts has painted what it wears, and this file puts it on.
// Everything ends up in one mesh with one material. What blinks and sings does
// so in the shader, on the beat of the song.

type RGB = readonly [number, number, number];
type P3 = [number, number, number];
type Cut = [left: number, right: number, bottom: number, top: number];
const rgb = (hex: number): RGB => new T.Color(hex).toArray() as unknown as RGB;
const times = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
const mix = (a: RGB, b: RGB, u: number): RGB => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const WHITE: RGB = [1, 1, 1],
  INK = rgb(0x15112b);

/** What a surface does in time with the music: change to the picture beside it,
 * or go dim every other beat. `phase` 0.5 answers the ones with 0. */
interface Beat {
  pair?: boolean;
  dim?: number;
  phase?: number;
}

/** One part of town, and the front its best house wears. */
interface Theme extends District {
  name: DistrictName;
  star: "ramen" | "lanterns" | "karaoke" | "pharmacy" | "cats" | "capsule" | "pachinko";
}
const fronts: Record<DistrictName, Theme["star"]> = {
  ramen: "ramen", karaoke: "karaoke", pharmacy: "pharmacy", cats: "cats", sake: "lanterns", capsule: "capsule", pachinko: "pachinko",
  plaza: "karaoke", park: "capsule", roof: "ramen",
};
const themeOf = (name: DistrictName): Theme => ({ ...districts[name], name, star: fronts[name] });
/** Under water everything goes on, only bluer. */
const drowned: Theme = { ...themeOf("karaoke"), light: 0x3fd6e8, shops: ["karaoke", "ramen", "arcade", "cats", "radio", "laundry", "pachinko"], signs: ["bath", "sushi", "karaoke"] };
/** The light that falls out of each shop, and off each sign. */
const glow: Record<string, number> = {
  ramen: 0xff9a45, izakaya: 0xff7a3a, pachinko: 0xffb060, karaoke: 0xff62b0, pharmacy: 0x7dffb8, cats: 0xffc24a,
  capsule: 0x7da8ff, radio: 0x58e0d8, mart: 0xe6ecff, shutter: 0x8f7fd0, laundry: 0xa6e4ff, arcade: 0xb27bff,
};
/** White rooms would outshine the road. */
const strength: Record<string, number> = { pharmacy: 0.62, mart: 0.66, laundry: 0.6, capsule: 0.74, radio: 0.8, shutter: 0.5 };
const signLight: Record<string, number> = {
  karaoke: 0xff2f8e, ramen: 0xff4a34, izakaya: 0xffb27a, pharmacy: 0x2cf08a, cats: 0xffc53a, capsule: 0x3f7dff, pachinko: 0xffdf3a,
  coffee: 0xffa85a, bath: 0x38cfff, skewers: 0xff7a2a, shoes: 0xa45cff, diner: 0x38efff, sushi: 0xa9c4ff, arcade: 0x7affc0,
};
const paints: [wall: string, color: number][] = [
  ["brick", 0xc4553c], ["tile", 0x9fd8d0], ["plaster", 0xe8b878], ["concrete", 0xa9a4c4], ["metal", 0x6f9fc4], ["wood", 0xc98a5a],
  ["brick", 0x8f4a6a], ["tile", 0xf0dcc4], ["plaster", 0xd98a8a], ["tile", 0x6f8fd8], ["concrete", 0xc9a9a0], ["metal", 0xb0785f],
];
const trims = [0xf2d9a8, 0x3b3260, 0xb8443f, 0x2f6f78, 0x57406f, 0xd9d2e8];

class Sheet {
  readonly position: number[] = [];
  readonly uv: number[] = [];
  readonly color: number[] = [];
  readonly beat: number[] = [];
  readonly index: number[] = [];
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    // Sixteen bits: eight would show steps in the dark.
    g.setAttribute("color", new T.BufferAttribute(Uint16Array.from(this.color, (x) => Math.round(x * 65535)), 3, true));
    g.setAttribute("beat", new T.Float32BufferAttribute(this.beat, 3));
    g.setIndex(this.index);
    return g;
  }
}
/** Collects textured, lit quads: the houses, and the small things on them that
 * nobody misses from afar. */
class Skin {
  readonly houses = new Sheet();
  readonly small = new Sheet();
  /** Where new quads go. */
  into = this.houses;
  constructor(
    readonly tiles: Map<string, Tile>,
    /** How far to the right the second picture of a pair lies. */
    readonly pair = PAIR,
  ) {}
  /** Corners run counter-clockwise from the lower left, seen from outside.
   * `cut` picks a part of the tile. */
  quad(corners: P3[], tile: string, colors: RGB[] | RGB, beat?: Beat, cut: Cut = [0, 1, 0, 1]) {
    const { position, uv, color, beat: pulse, index } = this.into,
      at = position.length / 3,
      t = this.tiles.get(tile);
    if (!t) throw new Error(`The street's sheet has no "${tile}"`);
    const u = [cut[0], cut[1], cut[1], cut[0]],
      v = [cut[2], cut[2], cut[3], cut[3]];
    for (let i = 0; i < 4; i++) {
      const c = (Array.isArray(colors[0]) ? colors[i] : colors) as RGB;
      position.push(...corners[i]);
      uv.push(t.u + t.w * u[i], t.v + t.h * v[i]);
      color.push(Math.min(1, c[0]), Math.min(1, c[1]), Math.min(1, c[2]));
      pulse.push(beat?.pair ? this.pair : 0, beat?.dim ?? 0, beat?.phase ?? 0);
    }
    index.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
}

/** Soft light, added to the picture: round signs, and on the road. */
class Glow {
  private readonly position: number[] = [];
  private readonly color: number[] = [];
  private readonly index: number[] = [];
  private point(p: P3, c: RGB) {
    this.position.push(...p);
    this.color.push(...c);
    return this.position.length / 3 - 1;
  }
  /** A disc around `at`, spanned by two half axes, that fades to its rim. */
  disc(at: P3, a: P3, b: P3, color: RGB, sides = 8) {
    const mid = this.point(at, color);
    const ring = (k: number, c: RGB) =>
      Array.from({ length: sides }, (_, i) => {
        const [x, y] = [Math.cos((i * 2 * Math.PI) / sides) * k, Math.sin((i * 2 * Math.PI) / sides) * k];
        return this.point([at[0] + a[0] * x + b[0] * y, at[1] + a[1] * x + b[1] * y, at[2] + a[2] * x + b[2] * y], c);
      });
    const [inner, outer] = [ring(0.45, times(color, 0.32)), ring(1, [0, 0, 0])];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.index.push(mid, inner[i], inner[j], inner[i], outer[i], outer[j], inner[i], outer[j], inner[j]);
    }
  }
  strip(rows: { p: P3; c: RGB }[][]) {
    const ids = rows.map((row) => row.map(({ p, c }) => this.point(p, c)));
    for (let i = 1; i < ids.length; i++)
      for (let j = 1; j < ids[i].length; j++) {
        const [a, b, c, d] = [ids[i - 1][j - 1], ids[i - 1][j], ids[i][j], ids[i][j - 1]];
        this.index.push(a, b, c, a, c, d);
      }
  }
  mesh(name: string) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.color, 3));
    g.setIndex(this.index);
    const m = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      forceSinglePass: true,
      toneMapped: false,
    });
    // Added light must fade out in the haze, not turn into haze itself.
    m.onBeforeCompile = (prog) => {
      prog.fragmentShader = prog.fragmentShader.replace("#include <fog_fragment>", "gl_FragColor.rgb *= 1. - smoothstep(30., 170., vFogDepth);");
    };
    const mesh = new T.Mesh(g, m);
    mesh.name = name;
    mesh.renderOrder = 4;
    return mesh;
  }
}

/** The front of a house from left to right, as somebody in the road sees it. */
class Front {
  readonly points: { x: number; z: number; nx: number; nz: number; s: number; dy: number }[];
  readonly wide: number;
  /** With `sloped` heights follow the line instead of staying level. */
  constructor(readonly lot: Lot, sloped = false) {
    let s = 0;
    const list = lot.side < 0 ? lot.front : [...lot.front].reverse();
    this.points = list.map((p, i) => {
      if (i) s += Math.hypot(p.x - list[i - 1].x, p.z - list[i - 1].z);
      return { x: p.x, z: p.z, nx: -p.outX, nz: -p.outZ, s, dy: sloped ? p.street - lot.street : 0 };
    });
    this.wide = s;
  }
  at(s: number) {
    const p = this.points;
    let i = 1;
    while (i < p.length - 1 && p[i].s < s) i++;
    const [a, b] = [p[i - 1], p[i]],
      u = (s - a.s) / (b.s - a.s || 1);
    const [nx, nz] = [a.nx + (b.nx - a.nx) * u, a.nz + (b.nz - a.nz) * u],
      n = Math.hypot(nx, nz) || 1;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, nx: nx / n, nz: nz / n, dy: a.dy + (b.dy - a.dy) * u };
  }
  /** A point `o` metres in front of the wall. */
  p(s: number, y: number, o = 0): P3 {
    const a = this.at(s);
    return [a.x + a.nx * o, y + a.dy, a.z + a.nz * o];
  }
  /** The stations between s0 and s1 where the front bends. */
  cuts(s0: number, s1: number) {
    return [s0, ...this.points.map((p) => p.s).filter((s) => s > s0 + 0.05 && s < s1 - 0.05), s1];
  }
}

class House {
  readonly front: Front;
  readonly random: () => number;
  readonly street: number;
  readonly top: number;
  /** Metres from the front to the back, where it is thinnest. */
  readonly deep: number;
  constructor(
    readonly skin: Skin,
    readonly halo: Glow,
    readonly seats: Seat[],
    readonly lot: Lot,
    /** The light of the shops and the corner on this wall. */
    readonly light: RGB,
    /** What the water leaves of a colour. */
    readonly wash: RGB = WHITE,
    sloped = false,
  ) {
    this.front = new Front(lot, sloped);
    this.random = mulberry32(lot.seed);
    this.street = lot.street;
    this.deep = Math.min(...lot.front.map((p) => Math.hypot(p.backX - p.x, p.backZ - p.z)));
    this.top = lot.street + lot.floors * floorHeight + 0.2 + (lot.seed % 7) * 0.1;
  }
  /** Whether something this tall may stand on the roof. Often a road or a view
   * passes above. */
  above(high: number) {
    return this.top + high < this.lot.ceiling;
  }
  /** Whatever this builds is gone from afar. */
  small(build: () => void) {
    const { into } = this.skin;
    this.skin.into = this.skin.small;
    build();
    this.skin.into = into;
  }
  pick<X>(list: X[]) {
    return list[Math.floor(this.random() * list.length)];
  }
  /** Paint under a violet night sky, lit from below by the street. */
  shade(paint: RGB, y: number, nx: number, nz: number, k = 1): RGB {
    const low = Math.exp(-Math.max(0, y - this.street) / 5) * 0.72,
      face = (0.8 + 0.3 * (nx * 0.8 + nz * 0.6)) * k,
      { light } = this;
    return [
      paint[0] * face * (0.08 + light[0] * low),
      paint[1] * face * (0.062 + light[1] * low),
      paint[2] * (face * (0.17 + light[2] * low) + 0.02),
    ];
  }
  /** Lay a tile on the front, from s0 to s1 and y0 to y1. `o` is how far it
   * stands out, at the bottom and at the top. Without `paint` it shines. */
  band(s0: number, s1: number, y0: number, y1: number, o: number | [number, number], tile: string, paint: RGB | null, beat?: Beat, cut: Cut = [0, 1, 0, 1], k = 1) {
    const [low, high] = typeof o === "number" ? [o, o] : o,
      s = this.front.cuts(s0, s1);
    for (let i = 1; i < s.length; i++) {
      const [a, b] = [s[i - 1], s[i]],
        u = (x: number) => cut[0] + ((cut[1] - cut[0]) * (x - s0)) / (s1 - s0);
      const [m, n] = [this.front.at(a), this.front.at(b)];
      const color = (p: typeof m, y: number): RGB => (paint ? this.shade(paint, y, p.nx, p.nz, k) : times(this.wash, k));
      this.skin.quad(
        [this.front.p(a, y0, low), this.front.p(b, y0, low), this.front.p(b, y1, high), this.front.p(a, y1, high)],
        tile,
        [color(m, y0), color(n, y0), color(n, y1), color(m, y1)],
        beat,
        [u(a), u(b), cut[2], cut[3]],
      );
    }
  }
  /** Flat colour, laid like a band. */
  flat(s0: number, s1: number, y0: number, y1: number, o: number | [number, number], paint: RGB, k = 1) {
    this.band(s0, s1, y0, y1, o, "plain", paint, undefined, undefined, k);
  }
  /** A board along the wall: front, underside and top. */
  ledge(s0: number, s1: number, y0: number, y1: number, o: number, paint: RGB) {
    this.flat(s0, s1, y0, y1, o, paint);
    this.flat(s0, s1, y0, y0, [0, o], paint, 0.5);
    this.flat(s0, s1, y1, y1, [o, 0], paint, 1.25);
  }
  /** A box on the wall or on the pavement, with a picture on its front. */
  crate(s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, tile: string, paint: RGB | null, side: RGB, beat?: Beat, cut?: Cut) {
    const { front, skin } = this;
    this.band(s0, s1, y0, y1, o1, tile, paint, beat, cut);
    const n = front.at((s0 + s1) / 2);
    for (const [s, k] of [
      [s0, 0.75],
      [s1, 0.6],
    ]) {
      const [low, high] = [this.shade(side, y0, n.nx, n.nz, k), this.shade(side, y1, n.nx, n.nz, k)];
      skin.quad([front.p(s, y0, o0), front.p(s, y0, o1), front.p(s, y1, o1), front.p(s, y1, o0)], "plain", [low, low, high, high]);
    }
    this.flat(s0, s1, y1, y1, [o1, o0], side, 1.2);
    // From below you see the bottom of everything that hangs.
    if (y0 > this.street + 2) this.flat(s0, s1, y0, y0, [o0, o1], side, 0.45);
  }
  /** A tall sign that sticks out into the street, read from both sides. */
  blade(s: number, y0: number, y1: number, o0: number, o1: number, tile: string, beat: Beat, color: number) {
    const { front, skin } = this;
    for (const t of [-0.13, 0.13]) {
      // Whoever comes along the road reads the face from left to right.
      const [a, b] = t < 0 ? [o0, o1] : [o1, o0];
      skin.quad([front.p(s + t, y0, a), front.p(s + t, y0, b), front.p(s + t, y1, b), front.p(s + t, y1, a)], tile, WHITE, beat);
    }
    const edge = times(rgb(color), 0.55),
      thin = [s - 0.13, s + 0.13];
    skin.quad([front.p(thin[0], y0, o1), front.p(thin[1], y0, o1), front.p(thin[1], y1, o1), front.p(thin[0], y1, o1)], "plain", edge, { dim: beat.dim, phase: beat.phase });
    skin.quad([front.p(thin[0], y0, o0), front.p(thin[1], y0, o0), front.p(thin[1], y0, o1), front.p(thin[0], y0, o1)], "plain", times(edge, 0.6));
    for (const y of [y0 + 0.5, y1 - 0.5]) this.crate(s - 0.06, s + 0.06, y - 0.06, y + 0.06, 0, o0, "plain", INK, INK);
    const n = front.at(s);
    this.halo.disc(front.p(s, (y0 + y1) / 2, (o0 + o1) / 2), [n.nx * 3, 0, n.nz * 3], [0, (y1 - y0) * 0.5 + 1.6, 0], times(rgb(color), 0.15));
  }
  /** A round glow in front of the wall. */
  shine(s: number, y: number, o: number, wide: number, high: number, color: RGB, sides?: number) {
    const n = this.front.at(s);
    this.halo.disc(this.front.p(s, y, o), [-n.nz * wide, 0, n.nx * wide], [0, high, 0], color, sides);
  }
  lantern(at: P3, size: number, color: number) {
    const paint = rgb(color),
      ring = (r: number, y: number) =>
        Array.from({ length: 6 }, (_, i): P3 => [at[0] + Math.sin((i * Math.PI) / 3) * r * size, at[1] + y * size, at[2] + Math.cos((i * Math.PI) / 3) * r * size]);
    const rows = [ring(0.34, -0.72), ring(0.6, -0.3), ring(0.6, 0.3), ring(0.34, 0.72)],
      tone = [0.62, 1, 1, 0.74];
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < 6; i++) {
        const k = (i + 1) % 6,
          [low, high] = [times(paint, tone[j - 1]), times(paint, tone[j])];
        // The flame shows through the paper in the middle.
        this.skin.quad([rows[j - 1][i], rows[j - 1][k], rows[j][k], rows[j][i]], "plain", j === 2 ? mix(paint, [1, 0.9, 0.6], 0.35) : [low, low, high, high]);
      }
  }
  /** A round green plant. */
  bush(at: P3, size: number, dye = 0x4fb868) {
    const paint = rgb(dye),
      n = this.front.points[0];
    const ring = (r: number, y: number, turn: number) =>
      Array.from({ length: 5 }, (_, i): P3 => {
        const a = ((i + turn) * 2 * Math.PI) / 5;
        return [at[0] + Math.sin(a) * r * size, at[1] + y * size, at[2] + Math.cos(a) * r * size];
      });
    const rows = [ring(0.5, -0.7, 0), ring(1, 0, 0.5), ring(0.62, 0.72, 0), ring(0, 1.05, 0)];
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < 5; i++) {
        const k = (i + 1) % 5;
        // Each leaf takes its own light, so that it never looks like a ball.
        const c = this.shade(paint, at[1] + j, n.nx, n.nz, [0.5, 0.8, 1.15][j - 1] * (i % 2 ? 1.12 : 0.86));
        this.skin.quad([rows[j - 1][i], rows[j - 1][k], rows[j][k], rows[j][i]], "plain", c);
      }
  }
  seat(s: number, y: number, o: number, size: number) {
    const n = this.front.at(s),
      p = this.front.p(s, y, o);
    this.seats.push({ x: p[0], y: p[1], z: p[2], yaw: Math.atan2(n.nx, n.nz), size });
  }

  // --- The parts of a house.
  /** Sides, back and roof. The front is up to the caller. */
  body(wall: string, paint: RGB) {
    const { lot, skin, front, street, top } = this;
    const list = lot.side < 0 ? lot.front : [...lot.front].reverse(),
      back = list.map((p): [number, number] => [p.backX, p.backZ]),
      n = list.length - 1;
    const ends: [number, number][][] = [
      [back[0], [list[0].x, list[0].z]],
      [[list[n].x, list[n].z], back[n]],
    ];
    for (const [a, b] of ends) {
      const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (wide < 0.3) continue;
      const [nx, nz] = [(a[1] - b[1]) / wide, (b[0] - a[0]) / wide],
        cols = Math.max(1, Math.round(wide / 4));
      const at = (u: number, y: number): P3 => [a[0] + (b[0] - a[0]) * u, y, a[1] + (b[1] - a[1]) * u];
      for (let y = street; y < top - 0.3; y += floorHeight)
        for (let i = 0; i < cols; i++) {
          const [u0, u1, y1] = [i / cols, (i + 1) / cols, Math.min(top, y + floorHeight)];
          const [low, high] = [this.shade(paint, y + 1, nx, nz, 0.62), this.shade(paint, y1 + 1, nx, nz, 0.62)];
          skin.quad([at(u0, y), at(u1, y), at(u1, y1), at(u0, y1)], wall, [low, low, high, high], undefined, [0, Math.min(1, wide / cols / 4), 0, (y1 - y) / 4]);
        }
      if (wide < 5) continue;
      // Where a neighbour stands back you see the side: a painted advert near
      // the street, small windows further in.
      const hang = (s: number, w: number, y0: number, y1: number, tile: string, k: number, cut?: Cut) => {
        const p = (d: number, y: number): P3 => [a[0] + ((b[0] - a[0]) * d) / wide + nx * 0.06, y, a[1] + ((b[1] - a[1]) * d) / wide + nz * 0.06];
        skin.quad([p(s, y0), p(s + w, y0), p(s + w, y1), p(s, y1)], tile, times(WHITE, k), undefined, cut);
      };
      const first = a === back[0],
        advert = this.pick(columnNames),
        tall = Math.min(13, top - street - 7),
        w = tall * 0.209,
        edge = (d: number, w: number) => (first ? wide - d - w : d);
      if (tall > 5) hang(edge(0.7, w), w, street + 5.8, street + 5.8 + tall, "sign " + advert, 0.6);
      // At street level somebody was here with a spray can, or with paste.
      if (this.random() < 0.6) hang(edge(0.8, 6), 6, street + 0.3, street + 3.2, "shop shutter", 0.42, [0.06, 0.94, 0.06, 0.66]);
      else for (const d of [0.7, 3.5]) hang(edge(d, 2.4), 2.4, street + 0.9, street + 3.3, "posters", 0.62);
      for (let y = street + 5.6; y < top - 3; y += floorHeight)
        for (let d = 0.7 + Math.max(w, 0) + 1; d < wide - 2; d += 2.8) if (this.random() < 0.75) hang(edge(d, 1.5), 1.5, y, y + 1.9, this.random() < 0.45 ? this.pick(["curtain", "blind", "telly", "paper"]) : "dark", 0.6);
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = [back[i + 1], back[i]],
        [p, q, y] = [list[i], list[i + 1], top - 0.3];
      const { foot } = lot;
      // Seen across a leap or an alley, the back has windows as well.
      const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (wide > 0.3)
        for (let y = foot; y < top; y += 14) {
          const y1 = Math.min(top, y + 14);
          skin.quad([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], "tower" + (lot.seed % 2), times(WHITE, 0.5), undefined, [0, Math.min(1, Math.ceil(wide / 3.5) / 4), 0, (y1 - y) / 14]);
        }
      // Some houses stand over a road that runs below. Seen from there they
      // have a bottom.
      skin.quad([[b[0], foot, b[1]], [a[0], foot, a[1]], [q.x, foot, q.z], [p.x, foot, p.z]], "concrete", [0.06, 0.05, 0.11]);
      skin.quad([[p.x, y, p.z], [q.x, y, q.z], [a[0], y, a[1]], [b[0], y, b[1]]], "roof", [0.05, 0.045, 0.1]);
    }
    // Below the street: a base, and further down more floors, with windows for
    // those who look up from the next street.
    const base = street - 3;
    if (lot.foot < street - 0.3) {
      const { foot } = lot,
        y = Math.max(foot, base);
      this.flat(0, front.wide, y, street, 0, times(paint, 0.5));
      for (const [a, b] of [...ends, [[list[0].x, list[0].z], [list[n].x, list[n].z]]]) {
        const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (wide < 0.3) continue;
        skin.quad([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], street, b[1]], [a[0], street, a[1]]], "concrete", times(paint, 0.1));
        for (let low = foot; low < base - 0.5; low += 14) {
          const top = Math.min(base, low + 14);
          skin.quad([[a[0], low, a[1]], [b[0], low, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]], "tower" + (lot.seed % 2), times(WHITE, 0.75), undefined, [0, Math.min(1, Math.ceil(wide / 3.5) / 4), 0, (top - low) / 14]);
        }
      }
    }
  }
  /** Plain wall over the whole width, one tile per bay. */
  wall(wall: string, paint: RGB, y0: number, y1: number, bays: number) {
    const w = this.front.wide / bays;
    for (let i = 0; i < bays; i++) this.band(i * w, (i + 1) * w, y0, y1, 0, wall, paint, undefined, [0, Math.min(1, w / 4), 0, Math.min(1, (y1 - y0) / 4)]);
  }
  /** A shop at street level. The room lies back, the sign stands out. */
  shop(name: string, s0: number, s1: number, high: number, trim: RGB) {
    const { street: y } = this,
      tile = "shop " + name,
      split = 1 - 92 / 316,
      head = y + high * split,
      shut = name === "shutter",
      k = strength[name] ?? 0.86,
      // Some houses are hardly deeper than a poster. Their room is shallow too.
      inside = shut ? -0.12 : -Math.min(0.55, this.deep * 0.4);
    this.band(s0, s1, y, head, inside, tile, null, undefined, [0, 1, 0, split], k);
    this.flat(s0, s1, y, y, [0, inside], trim, 0.8);
    this.flat(s0, s1, head, head, [inside, 0.3], trim, 0.4);
    this.band(s0, s1, head, y + high, 0.3, tile, null, undefined, [0, 1, split, 1], shut ? 0.5 : Math.min(0.9, k * 1.15));
    this.flat(s0, s1, y + high, y + high, [0.3, 0], trim, 1.2);
    for (const s of [s0, s1 - 0.28]) this.crate(s, s + 0.28, y, head, inside, 0.12, "plain", trim, trim);
    if (!shut) this.shine((s0 + s1) / 2, head - 0.8, 0.7, (s1 - s0) * 0.5, 2.6, times(rgb(glow[name]), 0.15));
  }
  /** Striped cloth over a shop. */
  awning(s0: number, s1: number, y: number, a: number, b: number) {
    const n = Math.max(3, Math.round((s1 - s0) / 0.7));
    for (let i = 0; i < n; i++) {
      const [p, q, c] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n, rgb(i % 2 ? a : b)];
      this.flat(p, q, y - 0.62, y, [1.15, 0.3], c, 1.1);
      this.flat(p, q, y - 0.85, y - 0.62, 1.15, c, 0.9);
    }
  }
  /** A cat as big as a kart, on a counter at the height of your eyes, with a
   * red and gold sun behind her. */
  shrine(s: number) {
    const { street: y, front } = this,
      size = 3.2,
      foot = y + 1.3,
      r = 2.1,
      gold = rgb(0xffc53a);
    this.crate(s - 1.05, s + 1.05, y, foot - 0.16, 0.1, 1.3, "wood", rgb(0xe0604a), rgb(0x8c1f2c), undefined, [0, 0.6, 0, 0.35]);
    this.crate(s - 1.2, s + 1.2, foot - 0.16, foot, 0.05, 1.42, "plain", gold, gold);
    this.crate(s - 0.42, s + 0.42, y + 0.28, y + 1.12, 1.3, 1.34, "badge face", null, INK);
    const n = front.at(s),
      mid = front.p(s, foot + size * 0.55, 0.36),
      rays = 20;
    const at = (a: number, r: number): P3 => [mid[0] + n.nz * Math.sin(a) * r, mid[1] + Math.cos(a) * r, mid[2] - n.nx * Math.sin(a) * r];
    for (let i = 0; i < rays; i++) {
      const [a, b, c] = [i, i + 0.5, i + 1].map((k) => (k * 2 * Math.PI) / rays);
      // White fur shows best on deep red.
      this.skin.quad([mid, at(a, r), at(b, r), at(c, r)], "plain", rgb(i % 2 ? 0xa81a30 : 0x7a0f26));
      this.skin.quad([at(a, r), at(a, r + 0.26), at(c, r + 0.26), at(c, r)], "plain", gold, { dim: 0.6, phase: (i % 2) / 2 });
    }
    this.seat(s, foot, 0.78, size);
  }
  /** A round tub, standing. */
  tub(at: P3, r0: number, r1: number, high: number, paint: RGB, tile = "plain", sides = 8) {
    const ring = (r: number, y: number) =>
      Array.from({ length: sides }, (_, i): P3 => [at[0] + Math.sin((i * 2 * Math.PI) / sides) * r, at[1] + y, at[2] + Math.cos((i * 2 * Math.PI) / sides) * r]);
    const [low, up] = [ring(r0, 0), ring(r1, high)];
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides,
        a = ((i + 0.5) * 2 * Math.PI) / sides;
      this.skin.quad([low[i], low[k], up[k], up[i]], tile, this.shade(paint, at[1] + high * 0.4, Math.sin(a), Math.cos(a)), undefined, tile === "plain" ? undefined : [0, 0.5, 0, 0.6]);
    }
  }
  /** Boards on a scaffold: a screen where ants sing, and a sign above it. */
  billboard(s: number, y: number, wide: number, screen: string, sign: string, phase: number) {
    const high = wide * 0.742,
      [a, b] = [s - wide / 2, s + wide / 2],
      gold = rgb(0xffc53a);
    for (const at of [a + 0.4, s, b - 0.4]) this.crate(at - 0.12, at + 0.12, this.street, y, 0.2, 0.42, "plain", rgb(0x8f3f50), rgb(0x5a2638));
    this.crate(a, b, y, y + high, 0.15, 0.55, screen, null, INK, screen.startsWith("badge") ? { dim: 0.4, phase } : { pair: true, phase });
    this.crate(a - 0.2, b + 0.2, y + high, y + high + wide * 0.18, 0.1, 0.62, "shop " + sign, null, INK, undefined, [0, 1, 1 - 92 / 316, 1]);
    // A frame of bulbs that run round it, every other one at a time.
    for (let k = 0; k * 0.8 < wide; k++) for (const h of [y - 0.05, y + high - 0.3]) this.band(a + k * 0.8 + 0.12, a + k * 0.8 + 0.48, h, h + 0.3, 0.6, "plain", gold, { dim: 0.85, phase: (k % 2) / 2 }, undefined, 6);
    this.shine(s, y + high * 0.5, 0.9, wide * 0.75, high * 0.85, times(rgb(glow[sign]), 0.14), 12);
  }
  roof(trim: RGB) {
    const { random, top } = this,
      { wide } = this.front;
    this.ledge(0, wide, top - 0.45, top, 0.28, trim);
    if (this.lot.floors > 11 || wide < 6 || !this.above(6)) return;
    // Water tank and aerial.
    const s = 1.5 + random() * (wide - 4.5);
    if (random() < 0.6) this.crate(s, s + 2.4, top, top + 1.7, -3.6, -1.4, "metal", rgb(0x9fb4d8), rgb(0x7f93b8), undefined, [0, 0.6, 0, 0.5]);
    const mid = wide * 0.5;
    this.small(() => {
      this.crate(mid - 0.05, mid + 0.05, top, top + 5, -2.1, -2, "plain", INK, INK);
      for (const y of [2.6, 3.3]) this.crate(mid - 0.9, mid + 0.9, top + y, top + y + 0.08, -2.1, -2, "plain", INK, INK);
    });
  }
}

/** What people leave on the pavement, between the rail and the wall. */
function things(h: House) {
  const { front, random, street: y, lot } = h,
    { wide } = front,
    // A house that stands back has its things in front of the line of the rest.
    line = lot.yard;
  let s = 0.5 + random() * 1.5;
  while (s < wide - 1.6) {
    const kind = random();
    if (kind < 0.2) {
      // Drinks, hot and cold.
      const body = rgb(h.pick([0xd92a45, 0x2f6fe0, 0xf4f0ff])),
        left = 0.06 + random() * 0.2;
      h.crate(s, s + 1.3, y, y + 2.35, line, line + 0.75, "plain", body, times(body, 0.7));
      h.band(s + 0.12, s + 1.18, y + 0.95, y + 2.18, line + 0.78, "shop mart", null, undefined, [left, left + 0.2, 0.27, 0.66]);
      h.flat(s + 0.2, s + 1.1, y + 0.35, y + 0.62, line + 0.78, INK);
      s += 1.5;
    } else if (kind < 0.42) {
      // Crates of soda, stacked by somebody in a hurry.
      const n = 1 + Math.floor(random() * 3),
        c = rgb(h.pick([0xe8b23a, 0x2f8f6f, 0xc4453c, 0x3f6fc4]));
      for (let k = 0; k < n; k++) {
        const lean = (random() - 0.5) * 0.16;
        h.crate(s + lean, s + 0.85 + lean, y + k * 0.56, y + k * 0.56 + 0.5, line + 0.06, line + 0.72, "wood", c, times(c, 0.7), undefined, [0, 0.5, 0, 0.22]);
      }
      s += 1.1;
    } else if (kind < 0.56) {
      // A board that says what is good tonight.
      h.crate(s, s + 1, y + 0.1, y + 1.35, line + 0.35, line + 0.6, h.pick(["badge bowl", "badge face", "badge note", "posters"]), null, INK);
      s += 1.4;
    } else if (kind < 0.7) {
      // Pots with something green.
      for (const a of [s, s + 0.75]) {
        h.crate(a, a + 0.55, y, y + 0.5, line + 0.12, line + 0.62, "plain", rgb(0xb8553c), rgb(0x8f3f30));
        h.bush(front.p(a + 0.28, y + 0.95, line + 0.37), 0.5 + random() * 0.16);
      }
      s += 1.8;
    } else if (kind < 0.82 && s < wide - 2.4) {
      bicycle(h, s, line + 0.4);
      s += 2.2;
    } else s += 1 + random() * 2.4;
  }
}
function bicycle(h: House, s: number, o: number) {
  const y = h.street,
    c = rgb(h.pick([0xff5c7a, 0x35d0c0, 0xffd23f]));
  const bar = (s0: number, y0: number, s1: number, y1: number, wide: number, paint: RGB) => {
    const n = Math.hypot(s1 - s0, y1 - y0) || 1,
      [dx, dy] = [(-(y1 - y0) / n) * wide * 0.5, ((s1 - s0) / n) * wide * 0.5];
    const q = (at: number, up: number) => h.front.p(at, y + up, o),
      m = h.front.at(s0);
    h.skin.quad([q(s0 - dx, y0 - dy), q(s1 - dx, y1 - dy), q(s1 + dx, y1 + dy), q(s0 + dx, y0 + dy)], "plain", h.shade(paint, y + y0, m.nx, m.nz, 1.1));
  };
  for (const w of [0.42, 1.62])
    for (let i = 0; i < 8; i++) {
      const [a, b] = [(i * Math.PI) / 4, ((i + 1) * Math.PI) / 4];
      bar(s + w + Math.cos(a) * 0.38, 0.42 + Math.sin(a) * 0.38, s + w + Math.cos(b) * 0.38, 0.42 + Math.sin(b) * 0.38, 0.09, INK);
    }
  for (const [a, b, d, e] of [
    [0.42, 0.42, 0.78, 1],
    [0.78, 1, 1.45, 1.02],
    [0.85, 0.45, 1.45, 1.02],
    [0.85, 0.45, 0.78, 1],
    [0.42, 0.42, 0.85, 0.45],
    [1.45, 1.22, 1.62, 0.42],
  ])
    bar(s + a, b, s + d, e, 0.09, c);
  bar(s + 0.62, 1.08, s + 0.98, 1.08, 0.12, INK);
  bar(s + 1.3, 1.24, s + 1.6, 1.24, 0.09, INK);
}

/** Which shop comes next along a kerb. Never one that was there a moment ago,
 * and in a bend most of them share its light. */
class Kerb {
  private readonly recent = new Map<string, string[]>();
  next(lot: Lot, theme: Theme | null, random: () => number) {
    const kerb = `${lot.deck} ${lot.side}`,
      last = this.recent.get(kerb) ?? [];
    const list = [...(theme?.shops ?? []), ...(theme && random() < 0.75 ? [] : shopNames)].filter((name) => !last.includes(name)),
      name = list[Math.floor(random() ** (theme ? 1.5 : 1) * list.length)];
    this.recent.set(kerb, [name, ...last].slice(0, 2));
    return name;
  }
}

/** An ordinary house: shops below, neighbours above. */
function dress(h: House, theme: Theme | null, shops: string[]) {
  const { lot, front, random, street, top } = h,
    { wide } = front,
    [wall, color] = paints[lot.seed % paints.length],
    paint = rgb(color),
    trim = rgb(trims[(lot.seed >> 3) % trims.length]),
    ground = Math.min(5.4, top - street);
  h.body(wall, paint);
  if (shops.length) {
    const n = shops.length;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i * wide) / n, ((i + 1) * wide) / n],
        name = shops[i],
        head = street + ground * 0.7;
      h.shop(name, a, b, ground, trim);
      if (name !== "shutter" && random() < 0.3) h.awning(a + 0.3, b - 0.3, head, 0xfff3d6, h.pick([0xd5203c, 0x0fae68, 0x2350e6, 0xff8a3d]));
      if (name === "izakaya" || name === "ramen" || random() < 0.2)
        h.small(() => {
          for (let k = 0.5; k < 4; k++) h.lantern(front.p(a + ((b - a) * k) / 4, head - 0.75, 0.75), 0.62, theme?.light ?? 0xff5a34);
        });
      if (random() < 0.6) h.seat(a + (b - a) * (0.2 + random() * 0.6), street + ground, 0.1, 1.45);
    }
  } else {
    // Too narrow for a shop: a door, a lamp and some paper.
    h.wall(wall, paint, street, street + ground, 1);
    h.band(wide / 2 - 0.8, wide / 2 + 0.8, street, street + 2.6, 0.05, "paper", null, undefined, undefined, 0.8);
    if (wide > 3.4) h.band(0.2, wide / 2 - 0.95, street + 1.2, street + 2.4, 0.05, "posters", null, undefined, undefined, 0.6);
    h.lantern(front.p(wide / 2, street + 3.5, 0.6), 0.7, theme?.light ?? 0xffb24a);
  }

  const bays = Math.max(1, Math.round(wide / 3.5)),
    bay = wide / bays,
    floors = Math.max(1, lot.floors - 1),
    high = (top - street - ground) / floors;
  if (high > 2) {
    const homes = random() < 0.35,
      lit = 0.36 + random() * 0.2,
      kinds = homes ? ["washing", "curtain", "blind", "dark"] : ["paper", "curtain", "blind", "neighbour", "telly", "garden"];
    for (let j = 0; j < floors; j++) {
      const y = street + ground + j * high;
      h.wall(wall, paint, y, y + high, bays);
      // Far up nobody looks at the details.
      const near = j < 4;
      if (homes) {
        // A balcony all along, with a solid front.
        h.ledge(0.15, wide - 0.15, y - 0.12, y + 0.08, 0.95, times(paint, 0.7));
        h.band(0.15, wide - 0.15, y + 0.08, y + 1.02, 0.95, "metal", trim, undefined, [0, Math.min(1, wide / 8), 0.3, 0.55]);
      } else if (near && j % 2 === 0) h.ledge(0, wide, y - 0.1, y + 0.1, 0.16, trim);
      for (let i = 0; i < bays; i++) {
        const mid = (i + 0.5) * bay,
          w = Math.min(bay - 0.7, homes ? 2.6 : 2.1) / 2,
          y0 = y + (homes ? 0.1 : high * 0.24),
          y1 = y + high * 0.84;
        const kind = random() < lit ? h.pick(kinds) : random() < 0.6 ? "dark" : "dusk",
          dim = kind === "dark" || kind === "dusk";
        h.band(mid - w, mid + w, y0, y1, 0.07, kind, null, undefined, undefined, dim ? 0.36 : (0.62 + random() * 0.2) * Math.max(0.62, 1 - j * 0.08));
        if (homes || !near) continue;
        const extra = random();
        h.small(() => {
          h.ledge(mid - w - 0.12, mid + w + 0.12, y0 - 0.16, y0, 0.26, trim);
          if (extra < 0.26) h.crate(mid + w - 1, mid + w + 0.1, y0 - 1, y0 - 0.2, 0.05, 0.6, "cooler", rgb(0xf2f0ff), rgb(0x8f8ca8));
          else if (extra > 0.34 && extra < 0.46) for (const k of [-0.6, 0, 0.6]) h.bush(front.p(mid + k, y0 + 0.22, 0.2), 0.34);
        });
        if (extra > 0.26 && extra < 0.34 && !dim) h.seat(mid, y0, 0.14, 0.9);
      }
    }
    // Drainpipes.
    h.small(() => {
      for (const s of [0.18, wide - 0.32]) h.flat(s, s + 0.14, street + ground, top - 0.5, 0.14, times(trim, 0.5));
    });
  }
  h.roof(trim);

  // The columns of signs that make this street a street.
  const room = top - street - ground - 1;
  if (room < 6) return;
  const n = wide > 8 && random() < 0.6 ? 2 : random() < 0.82 ? 1 : 0;
  for (let i = 0; i < n; i++) {
    const s = (n === 1 ? random() < 0.5 : !i) ? 0.5 : wide - 0.5,
      size = Math.min(room, 5.4 + random() * 2.6),
      y = street + ground + 0.7 + random() * Math.min(4, room - size),
      name = h.pick(theme?.signs ?? columnNames);
    h.blade(s, y, y + size, 0.3, 0.3 + size * 0.209, "sign " + name, random() < 0.62 ? { dim: 0.62, phase: (lot.seed % 2) / 2 } : {}, theme?.light ?? signLight[name]);
  }
}

const stars: Record<Theme["star"], { wall: string; paint: number; shop: string; badge: string }> = {
  ramen: { wall: "wood", paint: 0xc9653f, shop: "ramen", badge: "badge bowl" },
  lanterns: { wall: "wood", paint: 0xa85a3f, shop: "izakaya", badge: "" },
  karaoke: { wall: "metal", paint: 0x7a4fc4, shop: "karaoke", badge: "badge note" },
  pharmacy: { wall: "tile", paint: 0xf4fff8, shop: "pharmacy", badge: "badge cross" },
  cats: { wall: "plaster", paint: 0xd9523f, shop: "cats", badge: "badge face" },
  capsule: { wall: "tile", paint: 0xdfe8ff, shop: "capsule", badge: "podBlue" },
  pachinko: { wall: "metal", paint: 0x6a3fb0, shop: "pachinko", badge: "machines" },
};
/** The one front of a bend that a driver looks at all the way in. */
function star(h: House, theme: Theme) {
  const { front, street, top, lot } = h,
    { wide } = front,
    look = stars[theme.star],
    paint = rgb(look.paint),
    light = rgb(theme.light),
    dark = rgb(0x4a3a78),
    ground = Math.min(5.4, top - street);
  h.body(look.wall, paint);
  const n = Math.max(1, Math.round(wide / 10));
  for (let i = 0; i < n; i++) h.shop(look.shop, (i * wide) / n, ((i + 1) * wide) / n, ground, light);
  const floors = Math.max(1, lot.floors - 1),
    high = (top - street - ground) / floors;
  if (high < 2) return h.roof(light);
  const across = (size: number) => Math.max(1, Math.round((wide - 0.6) / size));
  for (let j = 0; j < floors; j++) {
    const y = street + ground + j * high;
    h.wall(look.wall, paint, y, y + high, Math.max(1, Math.round(wide / 4)));
    const row = (size: number, y0: number, y1: number, tile: (i: number) => string, beat?: (i: number) => Beat, cut?: Cut) => {
      const m = across(size),
        w = (wide - 0.6) / m;
      for (let i = 0; i < m; i++) h.crate(0.42 + i * w, 0.18 + (i + 1) * w, y0, y1, 0, 0.22, tile(i), null, dark, beat?.(i), cut);
    };
    const inTurn = (i: number): Beat => ({ pair: true, phase: ((i + j) % 2) / 2 });
    if (theme.star === "karaoke") row(4.4, y + 0.3, y + high - 0.25, (i) => "room" + ((i + j) % 2), inTurn);
    else if (theme.star === "pachinko") row(5, y + 0.3, y + high - 0.25, () => "machines", inTurn);
    else if (theme.star === "capsule") row(2.7, y + 0.35, y + high - 0.3, (i) => ["pod", "podBlue", "podShut", "pod"][(i * 3 + j * 5) % 4]);
    else if (theme.star === "pharmacy") row(3, y + 0.8, y + high - 0.5, (i) => ((i + j) % 3 ? "garden" : "dark"));
    else if (theme.star === "ramen") {
      // A counter on every floor, and all of them full.
      row(8, y + 0.5, y + high - 0.4, () => "shop ramen", undefined, [0, 1, 0, 0.7]);
      h.awning(0.3, wide - 0.3, y + high - 0.1, 0xfff3d6, 0xd5203c);
    } else if (theme.star === "lanterns") {
      row(3.2, y + 0.4, y + high - 0.9, () => "paper");
      h.ledge(0, wide, y - 0.15, y + 0.15, 1.1, rgb(0x8f3f30));
      const m = across(1.9);
      for (let i = 0; i < m; i++) h.lantern(front.p(0.6 + ((wide - 1.2) * (i + 0.5)) / m, y - 0.95, 0.85), 0.86, i % 3 === 1 ? 0xffd9a0 : 0xff3a24);
    } else {
      // Cats: a shelf on every floor, and all of them wave.
      h.ledge(0, wide, y - 0.12, y + 0.16, 1, light);
      h.band(0.4, wide - 0.4, y + 0.3, y + high - 0.4, 0.06, "paper", null, undefined, undefined, 0.75);
      const m = across(1.9);
      for (let i = 0; i < m; i++) h.seat(0.4 + ((wide - 0.8) * (i + 0.5)) / m, y + 0.16, 0.52, j ? 1.5 : 1.8);
    }
    // Neon up both edges, from the shop to the roof.
    for (const s of [0, wide - 0.2]) h.band(s, s + 0.2, y, y + high, 0.3, "plain", light, { dim: 0.55, phase: (j % 2) / 2 }, undefined, 6);
  }
  h.roof(light);
  // The arcade has a ceiling, there is no room for a sign on top.
  if (lot.place === "water" || !h.above(8)) return;
  // Its sign on the roof, nearly as large as the house is wide.
  const size = Math.min(6.5, wide * 0.72);
  if (look.badge) h.crate(wide / 2 - size / 2, wide / 2 + size / 2, top + 0.5, top + 0.5 + size, -0.5, 0.1, look.badge, null, INK, { dim: 0.45 });
  else for (const k of [-1, 0, 1]) h.lantern(front.p(wide / 2 + k * size * 0.42, top + 2.4 + (k ? 0 : 0.7), -0.4), k ? 2.4 : 3.2, k ? 0xffd9a0 : 0xff3a24);
  h.shine(wide / 2, top + 0.5 + size / 2, 0.5, size, size, times(light, 0.3), 14);
  h.shine(wide / 2, street + 9.5, 1.2, wide * 0.55, 8.5, times(light, 0.18), 14);
  const tall = Math.min(top - street - ground - 0.5, 9);
  if (tall > 4)
    for (const s of [0.4, wide - 0.4])
      h.blade(s, street + ground + 0.5, street + ground + 0.5 + tall, 0.35, 0.35 + Math.min(1.75, tall * 0.209), "sign " + theme.signs[0], { dim: 0.6, phase: s > 1 ? 0.5 : 0 }, theme.light);
}

const lap = routeLength();
const mod = (d: number) => ((d % lap) + lap) % lap;
/** What the light is like beside the road at `d`: warm lamps, or the colour of
 * the bend it belongs to. */
function lightAt(plan: StreetPlan, names: DistrictName[], d: number): { theme: Theme | null; color: RGB; near: number } {
  let [near, index] = [0, -1];
  plan.bends.forEach((b, i) => {
    const away = mod(d - b.from) <= b.to - b.from ? 0 : Math.min(mod(b.from - d), mod(d - b.to)),
      k = 1 - away / 26;
    if (k > near) [near, index] = [k, i];
  });
  const theme = index < 0 ? null : themeOf(names[index]),
    lamps = rgb(0xffa060);
  return { theme, near, color: theme ? mix(lamps, rgb(theme.light), Math.min(1, near * 1.6)) : lamps };
}
/** Where a line across the road at `d` meets the houses. */
function wallAt(plan: StreetPlan, d: number, side: -1 | 1) {
  const t = mod(d) / lap,
    p = curve.getPointAt(t),
    f = curve.getTangentAt(t),
    [rx, rz] = [-f.z * side, f.x * side];
  let best: { x: number; z: number; lot: Lot } | null = null,
    least = 30;
  for (const lot of plan.lots) {
    if (lot.deck || lot.side !== side || Math.min(mod(lot.d - d), mod(d - lot.d)) > lot.wide) continue;
    for (let i = 1; i < lot.front.length; i++) {
      const [a, b] = [lot.front[i - 1], lot.front[i]],
        [ex, ez] = [b.x - a.x, b.z - a.z],
        cross = rx * ez - rz * ex;
      if (Math.abs(cross) < 1e-6) continue;
      const far = ((a.x - p.x) * ez - (a.z - p.z) * ex) / cross,
        u = ((a.x - p.x) * rz - (a.z - p.z) * rx) / cross;
      if (u >= 0 && u <= 1 && far > 2 && far < least) [least, best] = [far, { x: p.x + rx * far, z: p.z + rz * far, lot }];
    }
  }
  return best;
}

/** Cables from house to house, and lanterns where a corner has a party. */
function overhead(plan: StreetPlan, names: DistrictName[], skin: Skin, halo: Glow, seats: Seat[]) {
  const random = mulberry32(77);
  for (let d = 26; d < lap - 24; d += 8 + random() * 9) {
    if ((d > flight.ramp - 30 && d < flight.end + 40) || (d > water.start - 20 && d < water.end + 12)) continue;
    const [a, b] = [wallAt(plan, d, -1), wallAt(plan, d + (random() - 0.5) * 6, 1)];
    if (!a || !b) continue;
    const { theme, near } = lightAt(plan, names, d),
      party = theme && near > 0.7 && (theme.star === "lanterns" || theme.star === "cats" || random() < 0.4) ? theme : null;
    const y = laneHeight(mod(d) / lap, 0) + (party ? 9.6 : 10.5) + random() * 3;
    if (Math.min(...[a, b].map(({ lot }) => lot.street + lot.floors * floorHeight)) < y + 0.5) continue;
    const at = (u: number, sag: number): P3 => [a.x + (b.x - a.x) * u, y - sag * 4 * u * (1 - u), a.z + (b.z - a.z) * u];
    if ([0.1, 0.3, 0.5, 0.7, 0.9].some((u) => clearance(at(u, 0)[0], at(u, 0)[2], y - 6, y + 6) < 1)) continue;
    const cable = (sag: number, drop: number, gauge: number) => {
      for (let k = 0; k < 6; k++) {
        const [p, q] = [at(k / 6, sag), at((k + 1) / 6, sag)];
        skin.quad([[p[0], p[1] - drop, p[2]], [q[0], q[1] - drop, q[2]], [q[0], q[1] - drop + gauge, q[2]], [p[0], p[1] - drop + gauge, p[2]]], "plain", INK);
      }
    };
    cable(party ? 1.3 : 0.9, 0, 0.07);
    if (party) {
      const h = new House(skin, halo, seats, a.lot, WHITE),
        n = Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 2.2);
      for (let k = 1; k < n; k++) {
        const p = at(k / n, 1.3);
        h.lantern([p[0], p[1] - 0.72, p[2]], 0.72, k % 3 === 1 ? 0xffe2a8 : party.light);
      }
    } else for (let k = 1; k <= 1 + random() * 3; k++) cable(0.9 + random() * 1.5, k * 0.45, 0.05);
  }
}

/** A piece of wall that is no house, for the builder's tools. */
const line = (front: Corner[], side: -1 | 1, street: number, foot: number, seed: number): Lot => ({
  place: "street", front, side, street, foot, ceiling: Infinity, floors: 2, deck: 0, turn: 0, wide: 0, yard: 0, crossing: false, bend: -1, star: false, d: front[0].d, seed,
});

/** The floors of the car park below `top`, seen from the streets: open to the
 * outside, lamps on, somebody's kart in every bay. */
function decks(h: House, top: number) {
  const { random, lot } = h,
    { wide } = h.front,
    grey = rgb(0xb8b0d8),
    stripe = [0xff4f7a, 0xffc23a, 0x35d0c0, 0x8f6bff];
  for (let low = top - 3.4, j = 0; low > lot.foot; low -= 3.4, j++) {
    // Seen from outside, so whatever is nearer to the road lies further in.
    h.band(0, wide, low + 2.7, low + 3.4, -0.35, "concrete", grey, undefined, [0, Math.min(1, wide / 8), 0, 0.18], 0.62);
    h.band(0, wide, low, low + 0.95, -0.35, "concrete", grey, undefined, [0, Math.min(1, wide / 8), 0.3, 0.54], 0.5);
    h.band(0, wide, low + 0.62, low + 0.8, -0.38, "plain", rgb(stripe[j % 4]), undefined, undefined, 1.6);
    h.flat(0, wide, low + 0.95, low + 2.7, 1.2, rgb(0x9a90d8), 0.62);
    h.band(0.6, wide - 0.6, low + 2.4, low + 2.56, 1.1, "plain", null, undefined, undefined, 0.92);
    for (let s = 0.9; s < wide - 1.8; s += 2.7) {
      if (random() > 0.6) continue;
      const c = rgb(h.pick([0xff5c4a, 0x35c0d8, 0xffc23a, 0x9a5cff, 0x4fc46a]));
      h.flat(s, s + 1.5, low + 0.95, low + 1.42, 0.5, c, 0.9);
      h.flat(s + 0.4, s + 1.1, low + 1.42, low + 1.9, 0.6, times(c, 0.5), 0.8);
      for (const at of [0.12, 1.14]) h.band(s + at, s + at + 0.24, low + 1.12, low + 1.28, 0.44, "plain", null, undefined, undefined, 0.85);
    }
    for (let s = 0; s < wide - 0.4; s += 4) h.flat(s, s + 0.45, low + 0.95, low + 2.7, -0.3, grey, 0.45);
  }
}

/** The roof of the car park, where the race starts: a parapet, the things that
 * stand on every roof in Tokyo, and the city below and behind. */
function roofDeck(h: House, i: number, view: StreetPlan["view"]) {
  const { front, random, street: y, lot } = h,
    { wide } = front,
    grey = rgb(0xb8b0d8),
    gold = rgb(0xffc53a),
    mid = wide / 2,
    at = front.p(mid, y);
  h.crate(0, wide, y - 0.3, y + 1.15, -0.35, 0, "concrete", grey, times(grey, 0.7), undefined, [0, Math.min(1, wide / 8), 0, 0.36]);
  h.crate(0, wide, y + 1.15, y + 1.32, -0.42, 0.08, "plain", rgb(0xc4453c), rgb(0x8f2f38));
  for (let s = 1.6; s < wide - 1; s += 4) {
    h.band(s, s + 0.34, y + 0.62, y + 0.86, 0.03, "plain", gold, undefined, undefined, 6);
    h.halo.disc(front.p(s + 0.17, y + 0.1, 0.6), [front.at(s).nz * 1.7, 0, -front.at(s).nx * 1.7], [front.at(s).nx * 1.3, 0.05, front.at(s).nz * 1.3], [0.3, 0.19, 0.07]);
  }
  decks(h, y - 0.3);
  const room = view(at[0], at[2], 5) - y,
    kind = i % 7;
  if ((kind === 0 || kind === 4) && room > 11 && wide > 9) {
    const n = (i >> 1) % 4;
    return h.billboard(mid, y + 1.9, 8.4, ["room0", "machines", "room1", "badge bowl"][n], ["karaoke", "pachinko", "cats", "ramen"][n], (i % 2) / 2);
  }
  if (kind === 5 && room > 5) return h.shrine(mid);
  if (kind === 1 && room > 6.5) {
    // Two water tanks on legs.
    for (const [s, size] of [[mid - 2.4, 1], [mid + 1.9, 0.78]]) {
      for (const [ds, o] of [[-0.8, 1], [0.8, 1], [-0.8, 2.5], [0.8, 2.5]]) h.crate(s + ds * size - 0.09, s + ds * size + 0.09, y, y + 1.5, o - 0.09, o + 0.09, "plain", INK, INK);
      h.tub(front.p(s, y + 1.5, 1.75), 1.35 * size, 1.35 * size, 2.5 * size, rgb(0xc98a5a), "wood");
      h.tub(front.p(s, y + 1.5 + 2.5 * size, 1.75), 1.5 * size, 0.08, 0.9 * size, rgb(0x3f7f9a));
    }
    h.band(mid - 2.9, mid - 1.9, y + 2, y + 3, 3.16, "badge face", null, undefined, undefined, 0.8);
    return;
  }
  if (kind === 2) {
    // Shirts with six sleeves on a line.
    for (const s of [1.2, wide - 1.2]) h.crate(s - 0.07, s + 0.07, y, y + 2.9, 1.5, 1.64, "plain", INK, INK);
    h.flat(1.2, wide - 1.2, y + 2.74, y + 2.79, 1.57, rgb(0xd8d2f0));
    for (let s = 2, k = 0; s < wide - 2; s += 1.55, k++) {
      const c = rgb([0xff7f9f, 0xfff3d6, 0x5fd0e8, 0xffd23f][k % 4]);
      h.flat(s, s + 0.7, y + 1.45, y + 2.74, 1.57, c, 1.5);
      for (const side of [-0.28, 0.7]) for (let j = 0; j < 3; j++) h.flat(s + side, s + side + 0.28, y + 2.4 - j * 0.34, y + 2.64 - j * 0.34, 1.57, c, 1.3);
    }
    return;
  }
  if (kind === 3) {
    // The house over the stairs, with its lamp, and two coolers beside it.
    h.crate(mid - 1.8, mid + 1.4, y, y + 3, 0.2, 2.4, "plaster", rgb(0xe8b878), rgb(0xb88a5a), undefined, [0, 0.8, 0, 0.75]);
    h.band(mid - 0.9, mid + 0.4, y, y + 2.2, 2.43, "paper", null, undefined, undefined, 0.8);
    h.lantern(front.p(mid - 0.25, y + 2.7, 2.8), 0.6, 0xff5a34);
    for (const s of [mid + 2, mid + 3.6]) if (s < wide - 1.4) h.crate(s, s + 1.3, y + 0.2, y + 1.4, 0.3, 1.2, "cooler", rgb(0xf2f0ff), rgb(0x8f8ca8));
    return;
  }
  // Parked karts between painted lines.
  for (let s = 1.1, k = 0; s < wide - 2.6; s += 3.3, k++) {
    const m = [front.p(s - 0.35, y + 0.135, 0.3), front.p(s - 0.2, y + 0.135, 0.3), front.p(s - 0.2, y + 0.135, 4.6), front.p(s - 0.35, y + 0.135, 4.6)] as P3[];
    h.skin.quad(m, "plain", [0.7, 0.66, 0.6]);
    if (random() < 0.72) parked(h, s + 1.25, y + 0.12, 1.1 + random() * 0.4);
  }
}
/** Somebody's kart, seen from the front. */
function parked(h: House, s: number, y: number, o: number) {
  const c = rgb(h.pick([0xff5c4a, 0x35c0d8, 0xffc23a, 0x9a5cff, 0x4fc46a]));
  for (const ds of [-0.95, 0.62]) for (const at of [0.1, 1.9]) h.crate(s + ds, s + ds + 0.33, y, y + 0.68, o + at, o + at + 0.7, "plain", INK, INK);
  h.crate(s - 0.6, s + 0.6, y + 0.22, y + 0.62, o, o + 2.9, "plain", c, times(c, 0.75));
  h.crate(s - 0.42, s + 0.42, y + 0.62, y + 1.15, o + 0.5, o + 1.2, "plain", INK, times(c, 0.5));
  for (const ds of [-0.5, 0.26]) h.band(s + ds, s + ds + 0.24, y + 0.34, y + 0.52, o + 2.93, "plain", null, undefined, undefined, 0.95);
}

/** Inside the car park, round and round: a low wall, columns with the colour of
 * the floor, and light from the ceiling. */
function carPark(h: House, i: number) {
  const { front, street: y } = h,
    { wide } = front,
    grey = rgb(0xb0a8cc),
    // Each floor has its colour, so that you know how far up you are.
    floor = [0xff4f7a, 0xffc23a, 0x35d0c0, 0x8f6bff][((Math.floor(y / 5) % 4) + 4) % 4];
  h.crate(0, wide, y - 0.5, y + 1.05, -0.3, 0, "concrete", grey, times(grey, 0.7), undefined, [0, Math.min(1, wide / 8), 0, 0.38]);
  h.band(0, wide, y + 0.62, y + 0.86, 0.02, "plain", rgb(floor), undefined, undefined, 3);
  for (const s of [1.2, wide * 0.5 + 1]) {
    if (s > wide - 1) continue;
    h.crate(s, s + 0.95, y, y + 5.7, -0.2, 0.55, "concrete", grey, grey, undefined, [0, 0.24, 0, 1]);
    h.crate(s - 0.04, s + 0.99, y + 1.5, y + 2.9, -0.24, 0.59, "plain", rgb(floor), rgb(floor));
    h.band(s + 0.14, s + 0.8, y + 1.86, y + 2.52, 0.61, ["badge face", "badge note", "badge bowl"][i % 3], null, undefined, undefined, 0.85);
  }
  if (i % 3 === 1 && wide > 7) h.crate(wide * 0.3, wide * 0.3 + 1.3, y + 0.1, y + 2.35, 0.05, 0.7, "plain", rgb(0xd92a45), rgb(0x8f1c30));
  // A cat keeps an eye on every second bay.
  if (i % 2) h.seat(Math.min(wide - 0.8, 3.4), y + 1.05, -0.15, 1.5);
  decks(h, y - 0.5);
}
/** The ceiling of the car park, wherever nothing drives or flies there. */
function ceiling(quarter: Quarter, skin: Skin, halo: Glow) {
  const step = 4;
  for (let d = quarter.from; mod(quarter.to - d) > step && mod(quarter.to - d) <= mod(quarter.to - quarter.from); d += step) {
    const rows = [d, d + step].map((x) => {
      const t = mod(x) / lap,
        p = curve.getPointAt(t),
        f = curve.getTangentAt(t),
        e = edges(t);
      return { at: (lane: number, up: number): P3 => [p.x - f.z * lane, laneHeight(t, lane) + up, p.z + f.x * lane], left: -e.left - 3, right: e.right + 3, y: laneHeight(t, 0) };
    });
    const [a, b] = rows,
      [x, , z] = a.at(0, 0);
    const jump = gaps.some((g) => mod(d - g.start + 16) < g.end - g.start + 26);
    if (jump || clearance(x, z, a.y + 4, a.y + 5) < 4) continue;
    const dark: RGB = [0.05, 0.043, 0.1];
    skin.quad([a.at(a.left, 5.7), a.at(a.right, 5.7), b.at(b.right, 5.7), b.at(b.left, 5.7)], "concrete", [0.115, 0.1, 0.19]);
    skin.quad([a.at(a.left, 6.3), a.at(a.right, 6.3), b.at(b.right, 6.3), b.at(b.left, 6.3)], "roof", dark);
    for (const [k, r] of [[a.left, b.left], [a.right, b.right]]) skin.quad([a.at(k, 5.7), b.at(r, 5.7), b.at(r, 6.3), a.at(k, 6.3)], "plain", [0.2, 0.17, 0.32]);
    // A beam, two pipes, and arrows of light that run ahead of you.
    const beam: RGB = [0.15, 0.125, 0.26],
      [l, r] = [a.left, a.right];
    skin.quad([a.at(l, 5.25), a.at(r, 5.25), a.at(r, 5.7), a.at(l, 5.7)], "concrete", beam, undefined, [0, 1, 0, 0.12]);
    const inner = (lane: number, up: number, k: number) => a.at(lane, up).map((v, i) => v + (b.at(lane, up)[i] - v) * k) as P3;
    skin.quad([a.at(l, 5.25), a.at(r, 5.25), inner(r, 5.25, 0.12), inner(l, 5.25, 0.12)], "plain", times(beam, 0.5));
    for (const [lane, dye] of [[l + 1.5, 0xc4453c], [l + 2.05, 0xd9a03a], [r - 1.7, 0x2f8fa8]]) {
      const c = rgb(dye);
      skin.quad([a.at(lane, 5.02), a.at(lane + 0.3, 5.02), b.at(lane + 0.3, 5.02), b.at(lane, 5.02)], "plain", times(c, 0.3));
      skin.quad([a.at(lane, 5.02), b.at(lane, 5.02), b.at(lane, 5.3), a.at(lane, 5.3)], "plain", times(c, 0.55));
      skin.quad([a.at(lane + 0.3, 5.02), b.at(lane + 0.3, 5.02), b.at(lane + 0.3, 5.3), a.at(lane + 0.3, 5.3)], "plain", times(c, 0.55));
    }
    const lit = { dim: 0.8, phase: (Math.round((d - quarter.from) / step) % 2) / 2 };
    for (const s of [-1, 1]) skin.quad([inner(s * 1.35, 5.6, 0.25), inner(s * 1.35, 5.6, 0.5), inner(0, 5.6, 0.85), inner(0, 5.6, 0.6)], "plain", rgb(0xffc53a), lit);
    for (const lane of [-2.6, 2.6]) {
      skin.quad([a.at(lane - 0.22, 5.62), a.at(lane + 0.22, 5.62), b.at(lane + 0.22, 5.62), b.at(lane - 0.22, 5.62)].map((p, i): P3 => (i > 1 ? [p[0] * 0.75 + a.at(lane, 5.62)[0] * 0.25, p[1], p[2] * 0.75 + a.at(lane, 5.62)[2] * 0.25] : p)), "plain", [0.9, 0.95, 1]);
      halo.strip([[{ p: a.at(lane - 1.6, 0.13), c: [0, 0, 0] }, { p: a.at(lane, 0.13), c: [0.05, 0.06, 0.08] }, { p: a.at(lane + 1.6, 0.13), c: [0, 0, 0] }], [{ p: b.at(lane - 1.6, 0.13), c: [0, 0, 0] }, { p: b.at(lane, 0.13), c: [0.05, 0.06, 0.08] }, { p: b.at(lane + 1.6, 0.13), c: [0, 0, 0] }]]);
    }
  }
}

/** Light in the air in front of each programme. */
const glare: Record<string, RGB> = { idol: [0.16, 0.03, 0.1], hungry: [0.02, 0.14, 0.09], soup: [0.16, 0.09, 0.02], shoes: [0.1, 0.03, 0.14] };
/** A house at the big crossing: screens as large as it can carry, neon along
 * every floor above, and everybody who waits in front of it. `video` is the
 * same house, built with the sheet of the programmes. */
function screens(h: House, video: House, stands: Stand[]) {
  const { front, street, top, lot, random } = h,
    { wide } = front,
    w = Math.min(wide - 0.5, 12.5);
  let y = street + 5.9;
  for (let k = 0; k < 3 && w > 4; k++) {
    const high = Math.min(w * 0.746, top - y - 0.5);
    if (high < 3.4) break;
    const size = high / 0.746,
      [a, b] = [(wide - size) / 2, (wide + size) / 2],
      show = showNames[(Math.floor(lot.d / 9) + (lot.side > 0 ? 2 : 0) + k) % showNames.length];
    h.crate(a - 0.22, b + 0.22, y - 0.22, y + high + 0.22, 0, 0.42, "plain", INK, INK);
    video.band(a, b, y, y + high, 0.45, show, null, { pair: true }, undefined, 0.96);
    // A frame of bulbs, every other one at a time.
    h.small(() => {
      for (let s = a, i = 0; s < b - 0.3; s += 0.9, i++)
        for (const at of [y - 0.21, y + high + 0.02]) h.band(s + 0.2, s + 0.6, at, at + 0.2, 0.47, "plain", rgb(0xffe07a), { dim: 0.9, phase: (i % 2) / 2 }, undefined, 6);
    });
    h.shine((a + b) / 2, y + high / 2, 0.9, size * 0.72, high * 0.85, glare[show], 12);
    y += high + 0.9;
  }
  const c = rgb(lot.seed % 2 ? 0xff3f9f : 0x38ffb0);
  for (let at = y, j = 0; at < top - 1; at += 2.6, j++) h.band(0.3, wide - 0.3, at, at + 0.18, 0.2, "plain", c, { dim: 0.7, phase: (j % 2) / 2 }, undefined, 6);

  // The pavement: a taxi here and there, and ants with umbrellas in between.
  const line = 0.55 + lot.yard,
    taxi = wide > 7.5 && lot.seed % 3 !== 1 ? 1.2 + random() * (wide - 7) : -9;
  if (taxi > 0) cab(h, taxi, line + 2.2);
  for (let row = 0; row < 4; row++)
    for (let s = 0.7 + random() * 0.8; s < wide - 0.6; s += 1.15 + random() * 0.8) {
      const o = line + row * 1.05 + random() * 0.4;
      if (row > 1 && s > taxi - 0.8 && s < taxi + 5.2) continue;
      const p = front.p(s, street + 0.12, o),
        n = front.at(s);
      if (clearance(p[0], p[2], street - 1, street + 1) < 1.5) continue;
      stands.push({ x: p[0], y: p[1], z: p[2], yaw: Math.atan2(n.nx, n.nz) + (random() - 0.5) * 0.9 });
    }
}
/** A taxi with its lamp on, waiting for six feet at once. */
function cab(h: House, s: number, o: number) {
  const y = h.street + 0.12,
    paint = rgb(h.pick([0xffb81e, 0x1fc48a, 0xff4f8a])),
    dark = times(paint, 0.72);
  for (const at of [0.55, 3.15]) for (const side of [0, 1.42]) h.crate(s + at, s + at + 0.72, y, y + 0.66, o + side, o + side + 0.3, "plain", INK, INK);
  h.crate(s, s + 4.4, y + 0.3, y + 0.98, o, o + 1.72, "plain", paint, dark);
  h.band(s + 0.05, s + 4.35, y + 0.6, y + 0.74, o + 1.74, "plain", rgb(0xfff3d6), undefined, undefined, 1.6);
  h.crate(s + 0.9, s + 3.5, y + 0.98, y + 1.62, o + 0.14, o + 1.58, "plain", paint, dark);
  for (const [a, b] of [[1.02, 2.12], [2.26, 3.38]]) h.band(s + a, s + b, y + 1.04, y + 1.52, o + 1.6, "telly", null, undefined, [0.1, 0.9, 0.12, 0.5], 0.9);
  h.crate(s + 1.75, s + 2.65, y + 1.62, y + 1.98, o + 0.6, o + 1.1, "plain", rgb(0xfff27a), rgb(0xfff27a), { dim: 0.5 });
  for (const at of [0.02, 4.1]) h.band(s + at, s + at + 0.28, y + 0.62, y + 0.86, o + 1.75, "plain", null, undefined, undefined, at < 1 ? 1 : 0.5);
  h.shine(s + 2.2, y + 1.7, o + 0.9, 1.8, 1, [0.12, 0.1, 0.03]);
}
/** The one arrow of a bend, made by the best house of its corner, right where a
 * driver looks on the way in. Without such a house it stands on two posts. */
function pointer(plan: StreetPlan, i: number, name: DistrictName, skin: Skin, video: Skin, halo: Glow, owners: Map<Lot, House>) {
  const bend = plan.bends[i],
    lot = plan.lots.find((l) => l.star && l.bend === i),
    tile = "arrow " + (video.tiles.has("arrow " + name) ? name : name === "roof" ? "ramen" : "karaoke"),
    cut: Cut = bend.degrees > 0 ? [0, 1, 0, 1] : [1, 0, 0, 1],
    light = times(rgb(districts[name].light), 0.16);
  const h = lot && owners.get(lot);
  if (h) {
    const { wide } = h.front,
      w = Math.min(12.5, Math.max(8.6, wide + 1)),
      high = w * 0.365,
      y = h.street + 4.9,
      [a, b] = [wide / 2 - w / 2, wide / 2 + w / 2],
      glow = districts[name].light,
      big = new House(video, halo, [], h.lot, WHITE);
    // The front behind it is bright and busy. A dark board keeps it quiet.
    h.crate(a - 0.5, b + 0.5, y - 0.45, y + high + 0.45, 0.5, 1.5, "plain", INK, INK);
    for (const at of [y - 0.42, y + high + 0.24]) h.band(a - 0.45, b + 0.45, at, at + 0.18, 1.53, "plain", rgb(glow), undefined, undefined, 7);
    for (const s of [a - 0.45, b + 0.27]) h.band(s, s + 0.18, y - 0.4, y + high + 0.4, 1.53, "plain", rgb(glow), undefined, undefined, 7);
    big.band(a, b, y, y + high, 1.56, tile, null, { pair: true }, cut);
    h.shine(wide / 2, y + high / 2, 1.7, w * 0.72, high * 1.25, light, 14);
    return;
  }
  // The spot on the outer kerb that lies straight ahead, and clear of every
  // alley, its mouth included.
  const t = mod(bend.from - 6) / lap,
    eye = curve.getPointAt(t),
    f = curve.getTangentAt(t),
    side = bend.degrees > 0 ? -1 : 1;
  let [best, most]: [P3 | null, number] = [null, 0.86];
  for (let d = bend.from; d <= bend.to + 12; d += 2) {
    const u = mod(d) / lap,
      p = curve.getPointAt(u),
      g = curve.getTangentAt(u),
      e = edges(u),
      v = verge(u),
      lane = side < 0 ? -(e.left + v.left + 1.5) : e.right + v.right + 1.5,
      at: P3 = [p.x - g.z * lane, laneHeight(u, lane), p.z + g.x * lane],
      far = Math.hypot(at[0] - eye.x, at[2] - eye.z),
      ahead = ((at[0] - eye.x) * f.x + (at[2] - eye.z) * f.z) / far;
    const alley = forks.some((f) => Array.from({ length: 61 }, (_, k) => f.point(k / 60)).some((q) => Math.abs(q.y - at[1]) < 8 && Math.hypot(q.x - at[0], q.z - at[2]) < f.half + 4.5));
    if (ahead > most && !alley) [best, most] = [at, ahead];
  }
  if (!best) return;
  const [x, y, z] = best,
    n = Math.hypot(eye.x - x, eye.z - z),
    [nx, nz] = [(eye.x - x) / n, (eye.z - z) / n],
    w = 6.2,
    high = w * 0.365,
    // Left to right as the driver sees it.
    at = (a: number, up: number, o = 0): P3 => [x + nz * a + nx * o, y + up, z - nx * a + nz * o];
  for (const a of [-w * 0.3, w * 0.24]) for (const [da, o] of [[0.16, 0], [0, 0.16]]) skin.quad([at(a - da, -0.6, -0.1 - o), at(a + da, -0.6, -0.1 + o), at(a + da, 2.4, -0.1 + o), at(a - da, 2.4, -0.1 - o)], "plain", INK);
  video.quad([at(-w / 2, 1.7), at(w / 2, 1.7), at(w / 2, 1.7 + high), at(-w / 2, 1.7 + high)], tile, WHITE, { pair: true }, cut);
  halo.disc(at(0, 1.7 + high / 2, 0.15), [nz * w * 0.6, 0, -nx * w * 0.6], [0, high * 0.9, 0], light, 12);
}

/** Zebra stripes on all sides of the crossing, and two that run across it. */
function zebra(quarter: Quarter, skin: Skin) {
  const paint = (d: number, lane: number, along: number, across: number, slant: number) => {
    const corner = (a: number, b: number): P3 => {
      const at = d + a,
        t = mod(at) / lap,
        p = curve.getPointAt(t),
        f = curve.getTangentAt(t),
        x = lane + b + a * slant;
      return [p.x - f.z * x, laneHeight(t, x) + 0.112, p.z + f.x * x];
    };
    skin.quad([corner(-along, -across), corner(-along, across), corner(along, across), corner(along, -across)], "plain", [0.72, 0.69, 0.62]);
  };
  // One before, one behind, and the scramble in between, both ways at once.
  const [first, last] = [quarter.from + 20, quarter.to - 13],
    middle = (first + last) / 2 + 9;
  for (const d of [first, last, middle]) {
    const e = edges(mod(d) / lap);
    for (let lane = -e.left + 1; lane < e.right - 0.6; lane += 1.5) {
      if (d !== middle) paint(d, lane, 2.1, 0.42, 0);
      else for (const s of [-1, 1]) paint(d + s * lane * 0.95, lane, 1.7, 0.42, 0);
    }
  }
}

/** Life in the street under the leap: a night market, all roofs and lanterns,
 * because it is only ever seen from above. */
function market(plan: StreetPlan, skin: Skin, halo: Glow) {
  const random = mulberry32(31);
  for (const { edge, place } of plan.paving) {
    // Under a leap, and on the roof behind the tables of the kitchen.
    if (place !== "leap" && place !== "roof") continue;
    for (let i = 1; i + 1 < edge.length; i += 2) {
      const { x, y, z, toX, toZ, d } = edge[i],
        wide = Math.hypot(toX - x, toZ - z),
        over = laneHeight(mod(d) / lap, 0) - y,
        past = d > lap / 2 ? d - lap : d;
      if (place === "leap" ? over < 7.5 : past < 30 || past > 88 || wide < 6 || i % 4 !== 1) continue;
      const [ox, oz] = [(toX - x) / wide, (toZ - z) / wide],
        next = edge[i + 1],
        n = Math.hypot(next.x - x, next.z - z) || 1,
        [ax, az] = [(next.x - x) / n, (next.z - z) / n];
      const at = (a: number, o: number, up: number): P3 => [x + ax * a + ox * o, y + up, z + az * a + oz * o];
      // Stalls with striped roofs down the middle, each with its own light.
      const warm = rgb([0xffa04a, 0xff5a4a, 0xffd06a, 0x7adfff, 0xff7ab8][Math.floor(random() * 5)]),
        [o0, o1] = [1.3 + random() * 0.5, 3.7];
      for (let k = 0; k < 4; k++) {
        const c = k % 2 ? rgb(0xfff3d6) : warm,
          [a, b] = [-1.2 + k * 0.6, -0.6 + k * 0.6];
        skin.quad([at(a, o0, 2.3), at(b, o0, 2.3), at(b, (o0 + o1) / 2, 2.9), at(a, (o0 + o1) / 2, 2.9)], "plain", times(c, 0.85));
        skin.quad([at(a, (o0 + o1) / 2, 2.9), at(b, (o0 + o1) / 2, 2.9), at(b, o1, 2.3), at(a, o1, 2.3)], "plain", times(c, 0.6));
      }
      skin.quad([at(-1.1, o1, 0), at(1.1, o1, 0), at(1.1, o1, 2.2), at(-1.1, o1, 2.2)], ["shop ramen", "shop cats", "shop mart"][i % 3], times(WHITE, 0.8), undefined, [0.05, 0.4, 0, 0.6]);
      halo.disc(at(0, 5, 0.2), [ax * 3, 0, az * 3], [ox * 3.2, 0, oz * 3.2], times(warm, 0.42));
      // Lanterns from house to house, well below whoever flies over them.
      if (i % 4 === 1 && over > 13)
        for (let k = 0; k < 6; k++) {
          const p = at(0, ((k + 0.5) * wide) / 6, 6.4 - 0.5 * Math.sin((k / 6) * Math.PI)),
            c = rgb(k % 3 ? 0xff4a34 : 0xffe2a8);
          for (const [dx, dz] of [[0.42, 0], [0, 0.42]]) skin.quad([[p[0] - dx, p[1] - 0.5, p[2] - dz], [p[0] + dx, p[1] - 0.5, p[2] + dz], [p[0] + dx, p[1] + 0.5, p[2] + dz], [p[0] - dx, p[1] + 0.5, p[2] - dz]], "plain", c);
          skin.quad([[p[0] - 0.42, p[1] + 0.5, p[2] - 0.42], [p[0] + 0.42, p[1] + 0.5, p[2] - 0.42], [p[0] + 0.42, p[1] + 0.5, p[2] + 0.42], [p[0] - 0.42, p[1] + 0.5, p[2] + 0.42]], "plain", times(c, 0.8));
        }
    }
  }
}

/** Rolling shutters across the mouth of an alley. On a lap that opens it they
 * rattle up as somebody comes near, and come down again behind him: so the
 * player sees it happen, also behind a leader who was here before. */
function shutters(plan: StreetPlan, skin: Skin, paint: T.Material, scene: T.Scene) {
  const doors = plan.gates.map(({ front, side, laps }) => {
    const own = new Skin(skin.tiles),
      halo = new Glow(),
      street = Math.max(...front.map((p) => p.street)),
      foot = Math.min(...front.map((p) => p.street)) - 0.3;
    const lot = line(front, side, street, foot, 1);
    const [door, beam] = [own, skin].map((s) => new House(s, halo, [], lot, [1.15, 0.95, 1])),
      { wide } = door.front,
      n = Math.max(1, Math.round(wide / 5.6)),
      top = street + 5.3;
    for (let i = 0; i < n; i++) door.crate((i * wide) / n + 0.08, ((i + 1) * wide) / n - 0.08, foot, top, -0.1, 0.02, i % 2 ? "gate paw" : "gate", rgb(0xfff0ff), INK);
    // The beam they hang from stays, with its lamps.
    beam.crate(0, wide, top, top + 0.95, -0.25, 0.3, "wood", rgb(0xc4553c), rgb(0x7d2f3a), undefined, [0, 1, 0, 0.24]);
    beam.crate(0, wide, top + 0.95, top + 1.1, -0.4, 0.45, "plain", rgb(0xffc53a), rgb(0xffc53a));
    for (let s = 0.7, i = 0; s < wide - 0.3; s += 1.4, i++) beam.band(s - 0.16, s + 0.16, top + 0.3, top + 0.62, 0.33, "plain", null, { dim: 0.7, phase: (i % 2) / 2 }, undefined, 0.95);
    // It rolls up towards its own upper edge.
    const mesh = new T.Mesh(own.houses.finish().translate(0, -top, 0), paint);
    mesh.position.y = top;
    mesh.name = "Rolling shutter";
    scene.add(mesh);
    const mid = front[Math.floor(front.length / 2)];
    return { mesh, laps, top, x: mid.x, z: mid.z, up: 0, wait: 0 };
  });
  return (dt: number, lap: number) => {
    for (const door of doors) {
      const { mesh, laps } = door,
        open = laps.includes(lap);
      // The player comes first in this list and gets the earlier start.
      const near = startClock.karts.some((k, i) => Math.hypot(k.x - door.x, k.z - door.z) < (i ? 34 : 50));
      door.wait = open && near ? 1.2 : door.wait - dt;
      door.up = Math.min(1, Math.max(0, door.up + (open && door.wait > 0 ? dt / 0.9 : -dt / 1.5)));
      const rattle = door.up > 0 && door.up < 1 ? 0.05 * Math.sin(door.up * 130) : 0;
      mesh.visible = door.up < 1;
      mesh.scale.y = Math.max(0.02, 1 - door.up * (2 - door.up));
      mesh.position.y = door.top + rattle;
      mesh.userData.passable = open;
    }
  };
}

/** The corners' light on the road itself: a breath of colour, strongest at the
 * outside, where the best front stands. The road stays calm. */
function roadLight(plan: StreetPlan, names: DistrictName[], halo: Glow) {
  plan.bends.forEach((b, i) => {
    const color = rgb(districts[names[i]].light),
      rows: { p: P3; c: RGB }[][] = [],
      [from, to] = [b.from - 16, b.to + 14];
    for (let d = from; d <= to; d += 2.5) {
      const t = mod(d) / lap,
        p = curve.getPointAt(t),
        f = curve.getTangentAt(t),
        e = edges(t),
        v = verge(t),
        [left, right] = [-(e.left + v.left), e.right + v.right];
      const flying = mod(d) > flight.ramp - 8 && mod(d) < flight.end + 8,
        fade = flying ? 0 : Math.max(0, Math.min(1, (d - from) / 14, (to - d) / 12));
      rows.push(
        [0, 0.25, 0.5, 0.75, 1].map((u) => {
          const lane = left + u * (right - left),
            outer = b.degrees > 0 ? 1 - u : u;
          return { p: [p.x - f.z * lane, laneHeight(t, lane) + 0.14, p.z + f.x * lane], c: times(color, 0.05 * outer ** 2 * fade) };
        }),
      );
    }
    halo.strip(rows);
  });
}

function ground(plan: StreetPlan, names: DistrictName[], skin: Skin) {
  for (const { edge, deck, place } of plan.paving)
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1], edge[i]],
        light = deck ? rgb(0xff7a52) : place === "park" ? rgb(0xa8a0c8) : lightAt(plan, names, a.d).color,
        // The canyon's street is wide and seen from above, by its own lamps.
        wide = Math.hypot(a.toX - a.x, a.toZ - a.z) > 5;
      const near = times([light[0] + 0.08, light[1] + 0.06, light[2] + 0.12], wide ? 0.42 : 0.3),
        far = times(near, 1.7),
        half = (i % 2) / 2;
      skin.quad([[b.x, b.y, b.z], [a.x, a.y, a.z], [a.toX, a.y, a.toZ], [b.toX, b.y, b.toZ]], "slabs", [near, near, far, far], undefined, [half, half + 0.5, 0, Math.min(1, Math.hypot(a.toX - a.x, a.toZ - a.z) / 4)]);
      // The step down to the road, so that nothing floats.
      skin.quad([[a.x, a.y - 1.4, a.z], [b.x, b.y - 1.4, b.z], [b.x, b.y, b.z], [a.x, a.y, a.z]], "plain", INK);
    }
  const { x, z, cell, cols, rows, y } = plan.ground;
  for (let j = 0; j + 1 < rows; j++)
    for (let i = 0; i + 1 < cols; i++) {
      // Flat terraces. A slope between two streets would be a cliff.
      const own = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]],
        level = Math.min(...own.map(([a, b]) => y[b * cols + a])),
        p = own.map(([a, b]): P3 => [x + a * cell, level, z + b * cell]);
      if (level === level) skin.quad(p, "slabs", [0.07, 0.054, 0.12]);
    }
}
/** Something shines on two of three houses in the distance, as large as they
 * are: a sign down the wall, or a name along the roof. */
function brighten(t: StreetPlan["towers"][number], corners: number[][], skin: Skin) {
  const random = mulberry32(t.seed),
    side = Math.floor(random() * 4),
    pick = (list: string[]) => list[Math.floor(random() * list.length)];
  if (random() > 0.66) return;
  for (const i of [side, (side + 1 + Math.floor(random() * 2)) % 4]) {
    const [a, b] = [corners[i], corners[(i + 1) % 4]],
      [nx, nz] = [(a[1] - b[1]) / (2 * t.half), (b[0] - a[0]) / (2 * t.half)],
      at = (u: number, h: number): P3 => [a[0] + (b[0] - a[0]) * u + nx * 0.25, h, a[1] + (b[1] - a[1]) * u + nz * 0.25],
      beat = random() < 0.5 ? { dim: 0.55, phase: random() < 0.5 ? 0 : 0.5 } : undefined;
    let [tile, u0, u1, y0, y1, cut]: [string, number, number, number, number, Cut] = ["shop " + pick(shopNames), 0.15, 0.85, t.top + 0.6, 0, [0, 1, 1 - 92 / 316, 1]];
    y1 = y0 + 1.4 * t.half * (92 / 504);
    if (random() < 0.6) {
      const high = Math.min(20, (t.top - t.foot) * 0.6),
        w = (high * 0.209) / (2 * t.half);
      u0 = random() < 0.5 ? 0.06 : 0.94 - w;
      [tile, u1, y0, y1, cut] = ["sign " + pick(columnNames), u0 + w, t.top - 2 - high, t.top - 2, [0, 1, 0, 1]];
    }
    skin.quad([at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1)], tile, times(WHITE, 0.8), beat, cut);
  }
}
function skyline(plan: StreetPlan, skin: Skin) {
  for (const t of plan.towers) {
    const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => [t.x + i * t.half, t.z + j * t.half]),
      n = 1 + (t.seed % 2);
    for (let i = 0; i < 4; i++) {
      const [a, b] = [c[i], c[(i + 1) % 4]],
        at = (u: number, h: number): P3 => [a[0] + (b[0] - a[0]) * u, h, a[1] + (b[1] - a[1]) * u];
      for (let y = t.foot, j = 0; y < t.top; y += 14, j++) {
        const y1 = Math.min(t.top, y + 14);
        for (let k = 0; k < n; k++)
          skin.quad([at(k / n, y), at((k + 1) / n, y), at((k + 1) / n, y1), at(k / n, y1)], "tower" + ((t.seed + i + j + k) % 2), times(WHITE, [0.62, 0.42, 0.5, 0.74][i]), undefined, [0, 1, 0, (y1 - y) / 14]);
      }
    }
    skin.quad(c.map(([x, z]): P3 => [x, t.top, z]), "roof", [0.05, 0.045, 0.1]);
    brighten(t, c, skin);
    // A red eye on the highest, for the ones who fly.
    if (t.top - t.foot > 62)
      for (const [w, d] of [[0.5, 0], [0, 0.5]])
        skin.quad([[t.x - w, t.top, t.z - d], [t.x + w, t.top, t.z + d], [t.x + w, t.top + 5, t.z + d], [t.x - w, t.top + 5, t.z - d]], "plain", [1, 0.12, 0.2], { dim: 0.85 });
  }
}

export async function nightStreet(scene: T.Scene, wishes: Wishes & Partial<Town> = {}) {
  scene.background = new T.Color(0x362b61);
  scene.fog = new T.Fog(0x362b61, 31, 214);
  const { names } = townPlan({ quarters: wishes.quarters ?? [], streets: wishes.streets }),
    plan = planStreet(wishes),
    { map, tiles } = paintStreet();
  const skin = new Skin(tiles),
    halo = new Glow(),
    kerb = new Kerb(),
    seats: Seat[] = [],
    stands: Stand[] = [],
    // Screens and arrows have a sheet of their own.
    shows = paintShows(),
    video = new Skin(shows.tiles, shows.pair);
  ground(plan, names, skin);
  skyline(plan, skin);
  const owners = new Map<Lot, House>();
  for (const lot of plan.lots) {
    const { theme, near, color } = lot.deck ? { theme: null, near: 0, color: rgb(0xff7a52) } : lightAt(plan, names, lot.d),
      wet = lot.place === "water",
      mine = wet && !lot.star ? drowned : near > 0.35 ? theme : null;
    const random = mulberry32(lot.seed + 1),
      count = lot.wide > 5 ? Math.max(1, Math.round(lot.wide / 9)) : 0,
      shops = Array.from({ length: count }, () => kerb.next(lot, mine, random));
    const h = new House(skin, halo, seats, lot, wet ? mix(rgb(drowned.light), color, 0.3) : mix(rgb(glow[shops[0] ?? "ramen"]), color, mine ? 0.75 : 0.25), wet ? [0.55, 0.92, 1] : WHITE);
    // Every third corner has a big cat, right where you look.
    if (lot.star && lot.bend % 3 === 0 && lot.place !== "leap") h.shrine(h.front.wide / 2);
    if (lot.star && theme && !lot.crossing) star(h, theme);
    else {
      dress(h, mine, shops);
      if (!lot.crossing) h.small(() => things(h));
    }
    owners.set(lot, h);
    if (lot.crossing) screens(h, new House(video, halo, seats, lot, WHITE), stands);
    // Now and then a big cat sits up on the edge of a roof.
    if (lot.seed % 7 === 0 && lot.floors < 8 && h.above(3.4)) h.seat(h.front.wide * 0.5, h.top, -0.7, 2.6);
  }
  for (const [i, { place, side, line: front, foot }] of plan.rims.entries()) {
    const h = new House(skin, halo, seats, line(front, side, front[0].street, foot, 40 + i * 7), rgb(place === "roof" ? 0xffb070 : 0xb0a8ff), WHITE, true);
    if (place === "roof") roofDeck(h, i, plan.view);
    else carPark(h, i);
  }
  for (const quarter of wishes.quarters ?? []) {
    if (quarter.kind === "park") ceiling(quarter, skin, halo);
    if (quarter.kind === "crossing") zebra(quarter, skin);
  }
  names.forEach((name, i) => pointer(plan, i, name, skin, video, halo, owners));
  market(plan, skin, halo);
  overhead(plan, names, skin, halo, seats);
  roadLight(plan, names, halo);

  const now = { value: 0 };
  const paper = (map: T.Texture) => {
    const m = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide, toneMapped: false });
    m.onBeforeCompile = (prog) => {
      prog.uniforms.now = now;
      prog.vertexShader =
        "attribute vec3 beat;\nuniform float now;\n" +
        prog.vertexShader
          .replace("#include <uv_vertex>", "#include <uv_vertex>\n  float off = step(0., sin(now + beat.z * 6.2832));\n  vMapUv.x += beat.x * off;")
          .replace("#include <color_vertex>", "#include <color_vertex>\n  vColor.rgb *= 1. - beat.y * off;");
    };
    m.customProgramCacheKey = () => "night street";
    return m;
  };
  const paint = paper(map);
  const screen = paper(shows.map);
  // Arrows are cut out of their field.
  screen.alphaTest = 0.5;
  const signs = new T.Mesh(video.houses.finish(), screen);
  signs.name = "Screens and arrows";
  scene.add(signs);
  const roll = shutters(plan, skin, paint, scene);
  const houses = new T.Mesh(skin.houses.finish(), paint),
    small = new T.Mesh(skin.small.finish(), paint);
  houses.name = "Night street";
  small.name = "Night street, small things";
  // Metres. See installSectors().
  small.userData.reach = 75;
  const light = halo.mesh("Street glow");
  light.userData.passable = true;
  light.userData.reach = 150;
  scene.add(houses, small, light);
  const wave = luckyCats(scene, seats),
    wait = crowd(scene, stands),
    calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (dt: number, _player: T.Vector3, time: number, lap = 1) => {
    // Two beats of the song make one blink.
    if (!calm) now.value = (time * 9.33) % (Math.PI * 2);
    wave(calm ? 0 : time);
    wait(calm ? 0 : time);
    roll(dt, lap);
  };
}
