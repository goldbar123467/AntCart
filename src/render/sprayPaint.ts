import * as T from "three";
import { loadDesign, wornDesign, type Design, type Piece } from "../game/economy/designs";
import { chassisIds, fittedIn, slotsOf, type Loadout } from "../game/kartParts";
import { hideMarks, skinOf, sprayRacer, type Mark, type Skin } from "./racerBatch";

// Spray paint on a kart. The body panels of a racer have a place on one square
// sheet (`unwrap` in scripts/inkform.py). Everything here paints that sheet, but it
// thinks in metres on the kart and not in pixels: a stamp is a ball round the point
// that was hit, and every pixel of the sheet knows where on the kart it lies. So a
// line has the same width on every panel, runs across a seam as if there were none,
// and stops where the panel turns away or another part stands in front.
//
// It runs on the processor. A brush touches a few thousand pixels, undo and saving
// need them there anyway, and a test can check it without a graphics card. Only the
// changed corner of the sheet travels to the card, see SheetTexture.

export type Vec = readonly [number, number, number];
export type Rgb = readonly [number, number, number];

/** Paint goes this many pixels over the edge of a piece, so that no seam shows
 * through when the card blurs neighbours together. The gap is five wide at 2048. */
const BLEED = 2;
const TILE = 64;

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const less = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export interface Hit {
  /** Which triangle of the skin. */
  face: number;
  at: Vec;
  normal: Vec;
  distance: number;
  sprayable: boolean;
}

/** The first thing a ray meets. Twenty thousand triangles take a fraction of a
 * millisecond, so there is no tree to keep. `only` limits it to body panels. */
export function cast(skin: Skin, from: Vec, way: Vec, only = false): Hit | null {
  const p = skin.position;
  let face = -1,
    best = Infinity,
    bu = 0,
    bv = 0;
  for (let i = 0, o = 0; i < skin.count; i++, o += 9) {
    if (only && !skin.sprayable[i]) continue;
    const ax = p[o], ay = p[o + 1], az = p[o + 2];
    const e1x = p[o + 3] - ax, e1y = p[o + 4] - ay, e1z = p[o + 5] - az;
    const e2x = p[o + 6] - ax, e2y = p[o + 7] - ay, e2z = p[o + 8] - az;
    const hx = way[1] * e2z - way[2] * e2y, hy = way[2] * e2x - way[0] * e2z, hz = way[0] * e2y - way[1] * e2x;
    const det = e1x * hx + e1y * hy + e1z * hz;
    // Only fronts count, as on the screen.
    if (det < 1e-12) continue;
    const sx = from[0] - ax, sy = from[1] - ay, sz = from[2] - az;
    const u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
    const v = (way[0] * qx + way[1] * qy + way[2] * qz) / det;
    if (v < 0 || u + v > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (t > 1e-4 && t < best) (best = t), (face = i), (bu = u), (bv = v);
  }
  if (face < 0) return null;
  const n = skin.normal,
    o = face * 9,
    w = 1 - bu - bv;
  const normal = unit([0, 1, 2].map((k) => n[o + k] * w + n[o + 3 + k] * bu + n[o + 6 + k] * bv) as unknown as Vec);
  return { face, at: plus(from, way, best), normal, distance: best, sprayable: !!skin.sprayable[face] };
}

/** What a lens, or a picture held against the kart, can see. Without it paint
 * would go through the driver and land on the seat. */
export class Sight {
  private readonly depth: Float32Array;
  readonly wide: number;
  readonly high: number;
  /** `matrix` takes kart space to the screen, by columns as Three keeps it. */
  constructor(skin: Skin, private readonly matrix: ArrayLike<number>, size: number, aspect = 1) {
    this.wide = Math.round(aspect > 1 ? size : size * aspect);
    this.high = Math.round(aspect > 1 ? size / aspect : size);
    this.depth = new Float32Array(this.wide * this.high).fill(Infinity);
    const { depth, wide, high } = this;
    const p = skin.position;
    const s = new Float64Array(9);
    for (let i = 0; i < skin.count; i++) {
      let ahead = true;
      for (let c = 0; c < 3; c++) {
        const o = i * 9 + c * 3;
        if (!this.project(p[o], p[o + 1], p[o + 2], s, c * 3)) ahead = false;
      }
      if (!ahead) continue;
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = s;
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(wide - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(high - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5, py = y + 0.5;
          const u = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) / area;
          const v = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          // One over the distance runs evenly over the screen.
          const near = 1 / (az + u * (bz - az) + v * (cz - az));
          const k = y * wide + x;
          if (near < depth[k]) depth[k] = near;
        }
    }
  }
  private project(x: number, y: number, z: number, out: Float64Array, at: number) {
    const m = this.matrix;
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (w < 0.02) return false;
    out[at] = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) * 0.5 * this.wide;
    out[at + 1] = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * 0.5 * this.high;
    out[at + 2] = 1 / w;
    return true;
  }
  private readonly spot = new Float64Array(3);
  sees(x: number, y: number, z: number): boolean {
    const { spot, wide, high, depth } = this;
    if (!this.project(x, y, z, spot, 0)) return false;
    const far = 1 / spot[2];
    const cx = Math.floor(spot[0]), cy = Math.floor(spot[1]);
    if (cx < 0 || cy < 0 || cx >= wide || cy >= high) return false;
    // A steep panel covers several depths in one pixel. The kindest neighbour counts.
    const slack = 0.012 + far * 0.004;
    for (let j = Math.max(0, cy - 1); j <= Math.min(high - 1, cy + 1); j++)
      for (let i = Math.max(0, cx - 1); i <= Math.min(wide - 1, cx + 1); i++)
        if (far <= depth[j * wide + i] + slack) return depth[cy * wide + cx] === Infinity || far <= depth[cy * wide + cx] + 0.09;
    return false;
  }
}

export interface Brush {
  color: Rgb;
  /** Metres on the panel. */
  radius: number;
  /** Comic dots towards the edge instead of a clean cut. */
  dots: boolean;
  /** Takes paint off instead. */
  thinner?: boolean;
}
/** A picture ready to be laid on, with halves of itself for small sizes. */
export interface Art {
  width: number;
  height: number;
  levels: { width: number; height: number; data: Uint8ClampedArray }[];
}
export interface Lay {
  art: Art;
  at: Vec;
  normal: Vec;
  /** The way up of the picture. It need not lie in the panel. */
  up: Vec;
  /** Metres, for the width of the picture. */
  width: number;
  /** Radians to the left. */
  turn: number;
  /** The picture has a front, on its right. It looks where the kart goes, on both
   * sides. Any other picture stays readable instead. */
  forwards?: boolean;
}
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Tile {
  before: Uint8ClampedArray;
  mask?: Uint8Array;
}
type Tiles = Map<number, Tile>;

/** One sheet of paint for one skin. */
export class SprayPaint {
  readonly pixels: Uint8ClampedArray;
  /** The triangle that a pixel belongs to, counted from 1. */
  private readonly owner: Int32Array;
  /** For each triangle: a corner on the sheet, a corner on the kart, and how the
   * place on the kart changes with one pixel to the right and one pixel down. */
  private readonly maps: Float32Array;
  private readonly flat: Float32Array;
  private readonly bounds: Int16Array;
  private readonly faces: number[] = [];
  private stroke: Tiles | undefined;
  private readonly undone: Tiles[] = [];
  private readonly done: Tiles[] = [];
  private kept = 0;
  /** How many strokes lie on the kart since the room opened. */
  steps = 0;
  private dirty: Box[] = [];

  constructor(readonly skin: Skin, readonly size: number, pixels?: Uint8ClampedArray) {
    this.pixels = pixels ?? new Uint8ClampedArray(size * size * 4);
    this.owner = new Int32Array(size * size);
    this.maps = new Float32Array(skin.count * 11);
    this.flat = new Float32Array(skin.count * 3);
    this.bounds = new Int16Array(skin.count * 4);
    const { position: p, uv, owner, maps, flat, bounds } = Object.assign({ owner: this.owner, maps: this.maps, flat: this.flat, bounds: this.bounds }, skin);
    for (let i = 0; i < skin.count; i++) {
      const o = i * 9;
      const a: Vec = [p[o], p[o + 1], p[o + 2]];
      const e = less([p[o + 3], p[o + 4], p[o + 5]], a), f = less([p[o + 6], p[o + 7], p[o + 8]], a);
      flat.set(unit(cross(e, f)), i * 3);
      if (!skin.sprayable[i]) continue;
      const q = i * 6;
      const ax = uv[q] * size, ay = uv[q + 1] * size;
      const bx = uv[q + 2] * size - ax, by = uv[q + 3] * size - ay, cx = uv[q + 4] * size - ax, cy = uv[q + 5] * size - ay;
      const area = bx * cy - by * cx;
      if (Math.abs(area) < 1e-4) continue;
      this.faces.push(i);
      const m = i * 11;
      maps[m] = ax;
      maps[m + 1] = ay;
      for (let k = 0; k < 3; k++) {
        maps[m + 2 + k] = a[k];
        maps[m + 5 + k] = (e[k] * cy - f[k] * by) / area;
        maps[m + 8 + k] = (f[k] * bx - e[k] * cx) / area;
      }
      const x0 = Math.floor(ax + Math.min(0, bx, cx)), x1 = Math.ceil(ax + Math.max(0, bx, cx));
      const y0 = Math.floor(ay + Math.min(0, by, cy)), y1 = Math.ceil(ay + Math.max(0, by, cy));
      bounds.set([Math.max(0, x0 - BLEED), Math.max(0, y0 - BLEED), Math.min(size - 1, x1 + BLEED), Math.min(size - 1, y1 + BLEED)], i * 4);
      for (let y = Math.max(0, y0); y <= Math.min(size - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(size - 1, x1); x++) {
          const px = x + 0.5 - ax, py = y + 0.5 - ay;
          const u = (px * cy - py * cx) / area, v = (bx * py - by * px) / area;
          if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001 && !owner[y * size + x]) owner[y * size + x] = i + 1;
        }
    }
    this.widen();
  }

  /** Give the bare pixels round each piece to the triangle next to them. */
  private widen() {
    const { owner, size } = this;
    let edge: number[] = [];
    for (let y = 1; y < size - 1; y++)
      for (let k = y * size + 1, end = k + size - 2; k < end; k++)
        if (owner[k] && !(owner[k - 1] && owner[k + 1] && owner[k - size] && owner[k + size])) edge.push(k);
    for (let round = 0; round < BLEED; round++) {
      const next: number[] = [];
      for (const k of edge)
        for (const step of [-1, 1, -size, size]) {
          const n = k + step;
          if (n < 0 || n >= owner.length || owner[n]) continue;
          owner[n] = owner[k];
          next.push(n);
        }
      edge = next;
    }
  }

  /** Whether there is anything to paint at all. */
  get empty() {
    return !this.faces.length;
  }
  get canUndo() {
    return this.done.length > 0;
  }
  get canRedo() {
    return this.undone.length > 0;
  }
  /** Pixels a metre, on average. */
  get density() {
    let sum = 0;
    for (const i of this.faces) sum += 1 / Math.hypot(this.maps[i * 11 + 5], this.maps[i * 11 + 6], this.maps[i * 11 + 7]);
    return sum / Math.max(1, this.faces.length);
  }

  private tile(k: number, mask: boolean): Tile {
    const { size, pixels } = this;
    const across = size / TILE;
    let tile = this.stroke!.get(k);
    if (!tile) {
      const before = new Uint8ClampedArray(TILE * TILE * 4);
      const x = (k % across) * TILE, y = Math.floor(k / across) * TILE;
      for (let j = 0; j < TILE; j++) before.set(pixels.subarray(((y + j) * size + x) * 4, ((y + j) * size + x + TILE) * 4), j * TILE * 4);
      tile = { before };
      this.stroke!.set(k, tile);
    }
    if (mask) tile.mask ??= new Uint8Array(TILE * TILE);
    return tile;
  }

  begin() {
    if (this.stroke) this.end();
    this.stroke = new Map();
  }
  /** Take back what this stroke did so far and keep it open. */
  restart() {
    if (!this.stroke) return this.begin();
    this.swap(this.stroke);
    this.stroke = new Map();
  }
  cancel() {
    if (this.stroke) this.swap(this.stroke);
    this.stroke = undefined;
  }
  /** Close the stroke. Undo takes it back as one. */
  end() {
    const stroke = this.stroke;
    this.stroke = undefined;
    if (!stroke?.size) return false;
    for (const tile of stroke.values()) tile.mask = undefined;
    this.done.push(stroke);
    this.steps++;
    this.undone.length = 0;
    this.kept += stroke.size;
    // The memory for steps back is as large as three whole sheets.
    const most = 3 * (this.size / TILE) ** 2;
    while (this.kept > most && this.done.length > 1) this.kept -= this.done.shift()!.size;
    return true;
  }
  undo() {
    this.cancel();
    const step = this.done.pop();
    if (!step) return false;
    this.kept -= step.size;
    this.steps--;
    this.swap(step);
    this.undone.push(step);
    return true;
  }
  redo() {
    this.cancel();
    const step = this.undone.pop();
    if (!step) return false;
    this.swap(step);
    this.done.push(step);
    this.steps++;
    this.kept += step.size;
    return true;
  }
  /** Trade the pixels on the sheet for the ones that were kept. */
  private swap(tiles: Tiles) {
    const { size, pixels } = this;
    const across = size / TILE;
    for (const [k, tile] of tiles) {
      const x = (k % across) * TILE, y = Math.floor(k / across) * TILE;
      for (let j = 0; j < TILE; j++) {
        const from = ((y + j) * size + x) * 4;
        const row = pixels.slice(from, from + TILE * 4);
        pixels.set(tile.before.subarray(j * TILE * 4, (j + 1) * TILE * 4), from);
        tile.before.set(row, j * TILE * 4);
      }
      this.touch(x, y, TILE, TILE);
    }
  }

  private touch(x: number, y: number, w: number, h: number) {
    for (const box of this.dirty) {
      const x0 = Math.min(box.x, x), y0 = Math.min(box.y, y), x1 = Math.max(box.x + box.w, x + w), y1 = Math.max(box.y + box.h, y + h);
      if ((x1 - x0) * (y1 - y0) > 1.4 * (box.w * box.h + w * h) + 4096) continue;
      Object.assign(box, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
      return;
    }
    if (this.dirty.length < 12) this.dirty.push({ x, y, w, h });
    else {
      const box = this.dirty[0];
      const x1 = Math.max(box.x + box.w, x + w), y1 = Math.max(box.y + box.h, y + h);
      box.x = Math.min(box.x, x);
      box.y = Math.min(box.y, y);
      box.w = x1 - box.x;
      box.h = y1 - box.y;
    }
  }
  /** What changed since the last call. */
  flush(): Box[] {
    const boxes = this.dirty;
    this.dirty = [];
    return boxes;
  }

  /** Walk over every pixel whose place on the kart lies within `reach` of a point.
   * `paint` gets the pixel, its place, its triangle and how wide it is in metres. */
  private around(
    at: Vec, reach: number, faces: Iterable<number>,
    paint: (k: number, x: number, y: number, z: number, face: number, grain: number) => void,
  ) {
    const { bounds, maps, owner, size, skin } = this;
    const p = skin.position;
    const wide = reach + 0.012;
    for (const i of faces) {
      const o = i * 9;
      let apart = false;
      for (let k = 0; k < 3 && !apart; k++)
        apart = Math.min(p[o + k], p[o + 3 + k], p[o + 6 + k]) > at[k] + wide || Math.max(p[o + k], p[o + 3 + k], p[o + 6 + k]) < at[k] - wide;
      if (apart) continue;
      const m = i * 11;
      const ax = maps[m], ay = maps[m + 1];
      const ux = maps[m + 5], uy = maps[m + 6], uz = maps[m + 7], vx = maps[m + 8], vy = maps[m + 9], vz = maps[m + 10];
      const grain = Math.hypot(ux, uy, uz);
      let [x0, y0, x1, y1] = bounds.subarray(i * 4, i * 4 + 4);
      if (Number.isFinite(reach)) {
        // Where the nearest point of the plane lies on the sheet.
        const dx = at[0] - maps[m + 2], dy = at[1] - maps[m + 3], dz = at[2] - maps[m + 4];
        const uu = grain * grain, vv = vx * vx + vy * vy + vz * vz, uv = ux * vx + uy * vy + uz * vz;
        const du = dx * ux + dy * uy + dz * uz, dv = dx * vx + dy * vy + dz * vz;
        const det = uu * vv - uv * uv;
        const cx = ax + (du * vv - dv * uv) / det, cy = ay + (dv * uu - du * uv) / det;
        const r = (reach / Math.sqrt(Math.min(uu, vv))) * 1.15 + 1;
        x0 = Math.max(x0, Math.floor(cx - r));
        x1 = Math.min(x1, Math.ceil(cx + r));
        y0 = Math.max(y0, Math.floor(cy - r));
        y1 = Math.min(y1, Math.ceil(cy + r));
        if (x0 > x1 || y0 > y1) continue;
      }
      let any = false;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const k = y * size + x;
          if (owner[k] !== i + 1) continue;
          const s = x + 0.5 - ax, t = y + 0.5 - ay;
          paint(k, maps[m + 2] + s * ux + t * vx, maps[m + 3] + s * uy + t * vy, maps[m + 4] + s * uz + t * vz, i, grain);
          any = true;
        }
      if (any) this.touch(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }
  }

  /** Lay a colour over what was there when the stroke began. The thickest cover so
   * far counts, so slow hands and many small steps look the same as one quick one. */
  private cover(k: number, amount: number, [r, g, b]: Rgb, thinner: boolean) {
    const { size, pixels } = this;
    const x = k % size, y = (k - x) / size;
    const tile = this.tile(Math.floor(y / TILE) * (size / TILE) + Math.floor(x / TILE), true);
    const at = (y % TILE) * TILE + (x % TILE);
    const now = Math.round(amount * 255);
    const o = k * 4;
    if (now <= tile.mask![at]) {
      // An empty pixel next to paint takes its colour, so the edge does not turn grey.
      if (!thinner && !pixels[o + 3]) (pixels[o] = r), (pixels[o + 1] = g), (pixels[o + 2] = b);
      return;
    }
    tile.mask![at] = now;
    const was = tile.before, q = at * 4;
    const a = now / 255, old = was[q + 3] / 255;
    if (thinner) {
      pixels[o + 3] = Math.round(255 * old * (1 - a));
      return;
    }
    const all = a + old * (1 - a);
    pixels[o] = (r * a + was[q] * old * (1 - a)) / all;
    pixels[o + 1] = (g * a + was[q + 1] * old * (1 - a)) / all;
    pixels[o + 2] = (b * a + was[q + 2] * old * (1 - a)) / all;
    pixels[o + 3] = all * 255;
  }

  /** One puff. `sight` is what the spray can sees, `flip` paints the other side. */
  puff(hit: { at: Vec; normal: Vec }, brush: Brush, sight: Sight | null, flip = false) {
    if (!this.stroke) this.begin();
    const { radius, dots } = brush;
    const side = flip ? -1 : 1;
    const at: Vec = [hit.at[0] * side, hit.at[1], hit.at[2]];
    const n: Vec = [hit.normal[0] * side, hit.normal[1], hit.normal[2]];
    const flat = this.flat;
    const pitch = Math.max(0.0125, radius * 0.24);
    this.around(at, dots ? radius * 1.3 : radius + 0.004, this.faces, (k, x, y, z, i, grain) => {
      const nx = flat[i * 3], ny = flat[i * 3 + 1], nz = flat[i * 3 + 2];
      // Not round a corner, and not on the back of a thin wing.
      if (nx * n[0] + ny * n[1] + nz * n[2] < 0.05) return;
      const d = Math.hypot(x - at[0], y - at[1], z - at[2]);
      let amount: number;
      if (!dots) amount = (radius - d) / grain + 0.5;
      else {
        const solid = radius * 0.5;
        if (d > radius * 1.3) return;
        amount = (solid - d) / grain + 0.5;
        if (amount < 1) {
          // The dots belong to the kart and not to the brush. A stroke that passes
          // twice finds the same ones again.
          const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
          const p = (ax >= ay && ax >= az ? z : x * side) / pitch, q = (ay > ax && ay >= az ? z : y) / pitch;
          const u = (p + q) * 0.7071, v = (p - q) * 0.7071;
          const cu = Math.round(u), cv = Math.round(v);
          const from = Math.hypot(u - cu, v - cv);
          const thick = 1 - (d - solid) / (radius - solid);
          // Further out only a few flecks land.
          const speck = Math.abs(Math.sin(cu * 12.9898 + cv * 78.233) * 43758.5453) % 1;
          const size = thick > 0 ? 0.74 * Math.sqrt(thick) : speck > 0.86 ? 0.17 : 0;
          amount = Math.max(amount, size ? ((size - from) * pitch) / grain + 0.5 : 0);
        }
      }
      if (amount <= -1.2) return;
      if (sight && !sight.sees(x * side, y, z)) return;
      this.cover(k, Math.min(1, Math.max(0, amount)), brush.color, !!brush.thinner);
    });
  }

  /** Paint a whole panel: everything that hangs together without a sharp edge. */
  fill(face: number, color: Rgb, thinner = false) {
    if (!this.stroke) this.begin();
    this.around([0, 0, 0], Infinity, this.panel(face), (k) => this.cover(k, 1, color, thinner));
  }
  /** Paint everything, or take everything off. */
  flood(color: Rgb | null) {
    if (!this.stroke) this.begin();
    this.around([0, 0, 0], Infinity, this.faces, (k) => this.cover(k, 1, color ?? [0, 0, 0], !color));
  }

  private near: Map<number, number[]> | undefined;
  panel(face: number): Set<number> {
    if (!this.near) {
      const p = this.skin.position;
      const spot = (o: number) => `${Math.round(p[o] * 900)},${Math.round(p[o + 1] * 900)},${Math.round(p[o + 2] * 900)}`;
      const edges = new Map<string, number[]>();
      const near = new Map<number, number[]>(this.faces.map((i) => [i, []]));
      for (const i of this.faces) {
        const c = [spot(i * 9), spot(i * 9 + 3), spot(i * 9 + 6)];
        for (let e = 0; e < 3; e++) {
          const a = c[e], b = c[(e + 1) % 3];
          const key = a < b ? a + "|" + b : b + "|" + a;
          const list = edges.get(key) ?? [];
          for (const j of list) near.get(j)!.push(i), near.get(i)!.push(j);
          edges.set(key, [...list, i]);
        }
      }
      this.near = near;
    }
    const facing = (i: number): Vec => [this.flat[i * 3], this.flat[i * 3 + 1], this.flat[i * 3 + 2]];
    const first = facing(face);
    const found = new Set([face]);
    for (const i of found)
      for (const j of this.near.get(i) ?? []) {
        if (found.has(j)) continue;
        const bend = dot(facing(i), facing(j));
        // Round forms bend a little at a time. A bevel belongs to its panel, the
        // side behind it does not.
        if (bend > 0.9 || (bend > 0.62 && dot(first, facing(j)) > 0.6)) found.add(j);
      }
    return found;
  }
  /** Lay a picture on the panel that was hit: in the middle, and two thirds of its
   * width, unless that is higher than the panel. With a `sight` only the part counts
   * that can be seen, and not what lies behind a tyre. */
  centre(hit: Hit, art: Art, up: Vec, sight?: Sight): Lay {
    const n = unit(hit.normal);
    const right = unit(cross(up, n)), above = cross(n, right);
    const p = this.skin.position;
    const range = [Infinity, -Infinity, Infinity, -Infinity];
    for (const i of this.panel(hit.face)) {
      // Not the part of a round pod that has turned away.
      if (dot(n, [this.flat[i * 3], this.flat[i * 3 + 1], this.flat[i * 3 + 2]]) < 0.6) continue;
      for (let c = 0; c < 9; c += 3) {
        const d = less([p[i * 9 + c], p[i * 9 + c + 1], p[i * 9 + c + 2]], hit.at);
        const u = dot(d, right), v = dot(d, above);
        range[0] = Math.min(range[0], u);
        range[1] = Math.max(range[1], u);
        range[2] = Math.min(range[2], v);
        range[3] = Math.max(range[3], v);
      }
    }
    if (sight) {
      const [u0, u1, v0, v1] = range;
      const shown = [Infinity, -Infinity, Infinity, -Infinity];
      for (let i = 0; i < 15; i++)
        for (let j = 0; j < 9; j++) {
          const u = u0 + ((i + 0.5) / 15) * (u1 - u0), v = v0 + ((j + 0.5) / 9) * (v1 - v0);
          const on = cast(this.skin, plus(plus(plus(hit.at, right, u), above, v), n, 0.12), [-n[0], -n[1], -n[2]], true);
          if (!on || on.distance > 0.3 || dot(on.normal, n) < 0.5 || !sight.sees(...on.at)) continue;
          shown[0] = Math.min(shown[0], u - (u1 - u0) / 30);
          shown[1] = Math.max(shown[1], u + (u1 - u0) / 30);
          shown[2] = Math.min(shown[2], v - (v1 - v0) / 18);
          shown[3] = Math.max(shown[3], v + (v1 - v0) / 18);
        }
      if (shown[1] > shown[0]) range.splice(0, 4, ...shown);
    }
    const width = Math.min(1.2, Math.max(0.1, Math.min(((range[1] - range[0]) * 2) / 3, ((range[3] - range[2]) * art.width) / art.height)));
    const middle = plus(plus(hit.at, right, (range[0] + range[1]) / 2), above, (range[2] + range[3]) / 2);
    const found = cast(this.skin, plus(middle, n, 0.12), [-n[0], -n[1], -n[2]]);
    const spot = found?.sprayable && dot(found.normal, n) > 0.5 && found.distance < 0.3 ? found : hit;
    return { art, at: spot.at, normal: spot.normal, up, width, turn: 0 };
  }
  /** The panel at the same place on the other side of the kart. */
  opposite(face: number): number | null {
    const p = this.skin.position, o = face * 9;
    const middle = (i: number): Vec => [0, 1, 2].map((k) => (p[i + k] + p[i + 3 + k] + p[i + 6 + k]) / 3) as unknown as Vec;
    const [x, y, z] = middle(o);
    let best: number | null = null, near = 0.03;
    for (const i of this.faces) {
      if (this.flat[i * 3] * -this.flat[face * 3] + this.flat[i * 3 + 1] * this.flat[face * 3 + 1] + this.flat[i * 3 + 2] * this.flat[face * 3 + 2] < 0.8) continue;
      const [a, b, c] = middle(i * 9);
      const d = Math.hypot(a + x, b - y, c - z);
      if (d < near) (near = d), (best = i);
    }
    return best;
  }

  /** The colour on the sheet, or null where the body shows. */
  colorAt(hit: Hit): Rgb | null {
    const [x, y] = this.pixelAt(hit);
    const o = (y * this.size + x) * 4;
    return this.pixels[o + 3] < 128 ? null : [this.pixels[o], this.pixels[o + 1], this.pixels[o + 2]];
  }
  private pixelAt(hit: Hit): [number, number] {
    const { maps, size } = this;
    const m = hit.face * 11;
    const u: Vec = [maps[m + 5], maps[m + 6], maps[m + 7]], v: Vec = [maps[m + 8], maps[m + 9], maps[m + 10]];
    const d = less(hit.at, [maps[m + 2], maps[m + 3], maps[m + 4]]);
    const uu = dot(u, u), vv = dot(v, v), uv = dot(u, v), det = uu * vv - uv * uv;
    const place = (t: number) => Math.min(size - 1, Math.max(0, Math.floor(t)));
    return [place(maps[m] + (dot(d, u) * vv - dot(d, v) * uv) / det), place(maps[m + 1] + (dot(d, v) * uu - dot(d, u) * uv) / det)];
  }

  /** Lay a picture on the kart, as if it were pressed on from outside. */
  press(lay: Lay, flip = false) {
    if (!this.stroke) this.begin();
    const { art, width } = lay;
    const { right, up, normal, sight, backwards } = sightOf(this.skin, lay);
    const turned = lay.forwards ? backwards : flip;
    const height = (width * art.height) / art.width;
    const side = flip ? -1 : 1;
    const at: Vec = [lay.at[0] * side, lay.at[1], lay.at[2]];
    const flat = this.flat, { pixels, size } = this;
    const reach = Math.hypot(width, height) / 2;
    this.around(at, reach, this.faces, (k, x0, y, z, i, grain) => {
      const x = x0 * side;
      if (flat[i * 3] * side * normal[0] + flat[i * 3 + 1] * normal[1] + flat[i * 3 + 2] * normal[2] < 0.12) return;
      const dx = x - lay.at[0], dy = y - lay.at[1], dz = z - lay.at[2];
      let u = (dx * right[0] + dy * right[1] + dz * right[2]) / width + 0.5;
      const v = 0.5 - (dx * up[0] + dy * up[1] + dz * up[2]) / height;
      if (u < 0 || v < 0 || u > 1 || v > 1) return;
      if (Math.abs(dx * normal[0] + dy * normal[1] + dz * normal[2]) > Math.max(0.12, reach * 0.8) || !sight.sees(x, y, z)) return;
      if (turned) u = 1 - u;
      pick(art, u, v, (grain / width) * art.width);
      const a = taste[3] / 255;
      if (a < 0.004) return;
      const px = k % size, py = (k - px) / size;
      this.tile(Math.floor(py / TILE) * (size / TILE) + Math.floor(px / TILE), false);
      const o = k * 4, old = pixels[o + 3] / 255, all = a + old * (1 - a);
      for (let c = 0; c < 3; c++) pixels[o + c] = (taste[c] * a + pixels[o + c] * old * (1 - a)) / all;
      pixels[o + 3] = all * 255;
    });
  }

  /** Lay paint from an older sheet that belonged to another build of the same
   * piece. Every pixel asks what was on the kart at its place. */
  carry(old: { position: Float32Array; uv: Float32Array; pixels: Uint8ClampedArray; size: number }, region: Box) {
    const CELL = 0.05, cells = new Map<number, number[]>();
    const { position: p, uv } = old;
    const count = p.length / 9;
    const key = (x: number, y: number, z: number) => (x + 100) * 40000 + (y + 100) * 200 + z + 100;
    for (let i = 0; i < count; i++) {
      const range = [0, 1, 2].map((k) => [Math.floor((Math.min(p[i * 9 + k], p[i * 9 + 3 + k], p[i * 9 + 6 + k]) - 0.02) / CELL), Math.floor((Math.max(p[i * 9 + k], p[i * 9 + 3 + k], p[i * 9 + 6 + k]) + 0.02) / CELL)]);
      for (let x = range[0][0]; x <= range[0][1]; x++)
        for (let y = range[1][0]; y <= range[1][1]; y++)
          for (let z = range[2][0]; z <= range[2][1]; z++) {
            const at = key(x, y, z), list = cells.get(at);
            if (list) list.push(i);
            else cells.set(at, [i]);
          }
    }
    const inside = this.faces.filter((i) => {
      const x = this.maps[i * 11], y = this.maps[i * 11 + 1];
      return x >= region.x && y >= region.y && x <= region.x + region.w && y <= region.y + region.h;
    });
    this.around([0, 0, 0], Infinity, inside, (k, x, y, z, face) => {
      let best = 0.02, bu = 0, bv = 0;
      for (const i of cells.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))) ?? []) {
        const o = i * 9;
        const a: Vec = [p[o], p[o + 1], p[o + 2]], e = less([p[o + 3], p[o + 4], p[o + 5]], a), f = less([p[o + 6], p[o + 7], p[o + 8]], a);
        const n = cross(e, f), d = less([x, y, z], a), nn = dot(n, n);
        if (nn < 1e-14 || dot(n, [this.flat[face * 3], this.flat[face * 3 + 1], this.flat[face * 3 + 2]]) / Math.sqrt(nn) < 0.5) continue;
        let s = dot(cross(d, f), n) / nn, t = dot(cross(e, d), n) / nn;
        s = Math.min(1, Math.max(0, s));
        t = Math.min(1 - s, Math.max(0, t));
        const far = Math.hypot(...less(d, plus([e[0] * s, e[1] * s, e[2] * s], f, t)));
        if (far >= best) continue;
        best = far;
        const q = i * 6, w = 1 - s - t;
        bu = uv[q] * w + uv[q + 2] * s + uv[q + 4] * t;
        bv = uv[q + 1] * w + uv[q + 3] * s + uv[q + 5] * t;
      }
      if (best >= 0.02) return;
      const from = (Math.min(old.size - 1, Math.floor(bv * old.size)) * old.size + Math.min(old.size - 1, Math.floor(bu * old.size))) * 4;
      this.pixels.set(old.pixels.subarray(from, from + 4), k * 4);
    });
  }
}

/** Whether a mark of the kart lies on top of a picture. */
export function covered({ marks }: Skin, lay: Lay, mark: Mark): boolean {
  const p = marks[mark];
  const { r, u, n } = frameOf(lay);
  const high = (lay.width * lay.art.height) / lay.art.width;
  for (let i = 0; i < p.length; i += 9)
    // The rim of a patch is blank, so look inside each triangle.
    for (const [a, b, c] of [[1, 1, 1], [3, 1, 1], [1, 3, 1], [1, 1, 3]]) {
      const s = a + b + c;
      const d = less([0, 1, 2].map((k) => (p[i + k] * a + p[i + 3 + k] * b + p[i + 6 + k] * c) / s) as unknown as Vec, lay.at);
      if (Math.abs(dot(d, n)) < 0.15 && Math.abs(dot(d, r)) < lay.width / 2 && Math.abs(dot(d, u)) < high / 2) return true;
    }
  return false;
}
/** The directions of a picture on the kart. */
function frameOf({ normal, up, turn }: Lay) {
  const n = unit(normal);
  let right = cross(up, n);
  if (Math.hypot(...right) < 0.05) right = cross([0, 0, -1], n);
  right = unit(right);
  const c = Math.cos(turn), s = Math.sin(turn);
  const r = plus([right[0] * c, right[1] * c, right[2] * c], cross(n, right), s);
  return { n, right, r, u: cross(n, r) };
}
/** The same, with what can be seen from outside at that place. */
function sightOf(skin: Skin, lay: Lay) {
  const { at, width, art } = lay;
  const { n, right, r, u } = frameOf(lay);
  const half = Math.hypot(width, (width * art.height) / art.width) / 2;
  // A flat view from outside. The depth goes where a lens keeps its distance.
  const eye = plus(at, n, 1.2);
  const m = [
    r[0] / half, u[0] / half, 0, 0, r[1] / half, u[1] / half, 0, 0, r[2] / half, u[2] / half, 0, 0,
    -dot(r, at) / half, -dot(u, at) / half, 0, 1,
  ];
  return { normal: n, right: r, up: u, backwards: right[2] > 0.3, sight: new FlatSight(skin, m, n, eye) };
}
class FlatSight {
  private readonly depth: Float32Array;
  constructor(skin: Skin, private readonly m: number[], private readonly n: Vec, private readonly eye: Vec) {
    const size = 160;
    this.depth = new Float32Array(size * size).fill(Infinity);
    const p = skin.position, s = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < skin.count; i++) {
      // A tyre in front does not cut a sticker, it goes on behind it. Another panel
      // in front does.
      if (!skin.sprayable[i]) continue;
      for (let c = 0; c < 3; c++) this.place(p[i * 9 + c * 3], p[i * 9 + c * 3 + 1], p[i * 9 + c * 3 + 2], s, c * 3);
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = s;
      if (Math.min(az, bz, cz) < 0) continue;
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(size - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(size - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5 - ax, py = y + 0.5 - ay;
          const u = (px * (cy - ay) - py * (cx - ax)) / area, v = ((bx - ax) * py - (by - ay) * px) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const d = az + u * (bz - az) + v * (cz - az);
          if (d < this.depth[y * size + x]) this.depth[y * size + x] = d;
        }
    }
  }
  private place(x: number, y: number, z: number, out: number[], at: number) {
    const m = this.m;
    out[at] = (m[0] * x + m[4] * y + m[8] * z + m[12] + 1) * 80;
    out[at + 1] = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13])) * 80;
    out[at + 2] = (this.eye[0] - x) * this.n[0] + (this.eye[1] - y) * this.n[1] + (this.eye[2] - z) * this.n[2];
  }
  private readonly spot = [0, 0, 0];
  sees(x: number, y: number, z: number) {
    this.place(x, y, z, this.spot, 0);
    const cx = Math.floor(this.spot[0]), cy = Math.floor(this.spot[1]);
    let far = -Infinity;
    for (let j = Math.max(0, cy - 1); j <= Math.min(159, cy + 1); j++)
      for (let i = Math.max(0, cx - 1); i <= Math.min(159, cx + 1); i++) far = Math.max(far, this.depth[j * 160 + i]);
    return this.spot[2] <= far + 0.02;
  }
}

const taste = new Float32Array(4);
/** Read a picture at a place from 0 to 1. `step` is how many of its pixels lie
 * between two pixels of the sheet, which chooses the half that is just right. */
function pick(art: Art, u: number, v: number, step: number) {
  const level = art.levels[Math.min(art.levels.length - 1, Math.max(0, Math.round(Math.log2(Math.max(1, step)))))];
  const x = u * level.width - 0.5, y = v * level.height - 0.5;
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  let r = 0, g = 0, b = 0, a = 0;
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) {
      const cx = Math.min(level.width - 1, Math.max(0, x0 + i)), cy = Math.min(level.height - 1, Math.max(0, y0 + j));
      const o = (cy * level.width + cx) * 4;
      const w = (i ? fx : 1 - fx) * (j ? fy : 1 - fy) * level.data[o + 3];
      r += level.data[o] * w;
      g += level.data[o + 1] * w;
      b += level.data[o + 2] * w;
      a += w;
    }
  taste[0] = a ? r / a : 0;
  taste[1] = a ? g / a : 0;
  taste[2] = a ? b / a : 0;
  taste[3] = a;
}

/** Halve a picture again and again. Colours are weighed by how solid they are. */
export function artOf(data: Uint8ClampedArray, width: number, height: number): Art {
  const levels = [{ width, height, data }];
  while (Math.min(levels.at(-1)!.width, levels.at(-1)!.height) > 8) {
    const big = levels.at(-1)!;
    const w = big.width >> 1, h = big.height >> 1;
    const small = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0, a = 0;
        for (const o of [(y * 2 * big.width + x * 2) * 4, (y * 2 * big.width + x * 2 + 1) * 4, ((y * 2 + 1) * big.width + x * 2) * 4, ((y * 2 + 1) * big.width + x * 2 + 1) * 4]) {
          const s = big.data[o + 3];
          r += big.data[o] * s;
          g += big.data[o + 1] * s;
          b += big.data[o + 2] * s;
          a += s;
        }
        const o = (y * w + x) * 4;
        small[o] = a ? r / a : 0;
        small[o + 1] = a ? g / a : 0;
        small[o + 2] = a ? b / a : 0;
        small[o + 3] = a / 4;
      }
    levels.push({ width: w, height: h, data: small });
  }
  return { width, height, levels };
}

/** A drop that runs down the kart. Call `step` until it says that it is dry. */
export function drip(skin: Skin, hit: { at: Vec; normal: Vec }, length: number, width: number) {
  let { at, normal } = hit;
  let left = length;
  return {
    /** Runs `far` metres on and returns where it is, or null at the end. */
    step(far: number): { at: Vec; normal: Vec; radius: number } | null {
      if (left <= 0) return null;
      left -= far;
      // Down, along the panel. On a flat lid paint stays where it is.
      const down = plus([0, -1, 0], normal, normal[1]);
      const steep = Math.hypot(...down);
      if (steep < 0.3) return null;
      const next = plus(at, down, far / steep);
      const found = cast(skin, plus(next, normal, 0.05), [-normal[0], -normal[1], -normal[2]]);
      if (!found || !found.sprayable || found.distance > 0.1) return (left = 0), null;
      at = found.at;
      normal = found.normal;
      // It grows thin on the way and ends in a bead.
      return { at, normal, radius: left <= 0 ? width * 1.35 : width * (0.72 + 0.28 * (left / length)) };
    },
  };
}

/** The sheet on the graphics card. Only the corners that changed are sent. */
export class SheetTexture {
  readonly texture: T.DataTexture;
  private readonly source: T.DataTexture;
  private readonly corner = new T.Vector2();
  private readonly region = new T.Box2();
  constructor(readonly paint: { pixels: Uint8ClampedArray; size: number; flush?(): Box[] }) {
    const make = () => {
      const t = new T.DataTexture(paint.pixels, paint.size, paint.size, T.RGBAFormat, T.UnsignedByteType);
      t.colorSpace = T.SRGBColorSpace;
      t.flipY = false;
      return t;
    };
    this.texture = make();
    this.texture.name = "Spray paint";
    this.texture.generateMipmaps = true;
    this.texture.minFilter = T.LinearMipmapLinearFilter;
    this.texture.magFilter = T.LinearFilter;
    this.texture.anisotropy = 8;
    this.texture.needsUpdate = true;
    // Three copies on the card when it knows the source, so this one never goes there.
    this.source = make();
  }
  sync(renderer: T.WebGLRenderer) {
    const boxes = this.paint.flush?.() ?? [];
    boxes.forEach(({ x, y, w, h }, i) => {
      this.region.min.set(x, y);
      this.region.max.set(Math.min(this.paint.size, x + w), Math.min(this.paint.size, y + h));
      this.corner.set(x, y);
      // The small versions are made once, after the last corner.
      this.texture.generateMipmaps = i === boxes.length - 1;
      renderer.copyTextureToTexture(this.source, this.texture, this.region, this.corner);
    });
    this.texture.generateMipmaps = true;
    return boxes.length;
  }
  dispose() {
    this.texture.dispose();
    this.source.dispose();
  }
}

/** After a trip through a PNG, empty pixels are black. Give those next to paint its
 * colour back, or a grey seam runs round everything. */
export function healEdges(pixels: Uint8ClampedArray, size: number, { x, y, w, h }: Box) {
  const words = new Uint32Array(pixels.buffer, pixels.byteOffset, size * size);
  for (let round = 0; round < 2; round++) {
    const found: number[] = [];
    for (let j = Math.max(1, y); j < Math.min(size - 1, y + h); j++)
      for (let i = Math.max(1, x), k = j * size + i; i < Math.min(size - 1, x + w); i++, k++) {
        if (words[k]) continue;
        const next = words[k - 1] || words[k + 1] || words[k - size] || words[k + size];
        if (next) found.push(k, next);
      }
    for (let i = 0; i < found.length; i += 2) {
      const o = found[i] * 4;
      words[found[i]] = found[i + 1];
      pixels[o + 3] = 0;
      if (!words[found[i]]) pixels[o] = 1;
    }
  }
}

// ------------------------------------------------------------ keep it and wear it

/** The square that each piece owns on the sheet, as REGIONS in inkform.py has it. */
export const regions = {
  Hull: [0, 0, 0.625], Tail: [0.625, 0, 0.375], Nose: [0.625, 0.375, 0.375], Engine: [0, 0.625, 0.3125],
  Exhaust: [0.3125, 0.625, 0.3125], Wheels: [0.625, 0.75, 0.25], Topper: [0.875, 0.75, 0.125],
} as const;
export type Region = keyof typeof regions;
export function boxOf(region: Region, size: number): Box {
  const [x, y, w] = regions[region];
  return { x: x * size, y: y * size, w: w * size, h: w * size };
}
/** Which piece lies on each square: { Hull: "Hull/razor", Nose: "Nose/guard" }. */
export function piecesOn(kart: number, wear: Loadout): Partial<Record<Region, string>> {
  const on: Partial<Record<Region, string>> = { Hull: "Hull/" + chassisIds[kart] };
  for (const slot of slotsOf(kart)) {
    const id = fittedIn(kart, slot, wear);
    if (id) on[(slot[0].toUpperCase() + slot.slice(1)) as Region] = `${slot[0].toUpperCase()}${slot.slice(1)}/${id}`;
  }
  return on;
}

/** The triangles of one piece, and a word that changes when its layout does. */
export function layoutOf(skin: Skin, region: Region) {
  const [x, y, w] = regions[region];
  const mine: number[] = [];
  for (let i = 0; i < skin.count; i++) {
    const u = (skin.uv[i * 6] + skin.uv[i * 6 + 2] + skin.uv[i * 6 + 4]) / 3, v = (skin.uv[i * 6 + 1] + skin.uv[i * 6 + 3] + skin.uv[i * 6 + 5]) / 3;
    if (skin.sprayable[i] && u >= x && u < x + w && v >= y && v < y + w) mine.push(i);
  }
  const position = new Float32Array(mine.length * 9), uv = new Float32Array(mine.length * 6);
  let hash = 0x811c9dc5;
  mine.forEach((i, k) => {
    position.set(skin.position.subarray(i * 9, i * 9 + 9), k * 9);
    uv.set(skin.uv.subarray(i * 6, i * 6 + 6), k * 6);
    for (let c = 0; c < 6; c++) hash = Math.imul(hash ^ Math.round(skin.uv[i * 6 + c] * 4096), 0x01000193) >>> 0;
  });
  return { layout: `${mine.length}-${hash.toString(36)}`, position, uv };
}

function board(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, pen: canvas.getContext("2d", { willReadFrequently: true })! };
}
export const blobOf = (canvas: HTMLCanvasElement, type = "image/png", quality?: number) =>
  new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no picture"))), type, quality));

/** Cut the sheet into pieces that can be saved. Bare pieces are left out. */
export async function cutPieces(paint: SprayPaint, on: Partial<Record<Region, string>>): Promise<Record<string, Piece>> {
  const out: Record<string, Piece> = {};
  for (const [region, name] of Object.entries(on) as [Region, string][]) {
    const { x, y, w, h } = boxOf(region, paint.size);
    const data = new ImageData(w, h);
    let any = false;
    for (let j = 0; j < h; j++) data.data.set(paint.pixels.subarray(((y + j) * paint.size + x) * 4, ((y + j) * paint.size + x + w) * 4), j * w * 4);
    for (let i = 3; i < data.data.length && !any; i += 4) any = data.data[i] > 0;
    if (!any) continue;
    const { canvas, pen } = board(w, h);
    pen.putImageData(data, 0, 0);
    out[name] = { picture: await blobOf(canvas), ...layoutOf(paint.skin, region) };
  }
  return out;
}

/** Lay the pieces of a design that fit this kart back on a sheet. */
export async function layPieces(design: Design, skin: Skin, on: Partial<Record<Region, string>>, size: number): Promise<Uint8ClampedArray> {
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (const [region, name] of Object.entries(on) as [Region, string][]) {
    const piece = design.pieces[name];
    if (!piece) continue;
    const box = boxOf(region, size);
    const image = await createImageBitmap(piece.picture);
    const { pen } = board(box.w, box.h);
    pen.imageSmoothingQuality = "high";
    pen.drawImage(image, 0, 0, box.w, box.h);
    image.close();
    const { data } = pen.getImageData(0, 0, box.w, box.h);
    const same = piece.layout === layoutOf(skin, region).layout;
    const target = same ? pixels : new Uint8ClampedArray(pixels.length);
    for (let j = 0; j < box.h; j++) target.set(data.subarray(j * box.w * 4, (j + 1) * box.w * 4), ((box.y + j) * size + box.x) * 4);
    // The model was built anew since. Its paint moves over to the new layout.
    if (!same) new SprayPaint(skin, size, pixels).carry({ position: piece.position, uv: piece.uv, pixels: target, size }, box);
    healEdges(pixels, size, box);
  }
  return pixels;
}

export const sheetSize = (mobile: boolean) => (mobile ? 1024 : 2048);

interface Worn {
  kart: number;
  wear: Loadout;
  size: number;
  sheet?: SheetTexture;
  /** Counts up, so that a slow answer never covers a newer one. */
  turn: number;
}
const worn = new Map<T.Group, Worn>();

/** Put the design on that this kart wears, as soon as it is loaded. The race does
 * not wait for it. Call it once after createRacer, for the player only. */
export function wearDesign(racer: T.Group, kart: number, wear: Loadout, mobile = false): void {
  const state = worn.get(racer) ?? { kart, wear, size: sheetSize(mobile), turn: 0 };
  Object.assign(state, { kart, wear });
  worn.set(racer, state);
  void dress(racer, state);
}
/** After other parts were bolted on. Does nothing for a kart without a design. */
export function redressDesign(racer: T.Group, wear: Loadout): void {
  const state = worn.get(racer);
  if (state) wearDesign(racer, state.kart, wear);
}
/** The design of a kart changed. Every such kart on the screen puts it on. */
export function freshPaint(kart: number): void {
  for (const [racer, state] of worn) if (state.kart === kart) void dress(racer, state);
}
export function dropDesign(racer: T.Group): void {
  const state = worn.get(racer);
  if (!state) return;
  state.turn++;
  worn.delete(racer);
  state.sheet?.dispose();
}
async function dress(racer: T.Group, state: Worn) {
  const turn = ++state.turn;
  let sheet: SheetTexture | undefined, hides: Mark[] = [];
  try {
    const id = await wornDesign(chassisIds[state.kart]);
    const design = id ? await loadDesign(id) : null;
    const skin = design && turn === state.turn ? skinOf(racer) : undefined;
    if (design && skin) {
      const pixels = await layPieces(design, skin, piecesOn(state.kart, state.wear), state.size);
      hides = design.hides ?? [];
      if (turn === state.turn) sheet = new SheetTexture({ pixels, size: state.size });
    }
  } catch {
    // Nothing saved, or nothing to be had. It races in its own colour.
  }
  if (turn !== state.turn) return;
  sprayRacer(racer, sheet?.texture ?? null);
  hideMarks(racer, hides);
  state.sheet?.dispose();
  state.sheet = sheet;
}
