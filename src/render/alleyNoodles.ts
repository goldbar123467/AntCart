import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import type { Signs } from "./alleySigns";

const ink = 0x1a1028,
  rust = 0x8f1644,
  red = 0xff2943,
  gold = 0xffae2b,
  ivory = 0xfff3c3;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const sides = [-1, 1],
  tau = 2 * Math.PI;

function sheet(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  paint(el.getContext("2d")!);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function kitchen(teal = false) {
  return sheet(768, 352, (c) => {
    const plum = "#230f2c",
      cream = "#fff4b9";
    c.fillStyle = plum;
    c.fillRect(0, 0, 768, 352);
    c.fillStyle = teal ? "#30b8b7" : "#ffae3f";
    c.fillRect(14, 12, 740, 300);
    for (let x = 22; x < 748; x += 40) {
      c.fillStyle = teal ? "#7efbf0" : "#ffdd67";
      c.fillRect(x, 20, 37, 210);
      c.fillStyle = teal ? "#126284" : "#fa6e29";
      c.fillRect(x, 92, 37, 4);
    }
    c.fillStyle = plum;
    for (let j = 0; j < 5; j++) {
      c.fillRect(144 * j + 90, 2, 11, 218);
      c.fillRect(34 + j * 147, 0, 97, 60);
      c.fillStyle = j % 2 ? "#d3253d" : "#563461";
      c.fillRect(38 + j * 147, 0, 89, 56);
      c.fillStyle = cream;
      c.font = '900 44px "Yu Gothic",sans-serif';
      c.textAlign = "center";
      c.fillText((teal ? "特製つけ麺" : "深夜営業中")[j], 82 + j * 147, 43);
      c.fillStyle = plum;
    }
    for (const x of teal ? [184, 424, 617] : [137, 322, 456, 645]) {
      c.fillStyle = plum;
      const disk = (x: number, y: number, r: number) => {
        c.beginPath();
        c.arc(x, y, r, 0, tau);
        c.fill();
      };
      disk(x, 159, 38);
      disk(x, 213, 24);
      disk(x, 254, 37);
      for (const s of sides) {
        c.strokeStyle = plum;
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(x + 9 * s, 144);
        c.lineTo(x + 17 * s, 112);
        c.lineTo(x + 40 * s, 98);
        c.stroke();
        disk(x + 40 * s, 98, 7);
      }
      c.fillStyle = cream;
      disk(x - 9, 154, 7);
      disk(x - 28, 154, 6);
      c.fillStyle = plum;
      c.fillRect(x + 39, 195, 44, 18);
      c.fillRect(x - 51, 204, 92, 8);
    }
    for (const [y, col] of [
      [218, "#b2352f"],
      [231, plum],
      [303, "#d52d3b"],
      [315, "#ff6f23"],
    ] as const) {
      c.fillStyle = col;
      c.fillRect(0, y, 768, 12);
    }
    for (let j = 0; j < 30; j++) {
      c.fillStyle = plum;
      c.fillRect(8 + j * 26, 240, 15, 66);
      c.fillStyle = "#f65622";
      c.fillRect(9 + j * 26, 243, 4, 60);
    }
  });
}
function fascia() {
  return sheet(1024, 168, (c) => {
    c.fillStyle = "#470c35";
    c.fillRect(0, 0, 1024, 168);
    c.fillStyle = "#ff202c";
    c.fillRect(3, 16, 1018, 136);
    c.fillStyle = "#ffb732";
    c.fillRect(8, 21, 1008, 126);
    c.fillStyle = "#98143b";
    c.fillRect(10, 28, 1004, 112);
    c.fillStyle = "#fff4be";
    c.textAlign = "center";
    c.font = 'italic 900 102px "Barlow Condensed",sans-serif';
    c.fillText("NIGHT NOODLE", 512, 117, 582);
    for (const x of [100, 928]) {
      for (let j = 0; j < 3; j++) {
        c.strokeStyle = "#ffca50";
        c.lineWidth = 9;
        c.beginPath();
        for (let k = 0; k <= 48; k++) c.lineTo(x + (k - 24) * 3, 64 + j * 21 + Math.sin(k * 0.27) * 9);
        c.stroke();
      }
    }
  });
}

export function noodleMarket(b: Batch, signs: Signs, vents: T.Vector3[]) {
  const counter = kitchen(),
    cool = kitchen(true);
  const crest = sheet(384, 384, (c) => {
    const disc = (r: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(192, 192, r, 0, tau);
      c.fill();
    };
    disc(187, "#22102d");
    disc(173, "#ffbc44");
    disc(165, "#fff3c3");
    disc(154, "#de1d30");
    c.fillStyle = "#fff2b5";
    c.font = '900 231px "Yu Mincho", "Yu Gothic", serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("麺", 192, 200, 224);
  });
  const redPaper = new T.LatheGeometry(
    [
      [0.01, -1.37],
      [0.76, -1.28],
      [0.97, -0.78],
      [1.02, 0],
      [0.97, 0.78],
      [0.76, 1.28],
      [0.01, 1.37],
    ].map(([x, y]) => new T.Vector2(x, y)),
    12,
  );
  const band = new T.CylinderGeometry(1, 1, 1, 12, 1, true);
  const endCap = new T.CylinderGeometry(1, 1, 1, 12);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 24),
    cube = new T.BoxGeometry();
  const center = pose(-14.71, 0, 0, -Math.PI * 0.5);
  function piece(
    m: T.Matrix4,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = cube,
    lit = false,
  ) {
    b.append(g, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m), new T.Color(c), lit);
  }
  function cable(m: T.Matrix4, a: number[], q: number[], r: number, c: number, lit = false) {
    b.cable(
      new T.Vector3().fromArray(a).applyMatrix4(m),
      new T.Vector3().fromArray(q).applyMatrix4(m),
      r,
      c,
      lit,
    );
  }
  function curl(m: T.Matrix4, points: number[][], r: number, c: number) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3().fromArray(p)));
    b.append(new T.TubeGeometry(curve, 16, r, 6, false), m, new T.Color(c), true);
  }
  function lantern(m: T.Matrix4, x: number, y: number, z: number, scale: number) {
    const base = m
      .clone()
      .multiply(pose(x, y, z))
      .scale(v(scale, scale, scale));
    piece(base, 0xff3c26, 0, 0, 0, 1, 1, 1, redPaper, true);
    for (const s of sides) {
      piece(base, ink, 0, s * 1.32, 0, 0.79, 0.26, 0.79, endCap);
      piece(base, gold, 0, s * 1, 0, 0.94, 0.127, 0.94, band, true);
      piece(base, ivory, 0, s * 0.54, 0, 1.04, 0.32, 1.04, band, true);
    }
    piece(base, ivory, 0, 0, 0, 1.05, 0.85, 1.05, band, true);
    signs.add(crest, m, x, y, z + 1.07 * scale, scale * 1.48, scale * 1.48);
    piece(base, red, 0, -1.82, 0, 0.21, 0.74, 0.22, endCap, true);
    signs.add(signs.halo, m, x, y, z + 1.3 * scale, 6 * scale, 6 * scale, 0, 0xff4a25);
  }
  function bowl(m: T.Matrix4) {
    const shape = new T.LatheGeometry(
      [
        [0.01, 0.06],
        [2.62, 0.06],
        [2.62, 0.84],
        [3.44, 0.94],
        [5.13, 2.4],
        [6.15, 4.08],
        [6.51, 5.82],
        [6.59, 6.4],
        [0.1, 6.4],
      ].map(([x, y]) => new T.Vector2(x, y)),
      32,
    );
    piece(m, red, 0, 0, 0, 1, 1, 1, shape, true);
    for (const [y, r, h, c] of [
      [0.66, 2.81, 0.42, ink],
      [1.29, 3.95, 0.28, gold],
      [3.62, 6.06, 0.26, ivory],
      [4.95, 6.48, 0.34, ivory],
      [5.47, 6.56, 0.23, gold],
      [5.83, 6.65, 0.25, ink],
      [6.29, 6.81, 0.36, ivory],
      [6.51, 6.58, 0.19, ink],
      [6.64, 6.28, 0.13, 0xfe8533],
    ]) {
      piece(m, c, 0, y, 0, r, h, r, cylinder, true);
    }
    for (let j = 0; j < 20; j++) {
      const stamp = m.clone().multiply(new T.Matrix4().makeRotationY((j * tau) / 20));
      piece(stamp, ivory, 0, 4.33, 6.31, 0.89, 0.86, 0.16, cube, true);
      piece(stamp, red, 0, 4.33, 6.43, 0.49, 0.48, 0.18, cube, true);
    }
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.55;
      curl(
        m,
        [
          [x * 1.7 - 0.65, 6.55, 1],
          [x - 0.71, 9.2, 1 + i * 0.11],
          [x + 0.12, 11.74, 1.28],
          [x, 14.65 + i * 0.12, 1],
          [x + 0.44, 15.57 + i * 0.04, 0.12],
          [x - 0.26, 14.14, -0.9],
        ],
        0.23,
        i % 2 ? 0xffb422 : 0xffef87,
      );
    }
    for (const a of sides) {
      cable(m, [-2.77, 14.02, a * 0.59], [7.9, 18.84 + a * 1.19, a * 1.03], 0.47, ink);
      cable(m, [3.3, 16.76 + a * 0.72, a * 0.85], [7.9, 18.84 + a * 1.19, a * 1.03], 0.55, 0xff4e29, true);
      cable(m, [7.3, 18.57 + a * 1.08, a * 1.02], [7.98, 18.84 + a * 1.19, a * 1.03], 0.57, ivory, true);
    }
    const shell = new T.SphereGeometry(1, 16, 10);
    piece(m, ivory, -3.81, 7.58, 0.62, 1.72, 2.04, 1.28, shell, true);
    piece(m, gold, -3.81, 7.85, 1.72, 1.18, 1.14, 0.47, shell, true);
    for (let j = 0; j < 3; j++) {
      const n = m
        .clone()
        .multiply(pose(j * 1.9 - 2.5, 8.55, -3.5))
        .multiply(new T.Matrix4().makeRotationZ(0.21 * j - 0.22));
      piece(n, 0x143a3a, 0, 0, 0, 1.88, 5.9, 0.29, cube, true);
      for (const i of [-1, 0, 1]) piece(n, 0x389969, i * 0.54, 0, 0.18, 0.2, 5.28, 0.07, cube, true);
    }
    for (let j = 0; j < 4; j++)
      piece(
        m,
        j % 2 ? 0x9bdb54 : 0x198d73,
        2.66 + j * 0.47,
        7.41,
        (j % 3) - 1,
        0.61,
        1.22,
        0.61,
        cylinder,
        true,
      );
    for (const s of sides) vents.push(v(s * 3.71, 7.22, -1.55).applyMatrix4(m));
    signs.add(signs.halo, m, 0, 6, 3.8, 21.5, 21.5, 0, 0xff7627);
  }

  // The overhead lane passes behind this facade. Keep the marquee and
  // every row of bulbs below its deck and above the lower camera envelope.
  piece(center, ink, 0, 11.42, 0, 32.4, 4.18, 1.26);
  signs.add(fascia(), center, 0, 11.4, 0.72, 23.1, 3.79);
  signs.add(signs.halo, center, 0, 11.4, 0.95, 32, 9.44, 0, 0xff4523);
  for (const s of sides) {
    piece(center, ink, s * 14.71, 5.41, 0, 3.4, 12.25, 2.9);
    piece(center, rust, s * 14.71, 5.41, 1.5, 2.99, 12.25, 0.23, cube, true);
    for (let k = 0; k < 5; k++) lantern(center, s * 14.43, 2.07 + k * 2.74, 2.45, 0.76);
    for (let k = 0; k < 2; k++)
      piece(center, gold, s * (13.2 + 2.52 * k), 5.7, 1.86, 0.24, 12, 0.24, cube, true);
    piece(center, red, s * 14.12, 9.26, -12, 2.33, 0.36, 25.6, cube, true);
    for (let j = 1; j <= 6; j++) lantern(center, 14.31 * s, 7.8, -3.61 * j, 0.75);
    for (let j = 0; j < 2; j++) {
      const x = s * 14.76,
        z = -8.26 - j * 11.48;
      piece(center, ink, x, 3.09, z, 0.44, 6.69, 11.26);
      signs.add(j === 0 ? cool : counter, center, x - s * 0.25, 3.66, z, 10.85, 5.06, (-s * Math.PI) / 2);
      piece(center, red, x - s * 0.27, 1.03, z, 0.32, 0.21, 11.13, cube, true);
      piece(center, gold, x - s * 0.27, 6.36, z, 0.32, 0.19, 11.13, cube, true);
    }
  }
  for (let j = -7; j <= 7; j++) piece(center, ivory, j * 1.58, 9.26, 0.67, 0.41, 0.38, 0.35, cylinder, true);
  for (const s of sides) {
    const stand = pose(-27, 0, 21.82 * s, -Math.PI * 0.5 - s * 0.42);
    piece(stand, ink, 0, -1.4, 0, 12.46, 13.12, 11.45);
    piece(stand, rust, 0, 3.85, 0, 11.89, 5.61, 11.77, cube, true);
    signs.add(s === 1 ? counter : cool, stand, 0, 4.11, 5.96, 11.24, 5.15);
    for (const side of sides) piece(stand, ink, side * 5.58, 4, 0.0, 1.08, 5.67, 12.22);
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 2.11;
      piece(stand, ink, x, 5.86, 6.04, 2, 0.29, 0.53);
      piece(stand, gold, x, 5.69, 6.13, 1.74, 0.14, 0.34, cube, true);
    }
    piece(stand, ink, 0, 6.9, 0, 13.13, 0.83, 12.32);
    piece(stand, red, 0, 6.78, 0, 13.24, 0.35, 12.47, cube, true);
    piece(stand, ivory, 0, 1.44, 0, 12.2, 0.24, 11.96, cube, true);
    if (s === 1) bowl(stand.clone().multiply(pose(0, 7.37, 0)));
    else {
      piece(stand, ink, 0, 16, 0, 1.15, 20, 1.16);
      piece(stand, ink, 0, 23.74, 1.87, 12.89, 1.11, 1.12);
      for (const x of [-1, 1]) piece(stand, red, x * 4, 15.46, 0.1, 0.96, 16.8, 0.95, cube, true);
      lantern(stand, 0, 16.16, 2.72, 4.81);
    }
  }
  return counter;
}
