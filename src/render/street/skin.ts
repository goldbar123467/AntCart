import * as T from "three";
import { PAIR, type Tile } from "./sheet";

// The builder's tools for the town: quads that wear a piece of a painted sheet
// and carry their own light, and light that is added to the picture.

export type RGB = readonly [number, number, number];
export type P3 = [number, number, number];
export type Cut = [left: number, right: number, bottom: number, top: number];
export const rgb = (hex: number): RGB => new T.Color(hex).toArray() as unknown as RGB;
export const times = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
export const mix = (a: RGB, b: RGB, u: number): RGB => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export const WHITE: RGB = [1, 1, 1],
  INK = rgb(0x15112b);

/** What a surface does in time with the music: change to the picture beside it,
 * or go dim every other beat. `phase` 0.5 answers the ones with 0. */
export interface Beat {
  pair?: boolean;
  dim?: number;
  phase?: number;
}

export class Sheet {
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
export class Skin {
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
export class Glow {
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
