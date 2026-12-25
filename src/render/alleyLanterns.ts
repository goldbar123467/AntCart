import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import type { Signs } from "./alleySigns";
import { curve, laneHeight, routeLength } from "./course";

// Silhouette shared by the extruded papier-mâché shell and printed silk face.
const carp = [
  [14, 64],
  [46, 32],
  [114, 12],
  [278, 9],
  [413, 21],
  [594, 63],
  [657, 36],
  [751, 14],
  [699, 98],
  [752, 177],
  [660, 168],
  [591, 135],
  [406, 173],
  [218, 186],
  [115, 179],
  [42, 155],
  [14, 130],
];
function silk(cool: boolean) {
  const el = document.createElement("canvas");
  el.width = 768;
  el.height = 192;
  const c = el.getContext("2d")!;
  const silk = cool ? "#28daf6" : "#ff5427",
    glint = cool ? "#d3ffe2" : "#ffe37b",
    shade = cool ? "#105baa" : "#b70e40",
    ink = "#150e31";
  function path(points: number[][], color: string) {
    c.fillStyle = color;
    c.beginPath();
    for (const [i, [x, y]] of points.entries()) i ? c.lineTo(x, y) : c.moveTo(x, y);
    c.closePath();
    c.fill();
  }
  function circle(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  path(carp, silk);
  c.save();
  c.clip();
  path(
    [
      [0, 118],
      [177, 151],
      [388, 140],
      [625, 100],
      [768, 138],
      [768, 192],
      [0, 192],
    ],
    shade,
  );
  path(
    [
      [0, 0],
      [497, 0],
      [594, 68],
      [358, 41],
      [214, 34],
      [53, 54],
    ],
    glint,
  );
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++) {
      const x = 235 + i * 53,
        y = 47 + j * 48 + (i % 2) * 22;
      c.beginPath();
      c.arc(x, y, 27, -Math.PI * 0.5, Math.PI * 0.5);
      c.lineWidth = 10;
      c.strokeStyle = shade;
      c.stroke();
      c.beginPath();
      c.arc(x - 6, y - 2, 23, -1.23, 0.62);
      c.lineWidth = 7;
      c.strokeStyle = glint;
      c.stroke();
    }
  path(
    [
      [564, 54],
      [599, 61],
      [616, 139],
      [584, 149],
    ],
    glint,
  );
  for (const dy of [-1, 1])
    for (let j = 0; j < 3; j++)
      path(
        [
          [595, 97 + dy * (4 + j * 8)],
          [751, 97 + dy * (36 + j * 27)],
          [745, 97 + dy * (47 + j * 27)],
        ],
        glint,
      );
  path(
    [
      [123, 193],
      [165, 129],
      [184, 79],
      [173, 0],
      [211, 0],
      [219, 85],
      [195, 137],
      [153, 194],
    ],
    ink,
  );
  path(
    [
      [141, 193],
      [183, 129],
      [202, 79],
      [190, 0],
      [202, 0],
      [214, 85],
      [191, 135],
      [149, 194],
    ],
    glint,
  );
  path(
    [
      [152, 115],
      [304, 124],
      [251, 153],
      [207, 157],
    ],
    ink,
  );
  path(
    [
      [171, 122],
      [272, 129],
      [229, 148],
    ],
    glint,
  );
  c.fillStyle = ink;
  c.fillRect(20, 0, 25, 192);
  c.fillStyle = glint;
  c.fillRect(28, 0, 12, 192);
  for (const [r, color] of [
    [53, ink],
    [45, "#fff5ce"],
    [35, "#ffb225"],
    [27, ink],
  ] as const)
    circle(106, 85, r, color);
  circle(95, 72, 10, "#ffffff");
  circle(119, 97, 5, "#fff5ad");
  c.restore();
  c.lineWidth = 9;
  c.lineJoin = "round";
  c.strokeStyle = ink;
  c.beginPath();
  for (const [x, y] of carp) c.lineTo(x, y);
  c.closePath();
  c.stroke();
  const out = new T.CanvasTexture(el);
  out.colorSpace = T.SRGBColorSpace;
  return out;
}

export function kasumiLanterns(batch: Batch, signs: Signs) {
  const prints = [silk(false), silk(true)];
  const outline = new T.Shape(carp.map(([x, y]) => new T.Vector2((x - 384) / 48, (96 - y) / 48)));
  const shell = new T.ExtrudeGeometry(outline, { depth: 1.16, bevelEnabled: false }).translate(0, 0, -0.58);
  const drum = new T.CylinderGeometry(0.73, 0.73, 1.54, 10),
    band = new T.CylinderGeometry(0.75, 0.75, 0.15, 10);
  const cube = new T.BoxGeometry();
  function place(m: T.Matrix4, g: T.BufferGeometry, c: number, lit = false) {
    batch.append(g, m, new T.Color(c), lit);
  }
  function bar(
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
    place(
      m
        .clone()
        .multiply(pose(x, y, z))
        .scale(new T.Vector3(w, h, d)),
      cube,
      c,
      lit,
    );
  }
  // Match the roof of the straight, before the first banked turn. The tails
  // alternate in direction and leave the middle of the racing view untouched.
  for (const [j, d] of [36, 81, 121].entries()) {
    const t = d / routeLength(),
      p = curve.getPointAt(t),
      f = curve.getTangentAt(t),
      flip = j % 2;
    const m = pose(p.x, laneHeight(t, 0), p.z, Math.atan2(-f.x, -f.z));
    const accent = flip ? 0x64ffeb : 0xffca53;
    const body = m.clone().multiply(pose(flip ? 1.8 : -1.8, 9.53, 0));
    const skin = flip ? shell.clone().rotateY(Math.PI) : shell;
    place(body, skin, 0x35132f);
    signs.add(prints[flip], body, 0, 0, 0.616, flip ? -16 : 16, 4);
    for (const side of [-1, 1]) {
      bar(body, side * 4.23, 11.76 - 9.53, 0, 0.13, 2.24, 0.17, 0x170b32);
      bar(m, side * 8.02, 12.01, 0, 16.06, 0.3, 0.63, 0x392645);
      bar(m, side * 8.02, 11.89, 0.33, 15.98, 0.11, 0.16, accent, true);
      for (let k = 0; k < 2; k++) {
        const x = side * (10.96 + k * 1.92),
          h = 8.12 + k * 1.75;
        bar(m, x, (h + 12) * 0.5, 0, 0.11, 12 - h, 0.14, 0x21122c);
        place(m.clone().multiply(pose(x, h, 0)), drum, k ? 0xff5355 : 0xffab34, true);
        for (const r of [-1, 1]) {
          place(m.clone().multiply(pose(x, h + r * 0.78, 0)), band, 0x1e162e);
          place(m.clone().multiply(pose(x, h + r * 0.43, 0)), band, 0xffeb95, true);
        }
        bar(m, x, h - 1.13, 0, 0.18, 0.69, 0.2, 0xe33148, true);
        signs.add(signs.halo, m, x, h, 0.89, 5.9, 6.7, 0, 0xff8822);
      }
    }
  }
}
