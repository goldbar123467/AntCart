import * as T from "three";
import { floorHeight, planStreet, type StreetPlan } from "./plan";

// The city in plain grey, to drive a sketch before anybody dresses it:
// add ?grey=1 to the address. One mesh, one picture, nothing else.

const FOG = 0xaeb4c4;

/** One bay of one floor: a window with a sill. Tiles in both directions. */
function windows() {
  const el = document.createElement("canvas");
  el.width = el.height = 128;
  const c = el.getContext("2d")!;
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = "#d9d9d9";
  c.fillRect(0, 118, 128, 10);
  c.fillStyle = "#8d919c";
  c.fillRect(30, 30, 68, 62);
  c.fillStyle = "#a5aab6";
  c.fillRect(30, 30, 68, 14);
  c.fillStyle = "#e6e6e6";
  c.fillRect(24, 92, 80, 7);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}
// A corner of the tile that is only wall.
const PLAIN = [0.04, 0.5];
const BAY = 3.4;

class Sheet {
  readonly position: number[] = [];
  readonly uv: number[] = [];
  readonly color: number[] = [];
  /** Corners run counter-clockwise seen from outside. */
  quad(p: number[][], uv: number[][] | null, tone: number) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.position.push(...p[i]);
      this.uv.push(...(uv ? uv[i] : PLAIN));
      this.color.push(tone, tone, tone * 1.04);
    }
  }
  mesh(name: string) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.color, 3));
    g.setIndex(Array.from({ length: this.position.length / 3 }, (_, i) => i));
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ map: windows(), vertexColors: true, side: T.DoubleSide, toneMapped: false }));
    mesh.name = name;
    return mesh;
  }
}

/** Walls face the light or they do not. That is what makes a corner a corner. */
const facing = (nx: number, nz: number) => 0.5 + 0.2 * (nx * 0.8 + nz * 0.6);

function wall(s: Sheet, a: { x: number; z: number }, b: { x: number; z: number }, foot: number, top: number, street: number, tone: number, bays = true) {
  const wide = Math.hypot(b.x - a.x, b.z - a.z);
  if (wide < 0.05) return;
  const n = bays ? Math.max(1, Math.round(wide / BAY)) : 0;
  const v = (y: number) => (y - street) / floorHeight;
  const shade = tone * facing((b.z - a.z) / wide, (a.x - b.x) / wide);
  const at = (p: { x: number; z: number }, y: number) => [p.x, y, p.z];
  if (street > foot) s.quad([at(a, foot), at(b, foot), at(b, street), at(a, street)], null, shade * 0.8);
  s.quad([at(a, street), at(b, street), at(b, top), at(a, top)], n ? [[0, 0], [n, 0], [n, v(top)], [0, v(top)]] : null, shade);
}

export function greyHouses(plan: StreetPlan) {
  const s = new Sheet();
  for (const lot of plan.lots) {
    const tone = 0.86 + ((lot.seed % 97) / 97) * 0.34,
      top = lot.street + lot.floors * floorHeight + 0.2 + (lot.seed % 7) * 0.1;
    // Fronts run along the road. On the right-hand side that is right to left
    // for whoever looks at them, so turn them round to face the street.
    const front = lot.side < 0 ? lot.front : [...lot.front].reverse();
    const back = front.map((p) => ({ x: p.backX, z: p.backZ }));
    const n = front.length - 1;
    for (let i = 0; i < n; i++) {
      wall(s, front[i], front[i + 1], lot.foot, top, lot.street, tone);
      wall(s, back[i + 1], back[i], lot.foot, top, lot.street, tone);
      s.quad([[front[i].x, top, front[i].z], [front[i + 1].x, top, front[i + 1].z], [back[i + 1].x, top, back[i + 1].z], [back[i].x, top, back[i].z]], null, tone * 0.72);
    }
    wall(s, back[0], front[0], lot.foot, top, lot.street, tone);
    wall(s, front[n], back[n], lot.foot, top, lot.street, tone);
  }
  for (const t of plan.towers) {
    const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => ({ x: t.x + i * t.half, z: t.z + j * t.half }));
    const tone = 0.7 + ((t.seed % 89) / 89) * 0.3;
    for (let i = 0; i < 4; i++) wall(s, c[i], c[(i + 1) % 4], t.foot, t.top, t.foot, tone);
    s.quad(c.map((p) => [p.x, t.top, p.z]), null, tone * 0.7);
  }
  return s.mesh("Grey houses");
}
export function greyGround(plan: StreetPlan) {
  const s = new Sheet();
  for (const { edge } of plan.paving)
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1], edge[i]];
      s.quad([[a.x, a.y, a.z], [a.toX, a.y, a.toZ], [b.toX, b.y, b.toZ], [b.x, b.y, b.z]], null, 0.62);
    }
  const { x, z, cell, cols, rows, y } = plan.ground;
  for (let j = 0; j + 1 < rows; j++)
    for (let i = 0; i + 1 < cols; i++) {
      const own = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]],
        level = Math.min(...own.map(([a, b]) => y[b * cols + a])),
        p = own.map(([a, b]) => [x + a * cell, level, z + b * cell]);
      if (level === level) s.quad(p, null, 0.42 + 0.02 * ((i + j) % 2));
    }
  return s.mesh("Grey ground");
}

export async function greyCity(scene: T.Scene) {
  scene.background = new T.Color(FOG);
  scene.fog = new T.Fog(FOG, 40, 230);
  const plan = planStreet();
  scene.add(greyHouses(plan), greyGround(plan));
  return () => {};
}
