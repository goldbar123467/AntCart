import * as T from "three";
import { sailReach, type SailRun } from "../game/simulation/sailRun";
import { curve, glideY, routeLength } from "./course";
import { stormFace } from "./silkPrint";
import { wingtipPosition } from "./flightRig";
import type { FlightState } from "../game/simulation/flight";

function ribbon(gold: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 280;
  const c = canvas.getContext("2d")!;
  const ink = "#160f39",
    paper = "#fff9c4",
    color = gold ? "#ffb811" : "#ff3721";
  c.lineJoin = "round";
  for (const s of [-1, 1]) {
    c.save();
    c.translate(384, 140);
    c.scale(s, 1);
    const flag = new Path2D("M55 -40 L207 -89 L369 -46 L319 -8 L364 61 L212 18 L69 72Z");
    c.strokeStyle = ink;
    c.lineWidth = 31;
    c.stroke(flag);
    c.strokeStyle = paper;
    c.lineWidth = 9;
    c.stroke(flag);
    c.fillStyle = color;
    c.fill(flag);
    c.fillStyle = ink;
    c.fill(new Path2D("M128 27L156 -49L227 0L187 -4L165 -20L158 13Z M224 -47L253 -62L291 -22L253 -17Z"));
    c.fillStyle = paper;
    c.fill(new Path2D("M111 -4L155 -61L225 -25L160 -38Z M234 -33L254 -45L270 -29L251 -18Z"));
    c.restore();
  }
  stormFace(c, 384, 149, 1.19);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, alphaTest: 0.4, toneMapped: false });
}

export function installWhiskers(scene: T.Scene, run: SailRun) {
  const flags = run.targets.map((target, i) => {
    const t = target.d / routeLength(),
      base = curve.getPointAt(t),
      axis = curve.getTangentAt(t);
    const g = new T.PlaneGeometry(2 * sailReach, 3.04, 24, 4);
    const mesh = new T.Mesh(g, ribbon(i === 1));
    mesh.name = "Stolen whisker " + i;
    mesh.rotation.y = Math.atan2(-axis.x, -axis.z);
    mesh.visible = false;
    scene.add(mesh);
    const attr = g.getAttribute("position") as T.BufferAttribute;
    attr.setUsage(T.DynamicDrawUsage);
    const rest = attr.array.slice();
    return (time: number, d: number) => {
      const gap = target.d - d;
      mesh.visible = !target.taken && gap > 0 && gap < 134;
      if (!mesh.visible) return;
      mesh.position.set(
        base.x - axis.z * target.lane,
        glideY(target.d) + target.lift + 2.24,
        base.z + axis.x * target.lane,
      );
      mesh.scale.setScalar(Math.min(1, gap / 4));
      for (let k = 0; k < attr.count; k++) {
        const x = rest[3 * k],
          extent = Math.abs(x) / sailReach;
        const phase = extent * 7.5 + i + (x > 0 ? 1.4 : 0) - time * 9;
        attr.setY(k, rest[k * 3 + 1] + extent * 0.46 * Math.sin(phase));
        attr.setZ(k, extent * (0.34 * Math.cos(phase) - 1.03));
      }
      attr.needsUpdate = true;
    };
  });
  return (time: number, _lap: number, d: number) => {
    for (const wave of flags) wave(time, d);
  };
}

// Each stolen strip knots inside one foil tip, clear of the equipped trail.
// Five columns give the cloth a stitched dark edge and one ivory seam.
export function attachSpoils(kart: T.Group, run: SailRun) {
  const g = new T.BufferGeometry();
  const p = new T.BufferAttribute(new Float32Array(2 * 17 * 8 * 3), 3).setUsage(T.DynamicDrawUsage);
  const colors: number[] = [],
    indices: number[] = [];
  const bands = [-1, -0.78, -0.05, 0.24, 1];
  for (let s = 0; s < 2; s++)
    for (let i = 0; i <= 16; i++) {
      for (let k = 0; k < 4; k++) {
        const j = colors.length / 3;
        const tint = k === 0 ? 0x150830 : k === 2 ? 0xfffbd0 : s === 0 ? 0xff3026 : 0xffca19;
        const col = new T.Color(tint);
        colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
        if (i < 16) indices.push(j, j + 8, j + 1, j + 1, j + 8, j + 9);
      }
    }
  g.setIndex(indices);
  g.setAttribute("position", p);
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 2), 6);
  const mesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  mesh.visible = false;
  mesh.name = "Raided silk";
  kart.add(mesh);
  return (m: FlightState, time: number) => {
    mesh.visible = m.mode === "air" && m.wing > 0.95 && run.hits > 0;
    if (!mesh.visible) return;
    const half = indices.length / 2;
    g.setDrawRange(run.targets[0].taken ? 0 : half, half * run.hits);
    for (let n = 0; n < 2; n++) {
      if (!run.targets[n].taken) continue;
      const sign = run.targets[n].lane < 0 ? -1 : 1;
      const tip = wingtipPosition(kart, sign < 0 ? 0 : 1);
      if (!tip) continue;
      for (let i = 0; i <= 16; ++i) {
        const u = i / 16,
          z = u * 2.82;
        const wave = z * 2.9 - time * 11 + n;
        const x = tip.x * 0.69 + sign * u * (0.23 * Math.sin(wave) - 0.28) + m.bank * 0.11 * z * z;
        const y = tip.y + u * (0.16 * Math.cos(wave) - 0.32) - m.pitch * z * 0.43;
        for (let k = 0; k < 8; k++) {
          const w = bands[(k + 1) >> 1] * (i === 16 ? 0.005 : 0.135);
          p.setXYZ(136 * n + i * 8 + k, x + sign * w, y + w * 0.84, tip.z + z);
        }
      }
    }
    p.needsUpdate = true;
  };
}
