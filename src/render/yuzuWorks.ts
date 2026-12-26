import * as T from "three";
import { Batch, ink, pose } from "./alleyGeometry";
import { buildExpress, expressFrame, mainFrame } from "./alleyExpress";
import { Signs } from "./alleySigns";
import { water, width } from "./course";
import { bubbles } from "./alleyFlights";

type Brush = CanvasRenderingContext2D;
const navy = 0x122441,
  foam = 0xfffbd8,
  orange = 0xff5a0f,
  lemon = 0xffd222;

export function dockAsphalt(c: Brush, belt: boolean, rand: () => number) {
  // Salt-faded blue paint. The express lane runs along the can seamer's belt.
  c.fillStyle = belt ? "#22446a" : "#52748b";
  c.fillRect(0, 0, 1536, 3072);
  for (let i = 0; i < 4800; i++) {
    c.fillStyle = i % 3 ? "#18285825" : "#bdeaff28";
    c.fillRect(1536 * rand(), 3072 * rand(), 4 + rand() * 25, 1 + rand() * 4);
  }
  for (let y = 0; y < 3072; y += belt ? 96 : 768) {
    c.fillStyle = "#000f3266";
    c.fillRect(0, y, 1536, 5);
    c.fillStyle = "#d9f5ff51";
    c.fillRect(0, y + 5, 1536, 4);
    for (const x of [240, 1296]) {
      c.fillStyle = belt ? "#dd9458" : "#344359";
      c.fillRect(x, y + 22, 21, 13);
      c.fillStyle = belt ? "#ffe997" : "#88abbc";
      c.fillRect(x, y + 22, 21, 5);
    }
  }
  for (let s = 0; s < 2; s++) {
    c.save();
    if (s) {
      c.translate(1536, 0);
      c.scale(-1, 1);
    }
    c.fillStyle = "#172545";
    c.fillRect(0, 0, 122, 3072);
    c.fillStyle = belt ? "#ffd125" : "#ff6822";
    c.fillRect(0, 0, 113, 3072);
    for (let y = -96; y < 3072; y += 192) {
      c.fillStyle = belt ? "#1a3155" : "#fff6d2";
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(113, y + 76);
      c.lineTo(113, y + 158);
      c.lineTo(0, y + 82);
      c.fill();
    }
    c.fillStyle = "#fffbdb";
    c.fillRect(137, 0, 13, 3072);
    if (!belt) {
      for (let i = 0; i < 8; i++) {
        const y = i * 384;
        c.fillStyle = "#b9ebdf";
        c.fillRect(167, y + 140, 39, 10);
        c.fillRect(167, y + 80, 7, 66);
        c.fillRect(167, y + 255, 7, 14);
      }
      c.fillStyle = "#fff0bbbe";
      for (let i = 0; i < 4; i++) c.fillRect(742, i * 768 + 265, 8, 238);
    }
    c.restore();
  }
  for (let i = 0; i < 1400; i++) {
    c.fillStyle = "#303d624f";
    c.fillRect((i % 2 ? 1536 : 0) + (i % 2 ? -1 : 1) * 185 * rand(), 3072 * rand(), rand() * 12, rand() * 8);
  }
}

export function yuzuTape(c: Brush) {
  c.fillStyle = "#102745";
  c.fillRect(0, 0, 1536, 256);
  c.save();
  c.transform(1, 0, -0.28, 1, 34, 0);
  for (let s = 0; s < 2; s++) {
    for (let x = -1; x < 7; x++)
      for (let y = 0; y < 4; y++) {
        c.fillStyle = (x + y) % 2 ? "#fff2ca" : "#ff6115";
        c.fillRect(s * 1230 + x * 60, 8 + y * 60, 60, 60);
      }
  }
  c.fillStyle = "#29e2ed";
  c.fillRect(286, 8, 964, 240);
  c.fillStyle = "#0e2852";
  c.fillRect(313, 8, 916, 240);
  c.fillStyle = "#ff6521";
  c.fillRect(899, 8, 308, 240);
  c.textAlign = "center";
  c.font = '900 242px "Barlow Condensed", sans-serif';
  c.fillStyle = "#fffadd";
  c.fillText("YUZU", 605, 214, 532);
  c.fillStyle = "#1c2b50";
  c.fillText("04", 1058, 225, 270);
  c.fillStyle = "#fff555";
  c.fillText("04", 1044, 213, 270);
  c.restore();
}

function arc(
  b: Batch,
  m: T.Matrix4,
  r: number,
  R: number,
  start: number,
  span: number,
  z: number,
  color: number,
) {
  b.append(
    new T.RingGeometry(r, R, Math.max(4, Math.ceil(9 * span)), 1, start, span),
    m.clone().multiply(pose(0, 0, z)),
    new T.Color(color),
    true,
  );
}

export function installYuzuWorks(scene: T.Scene) {
  const b = new Batch(),
    signs = new Signs(false);
  buildExpress(b, signs);
  signs.install(scene);
  const box = new T.BoxGeometry();
  function brace(
    m: T.Matrix4,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    lit = false,
  ) {
    b.append(
      box,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m),
      new T.Color(c),
      lit,
    );
  }
  // A half-fruit sunrise in front of the warehouse roofline.
  const sunrise = mainFrame(0).multiply(pose(0, 11.22, -0.41));
  arc(b, sunrise, 0, 8.7, 0, Math.PI, 0, navy);
  arc(b, sunrise, 0, 8.44, 0, Math.PI, 0.04, orange);
  arc(b, sunrise, 0, 7.95, 0, Math.PI, 0.09, foam);
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI) / 7;
    arc(b, sunrise, 0.81, 7.48, a + 0.023, Math.PI / 7 - 0.046, 0.13, i % 2 ? 0xff8c0c : lemon);
    arc(b, sunrise, 6.66, 6.93, a + 0.095, 0.18, 0.18, foam);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      brace(
        sunrise,
        side * (11.55 - i * 1.23),
        0.63 + i * 0.77,
        -0.45,
        4.64 - i * 1.42,
        0.61,
        0.48,
        [orange, lemon, foam][i],
        true,
      );
    }
  }
  // Drive through a row of giant soda pull tabs along the conveyor.
  for (const u of [0.27, 0.41, 0.55, 0.69, 0.78]) {
    const m = expressFrame(u).multiply(pose(0, 1.63, 0));
    brace(m, 0, 6.36, 0, 7.55, 3.42, 0.53, navy);
    arc(b, m, 4.86, 6.1, -0.39, Math.PI + 0.78, 0.32, navy);
    arc(b, m, 5.04, 5.91, -0.39, Math.PI + 0.78, 0.36, foam);
    arc(b, m, 5.02, 5.38, -0.39, Math.PI + 0.78, 0.4, 0x7aa9c6);
    const tab = m
      .clone()
      .multiply(pose(0, 7.45, 0.36))
      .scale(new T.Vector3(1.41, 1, 1));
    arc(b, tab, 1.54, 2.65, 0, Math.PI * 2, 0, navy);
    arc(b, tab, 1.72, 2.49, 0, Math.PI * 2, 0.04, foam);
    arc(b, tab, 0, 0.94, 0, Math.PI * 2, 0.1, orange);
    for (const s of [-1, 1]) brace(m, s * 5.25, -0.08, 0.4, 0.82, 0.89, 0.73, lemon, true);
  }

  // The carbonation pump impellers counter-rotate either side of the submerged floor.
  const blade = new Batch();
  arc(blade, pose(0, 0, 0), 0, 0.68, 0, Math.PI * 2, 0.28, navy);
  arc(blade, pose(0, 0, 0), 0, 0.45, 0, Math.PI * 2, 0.32, foam);
  for (let j = 0; j < 5; j++) {
    const a = Math.PI * 0.4 * j;
    arc(blade, pose(0, 0, 0), 0.44, 2.58, a, 0.52, 0.22, lemon);
    arc(blade, pose(0, 0, 0), 1.84, 2.58, a + 0.52, 0.34, 0.22, orange);
  }
  const pumps: T.Matrix4[] = [];
  for (let d = water.start + 44; d < water.end - 28; d += 21)
    for (const s of [-1, 1]) {
      const m = mainFrame(d, s * (width * 0.5 - 0.14)).multiply(pose(0, 4.18, 0, -s * 1.27));
      arc(b, m, 0, 3.3, 0, Math.PI * 2, 0, navy);
      arc(b, m, 2.79, 3.15, 0, Math.PI * 2, 0.14, orange);
      for (let i = 0; i < 12; i++) arc(b, m, 2.82, 3.08, (i * Math.PI) / 6, 0.25, 0.18, foam);
      pumps.push(m);
    }
  const rotors = new T.InstancedMesh(blade.finish(), ink(), pumps.length);
  rotors.frustumCulled = false;
  const spin = new T.Matrix4();
  scene.add(rotors, new T.Mesh(b.finish(), ink()));
  const bubble = bubbles(scene);

  // Only the third trip through the plant blows the seals. No second hit on reversing.
  const surge = new Batch();
  for (const d of [39, 42, 45, 48])
    for (const s of [-1, 1]) {
      const m = mainFrame(d, 0, true);
      surge.cable(
        new T.Vector3(s * 5.87, 0.19, 1.18).applyMatrix4(m),
        new T.Vector3(0, 0.19, -1).applyMatrix4(m),
        0.35,
        d % 2 ? lemon : orange,
        true,
      );
    }
  const chevrons = new T.Mesh(surge.finish(), ink());
  chevrons.visible = false;
  scene.add(chevrons);
  return (time: number, lap: number) => {
    bubble(time);
    for (let i = 0; i < pumps.length; i++) {
      spin.makeRotationZ((i % 2 ? 1 : -1) * time * 2.6).premultiply(pumps[i]);
      rotors.setMatrixAt(i, spin);
    }
    rotors.instanceMatrix.needsUpdate = true;
    chevrons.visible = lap === 3;
  };
}
