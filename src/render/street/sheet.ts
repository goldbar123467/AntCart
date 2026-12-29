import * as T from "three";
import { mulberry32 } from "../../game/random";

// One painted sheet for the whole street: walls, windows, shops and signs. It
// is drawn once at load. Everything built from it can share a single draw call.
// Walls are painted pale, since every house tints them. The rest has its own
// colours and shines by itself.

export type Pen = CanvasRenderingContext2D;
type Draw = (c: Pen, w: number, h: number) => void;
export interface Tile {
  u: number;
  /** Lower edge. */
  v: number;
  /** Size in the sheet, 0 to 1. */
  w: number;
  h: number;
}
export const INK = "#15112b";
const SIZE = 2048,
  PAD = 4,
  CREAM = "#fff3d6";
const KANA = '"Hiragino Kaku Gothic StdN","Yu Gothic","Noto Sans CJK JP","Noto Sans JP","MS Gothic",sans-serif';

export function box(c: Pen, color: string, x: number, y: number, w: number, h: number, round = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, round);
  c.fill();
}
export function disc(c: Pen, color: string, x: number, y: number, r: number, squash = 1) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, r, r * squash, 0, 0, 7);
  c.fill();
}
export function line(c: Pen, color: string, wide: number, points: number[]) {
  c.strokeStyle = color;
  c.lineWidth = wide;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
}
export function fade(c: Pen, top: string, bottom: string, x: number, y: number, w: number, h: number) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
}
/** Fat letters with a rim, squeezed into `wide`. */
export function word(c: Pen, text: string, x: number, y: number, size: number, color: string, wide: number, rim = INK, thick = size * 0.16) {
  c.font = `900 ${size}px ${KANA}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const squeeze = Math.min(1, wide / c.measureText(text).width);
  c.save();
  c.translate(x, y);
  c.scale(squeeze, 1);
  if (thick) {
    c.strokeStyle = rim;
    c.lineWidth = thick;
    c.strokeText(text, 0, 0);
  }
  c.fillStyle = color;
  // Twice, a hair apart: many systems have no heavy Japanese face.
  c.fillText(text, -size * 0.012, 0);
  c.fillText(text, size * 0.012, 0);
  c.restore();
}

interface Pose {
  sing?: boolean;
  /** How high the hands are, 0 to 1.5. */
  arms?: [left: number, right: number];
  mic?: boolean;
  band?: string;
  back?: boolean;
  shirt?: string;
}
/** One of the citizens, from the front. `r` is the radius of the head. */
export function ant(c: Pen, x: number, y: number, r: number, skin: string, o: Pose = {}) {
  const [left, right] = o.arms ?? [0.3, 0.3];
  // The body, two pairs of arms, then the head over both.
  disc(c, o.shirt ?? skin, x, y + r * 1.75, r * 0.78, 1.15);
  for (const [s, up] of [
    [-1, left],
    [1, right],
  ]) {
    line(c, skin, r * 0.26, [x + s * r * 0.6, y + r * 1.45, x + s * r * 1.25, y + r * (1.7 - up * 0.7), x + s * r * 1.45, y + r * (1.7 - up * 2.1)]);
    line(c, skin, r * 0.22, [x + s * r * 0.6, y + r * 1.9, x + s * r * 1.15, y + r * 2.3]);
  }
  for (const s of [-1, 1]) {
    line(c, skin, r * 0.15, [x + s * r * 0.35, y - r * 0.8, x + s * r * 0.62, y - r * 1.45, x + s * r * 1.02, y - r * 1.55]);
    disc(c, skin, x + s * r * 1.05, y - r * 1.55, r * 0.19);
  }
  disc(c, skin, x, y, r, 0.92);
  if (o.band) box(c, o.band, x - r * 0.97, y - r * 0.62, r * 1.94, r * 0.3, r * 0.1);
  if (o.back) return;
  for (const s of [-1, 1]) {
    disc(c, "#fff", x + s * r * 0.4, y - r * 0.08, r * 0.33, 1.15);
    if (o.sing) line(c, INK, r * 0.13, [x + s * r * 0.6, y, x + s * r * 0.4, y - r * 0.2, x + s * r * 0.2, y]);
    else disc(c, INK, x + s * r * 0.36, y - r * 0.02, r * 0.17, 1.2);
  }
  if (o.sing) disc(c, "#7d1734", x, y + r * 0.52, r * 0.3, 1.1);
  else line(c, INK, r * 0.12, [x - r * 0.25, y + r * 0.45, x, y + r * 0.58, x + r * 0.25, y + r * 0.45]);
  if (o.mic) {
    const mx = x + r * 1.45,
      my = y + r * (1.7 - right * 2.1);
    line(c, "#3b3558", r * 0.24, [mx, my, mx - r * 0.42, my - r * 0.42]);
    disc(c, "#e8e6ff", mx - r * 0.5, my - r * 0.5, r * 0.28);
  }
}
/** A lucky cat on a shelf, seen from the front. */
function cat(c: Pen, x: number, foot: number, h: number, fur: string, up: number) {
  const r = h * 0.3;
  disc(c, fur, x, foot - h * 0.27, h * 0.29, 0.98);
  line(c, fur, h * 0.17, [x + h * 0.24, foot - h * 0.36, x + h * 0.33, foot - h * (0.62 + up * 0.22)]);
  disc(c, fur, x, foot - h * 0.66, r, 0.86);
  for (const s of [-1, 1]) {
    c.fillStyle = fur;
    c.beginPath();
    c.moveTo(x + s * r * 0.95, foot - h * 0.72);
    c.lineTo(x + s * r * 0.8, foot - h * 1.02);
    c.lineTo(x + s * r * 0.15, foot - h * 0.86);
    c.fill();
    line(c, INK, h * 0.035, [x + s * r * 0.62, foot - h * 0.66, x + s * r * 0.4, foot - h * 0.72, x + s * r * 0.2, foot - h * 0.66]);
  }
  box(c, "#c92a44", x - r * 0.8, foot - h * 0.47, r * 1.6, h * 0.075, h * 0.03);
  disc(c, "#ffc53a", x, foot - h * 0.4, h * 0.075);
  disc(c, "#ff7d8e", x, foot - h * 0.6, h * 0.03);
}
function lantern(c: Pen, x: number, y: number, r: number, color: string, glyph = "") {
  disc(c, color, x, y, r, 1.25);
  c.fillStyle = "#0002";
  for (let k = -2; k <= 2; k++) c.fillRect(x - r, y + k * r * 0.45, r * 2, r * 0.09);
  disc(c, "#fff4c9aa", x - r * 0.1, y, r * 0.5, 1.4);
  box(c, INK, x - r * 0.5, y - r * 1.42, r, r * 0.26);
  box(c, INK, x - r * 0.5, y + r * 1.18, r, r * 0.26);
  if (glyph) word(c, glyph, x, y, r * 1.1, INK, r * 1.6, INK, 0);
}
export function bowl(c: Pen, x: number, y: number, r: number) {
  disc(c, "#ffe29a", x, y, r, 0.36);
  for (let k = -2; k <= 2; k++) line(c, "#ffb347", r * 0.07, [x + k * r * 0.3 - r * 0.1, y - r * 0.12, x + k * r * 0.3 + r * 0.12, y + r * 0.16]);
  disc(c, "#fff8ee", x + r * 0.4, y - r * 0.08, r * 0.24, 0.6);
  disc(c, "#ff4f8a", x + r * 0.4, y - r * 0.08, r * 0.1, 0.6);
  c.fillStyle = "#c92a44";
  c.beginPath();
  c.ellipse(x, y, r, r * 0.95, 0, 0, Math.PI);
  c.fill();
  box(c, "#ffc53a", x - r, y - r * 0.03, r * 2, r * 0.12);
  box(c, "#7d1734", x - r * 0.42, y + r * 0.86, r * 0.84, r * 0.2);
}
function bulbs(c: Pen, x: number, y: number, w: number, h: number, step: number, colors: string[]) {
  let i = 0;
  const dot = (px: number, py: number) => disc(c, colors[i++ % colors.length], px, py, step * 0.27);
  for (let a = 0; a <= w; a += step) dot(x + a, y);
  for (let a = step; a <= h; a += step) dot(x + w, y + a);
  for (let a = w - step; a >= 0; a -= step) dot(x + a, y + h);
  for (let a = h - step; a > 0; a -= step) dot(x, y + a);
}

// --- Walls, pale, four by four metres, without a seam.
const speckle = (c: Pen, w: number, h: number, seed: number, n: number, color: string, size: number) => {
  const random = mulberry32(seed);
  c.fillStyle = color;
  for (let i = 0; i < n; i++) c.fillRect(random() * w, random() * h, 1 + random() * size, 1 + random() * size);
};
const grime = (c: Pen, w: number, h: number, seed: number) => {
  const random = mulberry32(seed);
  for (let i = 0; i < 9; i++) {
    const x = 10 + random() * (w - 30),
      y = random() * h * 0.5;
    fade(c, "#2b244c38", "#2b244c00", x, y, 3 + random() * 13, h * 0.2 + random() * (h - y) * 0.7);
  }
};
const walls: Record<string, Draw> = {
  brick(c, w, h) {
    c.fillStyle = "#5d5470";
    c.fillRect(0, 0, w, h);
    const [bw, bh] = [w / 4, h / 10];
    for (let j = 0; j < 10; j++)
      for (let i = -1; i < 4; i++) {
        const tone = 176 + ((((i + 4) % 4) * 53 + j * 37) % 70),
          x = (i + (j % 2) / 2) * bw;
        box(c, `rgb(${tone},${tone - 6},${tone - 10})`, x + 2, j * bh + 2, bw - 4, bh - 4, 2);
        c.fillStyle = "#ffffff2e";
        c.fillRect(x + 3, j * bh + 2, bw - 6, 3);
      }
    speckle(c, w, h, 7, 90, "#2b244c30", 5);
    grime(c, w, h, 5);
  },
  tile(c, w, h) {
    c.fillStyle = "#8a86a6";
    c.fillRect(0, 0, w, h);
    const n = 12,
      s = w / n;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const tone = 205 + ((i * 7 + j * 13 + i * j) % 9) * 5;
        box(c, `rgb(${tone - 8},${tone - 2},${tone})`, i * s + 1.5, j * s + 1.5, s - 3, s - 3, 2);
        c.fillStyle = "#ffffff70";
        c.fillRect(i * s + 4, j * s + 4, s * 0.45, 2.5);
      }
    grime(c, w, h, 15);
  },
  plaster(c, w, h) {
    c.fillStyle = "#dcd6d8";
    c.fillRect(0, 0, w, h);
    speckle(c, w, h, 21, 500, "#ffffff50", 6);
    speckle(c, w, h, 22, 380, "#5b517518", 9);
    // A patch where it fell off and shows the bricks.
    const k = w / 256;
    c.fillStyle = "#8b7f90";
    c.beginPath();
    for (const [x, y] of [[150, 170], [196, 158], [230, 182], [222, 214], [180, 226], [148, 206]]) c.lineTo(x * k, y * k);
    c.fill();
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) box(c, "#b7a5a6", (158 + i * 21 + (j % 2) * 8) * k, (172 + j * 12) * k, 17, 9);
    line(c, "#6c6283", 2, [40, 0, 52, 34, 44, 60, 60, 96]);
    grime(c, w, h, 25);
  },
  concrete(c, w, h) {
    c.fillStyle = "#c3c3d0";
    c.fillRect(0, 0, w, h);
    speckle(c, w, h, 31, 420, "#ffffff38", 5);
    speckle(c, w, h, 32, 420, "#4a446818", 7);
    c.fillStyle = "#6f6b88";
    c.fillRect(0, 0, w, 4);
    c.fillRect(0, h / 2 - 2, w, 4);
    c.fillRect(0, 0, 4, h);
    c.fillRect(w / 2 - 2, 0, 4, h);
    for (const x of [0.12, 0.38, 0.62, 0.88]) for (const y of [0.12, 0.38, 0.62, 0.88]) disc(c, "#77728f", x * w, y * h, 4);
    grime(c, w, h, 35);
  },
  metal(c, w, h) {
    const n = 16,
      s = w / n;
    for (let i = 0; i < n; i++) {
      fade(c, "#d6d6e2", "#c9c5d2", i * s, 0, s * 0.45, h);
      c.fillStyle = "#918ca8";
      c.fillRect(i * s + s * 0.45, 0, s * 0.3, h);
      c.fillStyle = "#b0acc2";
      c.fillRect(i * s + s * 0.75, 0, s * 0.25, h);
    }
    const random = mulberry32(41);
    for (let i = 0; i < 26; i++) fade(c, "#a8583a00", "#a8583a80", Math.floor(random() * n) * s, h * (0.5 + random() * 0.3), s * 0.5, h * 0.2);
    c.fillStyle = "#6f6a86";
    c.fillRect(0, 0, w, 6);
    grime(c, w, h, 45);
  },
  wood(c, w, h) {
    const random = mulberry32(51),
      n = 9;
    for (let j = 0; j < n; j++) {
      const tone = 168 + Math.floor(random() * 52),
        y = (j * h) / n;
      c.fillStyle = `rgb(${tone},${tone - 16},${tone - 30})`;
      c.fillRect(0, y, w, h / n);
      c.fillStyle = "#3d2a3e";
      c.fillRect(0, y, w, 4);
      c.fillStyle = "#4b35401f";
      for (let k = 0; k < 5; k++) c.fillRect(random() * w * 0.6, y + 6 + random() * (h / n - 9), w * (0.1 + random() * 0.3), 2);
    }
    c.fillStyle = "#3d2a3e";
    for (const x of [0, w / 2]) c.fillRect(x, 0, 5, h);
  },
  slabs(c, w, h) {
    c.fillStyle = "#8d88a0";
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 2; i++) {
        const tone = 178 + ((i * 31 + j * 17) % 40);
        box(c, `rgb(${tone},${tone - 4},${tone})`, i * (w / 2) + 3, j * (h / 4) + 3, w / 2 - 6, h / 4 - 6, 3);
      }
    speckle(c, w, h, 61, 160, "#3b355838", 6);
    disc(c, "#ff9ab866", w * 0.3, h * 0.3, 5);
    disc(c, "#3b355866", w * 0.72, h * 0.62, 6);
  },
  roof(c, w, h) {
    c.fillStyle = "#a9a4bb";
    c.fillRect(0, 0, w, h);
    speckle(c, w, h, 71, 900, "#5b557522", 6);
    line(c, "#7c7796", 5, [0, h * 0.5, w, h * 0.5]);
  },
};

// --- Windows. A dark frame all round, so that they read on any wall.
function frame(c: Pen, w: number, h: number, glass: () => void, bars = 1) {
  box(c, INK, 0, 0, w, h);
  c.save();
  c.beginPath();
  c.rect(9, 9, w - 18, h - 18);
  c.clip();
  glass();
  c.restore();
  c.fillStyle = INK;
  for (let i = 1; i <= bars; i++) c.fillRect((w * i) / (bars + 1) - 3, 0, 6, h);
}
const shine = (c: Pen, w: number, h: number, color: string) => {
  c.fillStyle = color;
  for (const [a, b] of [
    [0.1, 0.24],
    [0.3, 0.36],
  ]) {
    c.beginPath();
    c.moveTo(w * a, h);
    c.lineTo(w * (a + 0.45), 0);
    c.lineTo(w * (b + 0.45), 0);
    c.lineTo(w * b, h);
    c.fill();
  }
};
const windows: Record<string, Draw> = {
  dark: (c, w, h) =>
    frame(c, w, h, () => {
      fade(c, "#3a4478", "#232750", 0, 0, w, h);
      shine(c, w, h, "#7f8fd052");
    }),
  dusk: (c, w, h) =>
    frame(
      c,
      w,
      h,
      () => {
        fade(c, "#2c2a5a", "#5a2f66", 0, 0, w, h);
        shine(c, w, h, "#ff8ab83a");
      },
      2,
    ),
  curtain: (c, w, h) =>
    frame(
      c,
      w,
      h,
      () => {
        fade(c, "#ffd487", "#ffae55", 0, 0, w, h);
        for (const s of [0, 1]) for (let k = 0; k < 4; k++) box(c, k % 2 ? "#e97a4c" : "#d9623f", s ? w - 12 - k * 9 : 4 + k * 9, 0, 9, h);
        disc(c, "#fff2c0", w / 2, 22, 10);
      },
      0,
    ),
  blind: (c, w, h) =>
    frame(c, w, h, () => {
      fade(c, "#ffc877", "#ff9d4d", 0, 0, w, h);
      c.fillStyle = "#a5553c8c";
      for (let y = 6; y < h; y += 11) c.fillRect(0, y, w, 4);
    }),
  neighbour: (c, w, h) =>
    frame(
      c,
      w,
      h,
      () => {
        fade(c, "#ffdf95", "#ffb45e", 0, 0, w, h);
        ant(c, w * 0.52, h * 0.5, 21, "#5a2744", { arms: [0.2, 1] });
        box(c, "#b9713f", 0, h - 24, w, 20);
      },
      0,
    ),
  telly: (c, w, h) =>
    frame(c, w, h, () => {
      fade(c, "#5b7dd6", "#2f4c9e", 0, 0, w, h);
      box(c, "#c6ecff", w * 0.24, h * 0.38, w * 0.4, h * 0.3, 4);
      box(c, "#16224f", w * 0.36, h * 0.68, w * 0.16, h * 0.1);
      disc(c, "#16224f", w * 0.76, h * 0.72, 17);
    }),
  paper: (c, w, h) =>
    frame(c, w, h, () => {
      fade(c, "#ffeebf", "#ffd58c", 0, 0, w, h);
      c.fillStyle = "#8a4b35";
      for (let i = 1; i < 6; i++) c.fillRect((w * i) / 6, 0, 3, h);
      for (let i = 1; i < 5; i++) c.fillRect(0, (h * i) / 5, w, 3);
    }),
  garden: (c, w, h) =>
    frame(
      c,
      w,
      h,
      () => {
        fade(c, "#d3ff9e", "#7fcf6a", 0, 0, w, h);
        for (const [x, r] of [[30, 17], [62, 24], [96, 18]]) {
          disc(c, "#23704e", x, h - 34, r, 1.3);
          box(c, "#c4553c", x - 11, h - 30, 22, 20, 3);
        }
      },
      0,
    ),
  pod: (c, w, h) => pod(c, w, h, "#ffd27a", true),
  podBlue: (c, w, h) => pod(c, w, h, "#8fe3ff", false),
  podShut: (c, w, h) => pod(c, w, h, "#3f66c9", false, true),
  cooler(c, w, h) {
    box(c, "#d9d8e6", 0, 0, w, h);
    box(c, "#8f8ca8", 0, h - 14, w, 14);
    disc(c, "#3a365a", w * 0.4, h * 0.46, 41);
    disc(c, "#5e5a80", w * 0.4, h * 0.46, 35);
    c.save();
    c.translate(w * 0.4, h * 0.46);
    for (let k = 0; k < 4; k++) {
      c.rotate(Math.PI / 2);
      disc(c, "#2a2648", 17, 6, 15, 0.45);
    }
    c.restore();
    for (let y = 18; y < h - 26; y += 12) box(c, "#9c99b6", w * 0.78, y, w * 0.16, 5);
    disc(c, "#ff5c4a", w * 0.86, h - 26, 4);
  },
  posters(c, w, h) {
    // Four bills pasted next to each other.
    const bills = [["#ff3f6c", "祭", CREAM], ["#ffd23f", "六足", INK], ["#24c7c0", "歌", CREAM], [CREAM, "猫", "#c92a44"]];
    bills.forEach(([paper, text, ink], i) => {
      const [x, y] = [(i % 2) * (w / 2), Math.floor(i / 2) * (h / 2)];
      box(c, paper, x + 1, y + 1, w / 2 - 2, h / 2 - 2);
      word(c, text, x + w / 4, y + h * 0.2, 36, ink, w * 0.42, ink, 0);
      box(c, ink, x + 8, y + h / 2 - 16, w / 2 - 16, 5);
      c.fillStyle = "#0000001c";
      c.fillRect(x + 1, y + h * 0.22, w / 2 - 2, 2);
    });
  },
  washing(c, w, h) {
    // Six-sleeved shirts on a line, in front of a dark balcony door.
    fade(c, "#2d2f5e", "#1f1d42", 0, 0, w, h);
    line(c, "#c9c4e6", 3, [0, 20, w / 2, 27, w, 20]);
    for (const [x, color] of [[24, "#ff7f9f"], [64, CREAM], [103, "#5fd0e8"]] as const) {
      box(c, color, x - 11, 24, 22, 52, 3);
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(c, color, x + s * 15 - 5, 28 + k * 14, 10, 9, 2);
    }
    for (let x = 0; x < w; x += 14) box(c, "#4a4680", x, h - 40, 4, 40);
    box(c, "#6660a0", 0, h - 42, w, 6);
  },
  plain(c, w, h) {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, h);
  },
};
function pod(c: Pen, w: number, h: number, light: string, guest: boolean, shut = false) {
  box(c, "#e6ecff", 0, 0, w, h);
  box(c, "#aab6e6", 0, h - 8, w, 8);
  disc(c, "#2b3f8f", w / 2, h / 2, 56, 0.86);
  disc(c, light, w / 2, h / 2, 48, 0.86);
  if (shut) {
    c.fillStyle = "#8fb0ff";
    for (let k = -3; k <= 3; k++) c.fillRect(w / 2 + k * 13 - 2, h / 2 - 36, 4, 72);
    return;
  }
  box(c, "#ffffff", w / 2 - 34, h / 2 + 12, 68, 16, 7);
  if (guest) ant(c, w / 2 - 14, h / 2 + 2, 15, "#7a3352", { arms: [0, 0] });
  else disc(c, "#ffffff", w / 2 + 20, h / 2 - 14, 7);
}

/** Karaoke rooms, two pictures each. They change on the beat, so they sing. */
function room(c: Pen, w: number, h: number, which: number, now: number) {
  frame(
    c,
    w,
    h,
    () => {
      fade(c, which ? "#7a2bd6" : "#ff3f9a", which ? "#ff4fae" : "#ffb03a", 0, 0, w, h);
      // Beams from the ceiling swing over.
      for (let k = 0; k < 4; k++) {
        const x = (k + 0.5) * (w / 4),
          lean = (now ? 34 : -34) * (k % 2 ? 1 : -1);
        c.fillStyle = ["#fff27a55", "#7afff055", "#ff9af055", "#9affa055"][k];
        c.beginPath();
        c.moveTo(x - 4, 0);
        c.lineTo(x + 4, 0);
        c.lineTo(x + lean + 30, h);
        c.lineTo(x + lean - 30, h);
        c.fill();
      }
      disc(c, "#eef0ff", w / 2, 18, 14);
      for (let k = 0; k < 5; k++) disc(c, now ? "#ffe14a" : "#4ae8ff", w / 2 - 10 + ((k * 7) % 21), 10 + ((k * 5) % 15), 2.6);
      const skins = which ? ["#3d1b52", "#8c2f39"] : ["#5a1f3c", "#1f4a5e"];
      ant(c, w * 0.3, h * 0.46 - now * 7, 25, skins[0], { sing: true, mic: true, arms: [now ? 1.4 : 0.4, 0.95], shirt: "#ffe14a" });
      ant(
        c,
        w * 0.7,
        h * 0.5 - (1 - now) * 8,
        22,
        skins[1],
        which ? { sing: true, mic: true, arms: [now ? 0.3 : 1.4, 0.95], shirt: "#4ae8ff" } : { arms: now ? [1.5, 0.4] : [0.4, 1.5], shirt: CREAM },
      );
      box(c, INK, 0, h - 22, w, 22);
      for (const [x, color] of [[0.16, "#7afff0"], [0.5, "#ffb03a"], [0.86, "#ff7f9f"]] as const) box(c, color, w * x - 6, h - 37, 12, 18, 2);
      word(c, "♪", w * (now ? 0.52 : 0.47), h * (now ? 0.24 : 0.32), 40, "#fff", 50, "#fff", 0);
      word(c, "♪", w * (now ? 0.92 : 0.89), h * (now ? 0.36 : 0.26), 32, "#ffe14a", 50, "#fff", 0);
    },
    0,
  );
}
function machines(c: Pen, w: number, h: number, now: number) {
  fade(c, "#40106b", "#1a0d42", 0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    const x = i * (w / 5) + 4,
      mid = x + w / 10 - 4;
    box(c, ["#ff3f6c", "#ffd23f", "#33e0d0", "#b46bff", "#ff8a3d"][(i + now) % 5], x, 8, w / 5 - 8, h - 60, 8);
    disc(c, "#1c1140", mid, 56, 20);
    disc(c, now === i % 2 ? "#fff7b0" : "#7afff0", mid, 56, 13);
    for (let k = 0; k < 7; k++) disc(c, "#fff", x + 9 + ((k * 11) % 28), 88 + ((k * 7) % 22), 2.5);
    ant(c, mid, h - 42, 15, i % 2 ? "#4a1f3c" : "#24345e", { back: true });
  }
}

/** A rolling shutter with an ant asleep on it, or the cat's paw that will open
 * it. */
function rolling(c: Pen, w: number, h: number, which: number) {
  for (let y = 0; y < h; y += 12) {
    box(c, "#8a7fb4", 0, y, w, 12);
    box(c, "#a99ed0", 0, y, w, 4);
    box(c, "#54497e", 0, y + 10, w, 2);
  }
  const paint = (draw: () => void) => {
    c.save();
    draw();
    c.restore();
    // The slats go through the paint.
    c.fillStyle = "#54497e66";
    for (let y = 0; y < h; y += 12) c.fillRect(0, y + 10, w, 2);
  };
  if (which)
    paint(() => {
      disc(c, "#c92a44", w / 2, h / 2, 74);
      disc(c, "#ffc53a", w / 2, h / 2, 64);
      disc(c, "#c92a44", w / 2, h * 0.6, 30, 0.82);
      for (const [x, y] of [[-40, -8], [-15, -34], [15, -34], [40, -8]]) disc(c, "#c92a44", w / 2 + x, h / 2 + y, 12, 1.25);
    });
  else
    paint(() => {
      ant(c, w * 0.42, h * 0.5, 40, "#3b1b4e", { arms: [0, 0], shirt: "#ff4f9a" });
      // Eyes shut, nightcap on.
      for (const s of [-1, 1]) {
        disc(c, "#3b1b4e", w * 0.42 + s * 16, h * 0.48, 15);
        line(c, CREAM, 5, [w * 0.42 + s * 27, h * 0.46, w * 0.42 + s * 17, h * 0.5, w * 0.42 + s * 7, h * 0.46]);
      }
      c.fillStyle = "#1ee0d0";
      c.beginPath();
      c.moveTo(w * 0.42 - 38, h * 0.36);
      c.quadraticCurveTo(w * 0.42 + 10, h * 0.02, w * 0.42 + 74, h * 0.3);
      c.lineTo(w * 0.42 + 36, h * 0.36);
      c.fill();
      disc(c, CREAM, w * 0.42 + 76, h * 0.33, 11);
      for (const [x, y, size] of [[0.76, 0.42, 34], [0.86, 0.26, 26], [0.93, 0.13, 18]]) word(c, "Z", w * x, h * y, size, CREAM, 60, "#3b1b4e", 7);
    });
  // The bar to pull it up by.
  box(c, INK, 0, h - 10, w, 10);
  box(c, "#ffc53a", w / 2 - 22, h - 9, 44, 6, 3);
}

// --- Shops, nine metres wide. The upper 92 lines are the sign over the door.
const HEAD = 92;
interface Shop {
  sign: [paper: string, ink: string, text: string, small: string];
  inside: Draw;
}
const shelf = (c: Pen, x: number, y: number, w: number, colors: string[], tall: number, seed: number) => {
  const random = mulberry32(seed);
  for (let at = x; at < x + w - 10; ) {
    const wide = 9 + random() * 13,
      high = tall * (0.6 + random() * 0.4);
    box(c, colors[Math.floor(random() * colors.length)], at, y - high, wide - 2, high, 2);
    at += wide;
  }
  box(c, INK, x, y, w, 5);
};
const shops: Record<string, Shop> = {
  ramen: {
    sign: ["#c8203c", CREAM, "らーめん", "NOODLES TILL DAWN"],
    inside(c, w, h) {
      fade(c, "#ffcf74", "#ff9440", 0, 0, w, h);
      for (const x of [20, 345]) shelf(c, x, 78, 150, ["#c92a44", CREAM, "#7d4a2c", "#3f8a68"], 26, x);
      ant(c, w / 2, 92, 28, "#5a2230", { band: "#fff", arms: [1.1, 0.7], shirt: "#fff" });
      for (const x of [110, 395]) {
        box(c, "#a9a6c2", x - 34, 98, 68, 48, 6);
        box(c, "#dedcf0", x - 38, 92, 76, 10, 4);
        for (let k = 0; k < 3; k++) line(c, "#ffffffb0", 9, [x - 20 + k * 20, 84, x - 26 + k * 20, 66, x - 14 + k * 20, 50]);
      }
      // A short curtain of five strips.
      for (let i = 0; i < 5; i++) {
        box(c, "#b01c38", 14 + i * 97.5, 0, 93, 38, 3);
        word(c, "ら麺ら麺ら"[i], 60 + i * 97.5, 19, 27, CREAM, 60, CREAM, 0);
      }
      box(c, "#b9713f", 0, h - 86, w, 16);
      box(c, "#7a4026", 0, h - 70, w, 70);
      for (let i = 0; i < 9; i++) box(c, "#5e2f22", i * 58, h - 70, 4, 70);
      for (const [x, skin] of [[90, "#31284f"], [210, "#8c2f39"], [320, "#2b5a4e"], [440, "#4a2f6b"]] as const) {
        ant(c, x, h - 72, 23, skin, { back: true });
        box(c, INK, x - 20, h - 14, 40, 9, 3);
      }
      bowl(c, 265, h - 92, 17);
      bowl(c, 150, h - 92, 17);
    },
  },
  izakaya: {
    sign: ["#3a1f2a", "#ffc861", "居酒屋", "THE SIXTH LEG"],
    inside(c, w, h) {
      box(c, "#4a2838", 0, 0, w, h);
      for (const x of [24, 270]) {
        fade(c, "#ffe9b0", "#ffb95c", x, 44, 218, h - 44);
        c.fillStyle = "#6b3528";
        for (let i = 0; i <= 5; i++) c.fillRect(x + i * 43.6 - 2, 44, 4, h);
        for (let i = 0; i < 4; i++) c.fillRect(x, 44 + i * 44, 218, 4);
        c.fillRect(x + 106, 44, 8, h);
      }
      c.globalAlpha = 0.5;
      ant(c, 90, 128, 24, "#7a3c2c", { arms: [0.4, 1.2] });
      ant(c, 160, 134, 22, "#7a3c2c", { arms: [1, 0.3] });
      ant(c, 420, 130, 24, "#7a3c2c", { arms: [0.3, 1.3] });
      c.globalAlpha = 1;
      for (let i = 0; i < 7; i++) lantern(c, 40 + i * 72, 34, 22, i % 2 ? "#fff0c4" : "#ff3d36", i % 2 ? "酒" : "");
      box(c, "#20304a", 0, h - 34, w, 34);
      for (let i = 0; i < 6; i++) box(c, CREAM, 250, 60 + i * 24, 14, 20);
    },
  },
  pachinko: {
    sign: ["#ffcf24", "#e01f5c", "パチンコ", "BALLS  BELLS  BLISS"],
    inside(c, w, h) {
      fade(c, "#7a1fae", "#27104f", 0, 0, w, h);
      c.save();
      c.translate(4, 14);
      machines(c, w / 2 - 4, h - 30, 0);
      c.translate(w / 2, 0);
      machines(c, w / 2 - 4, h - 30, 1);
      c.restore();
      box(c, "#ff3f6c", 0, 0, w, 14);
      bulbs(c, 10, 7, w - 20, h - 20, 21, ["#fff7b0", "#ff8a3d", "#7afff0"]);
    },
  },
  karaoke: {
    sign: ["#ff2f8e", "#ffffff", "カラオケ", "SING!  8 FLOORS"],
    inside(c, w, h) {
      fade(c, "#ff69b4", "#8a2be2", 0, 0, w, h);
      for (let k = 0; k < 9; k++) disc(c, "#ffffff30", (k * 61) % w, (k * 47) % 110, 7 + (k % 3) * 5);
      for (const x of [34, 372]) {
        box(c, "#3b1466", x, 34, 106, h - 34, 6);
        fade(c, "#ffe98a", "#ff9a5c", x + 9, 44, 88, h - 44);
        disc(c, "#3b1466", x + 84, h - 82, 6);
      }
      ant(c, 87, 118, 23, "#4a1540", { sing: true, mic: true, arms: [1.2, 1] });
      ant(c, 425, 118, 23, "#1d3a66", { arms: [1.3, 1.3] });
      // The microphone nobody can miss.
      line(c, "#2a1050", 34, [300, 196, 262, 112]);
      disc(c, "#e9e6ff", 250, 74, 42);
      c.fillStyle = "#8f88c4";
      for (let k = -3; k <= 3; k++) c.fillRect(212, 74 + k * 11, 76, 3);
      word(c, "♪", 190, 120, 66, "#fff27a", 60, "#8a2be2", 8);
      box(c, "#5c1a8c", 0, h - 22, w, 22);
    },
  },
  pharmacy: {
    sign: ["#ffffff", "#0c9a5c", "くすり", "FOR ALL SIX KNEES"],
    inside(c, w, h) {
      fade(c, "#eafff2", "#a9f2c8", 0, 0, w, h);
      for (let j = 0; j < 3; j++) for (const x of [14, 348]) shelf(c, x, 58 + j * 46, 150, ["#ff6b8a", "#ffd23f", "#38b6ff", "#ffffff", "#0c9a5c"], 32, x + j);
      ant(c, w / 2, 98, 26, "#234a5e", { shirt: "#fff", arms: [0.3, 1.1] });
      box(c, "#0c9a5c", 178, h - 74, 156, 74, 5);
      box(c, "#fff", 246, h - 60, 20, 48);
      box(c, "#fff", 232, h - 46, 48, 20);
      box(c, "#d5f7e3", 0, h - 14, w, 14);
    },
  },
  cats: {
    sign: ["#f2b01e", "#8c1f2c", "まねき屋", "LUCKY CATS, NEW + USED"],
    inside(c, w, h) {
      fade(c, "#ffe48a", "#ffab3a", 0, 0, w, h);
      for (let j = 0; j < 3; j++) {
        const n = 7 - j;
        for (let i = 0; i < n; i++) cat(c, ((i + 0.5) * (w - 20)) / n + 6, 62 + j * 68, 48 + j * 8, ["#fffaf0", "#ffc53a", "#fffaf0", "#3a2d4c"][(i * 3 + j) % 4], (i + j) % 2);
        box(c, "#a8432e", 0, 62 + j * 68, w, 9);
      }
      box(c, "#7d1734", 0, h - 28, w, 28);
    },
  },
  capsule: {
    sign: ["#1c3fd1", "#c9f6ff", "カプセル", "SLEEP SMALL"],
    inside(c, w, h) {
      fade(c, "#8fc2ff", "#3c63dd", 0, 0, w, h);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 5; i++) {
          if (j && i === 2) continue;
          const [x, y] = [55 + i * 101, 52 + j * 92];
          box(c, "#e6ecff", x - 45, y - 40, 90, 82, 12);
          disc(c, "#2b3f8f", x, y, 35, 0.9);
          disc(c, (i + j) % 3 ? "#ffe09a" : "#9ff0ff", x, y, 29, 0.9);
          if ((i * 2 + j) % 3 === 0) ant(c, x, y + 3, 11, "#4a2f6b", { arms: [0, 0] });
        }
      box(c, "#16224f", 214, h - 118, 86, 118, 5);
      fade(c, "#ffe9b0", "#ffc061", 223, h - 109, 68, 109);
      ant(c, 257, h - 52, 18, "#5a2744", { arms: [0.2, 1.3], shirt: "#1c3fd1" });
    },
  },
  radio: {
    sign: ["#0aa6a6", "#fff27a", "ラジオ", "TAB 13 FM  ON AIR"],
    inside(c, w, h) {
      box(c, "#1d2450", 0, 0, w, h);
      const screens = ["#7afff0", "#ff7fb0", "#fff27a", "#9ab8ff", "#ff9a5c"];
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 6; i++) {
          const [x, y] = [8 + i * 84, 6 + j * 70];
          box(c, (i + j) % 2 ? "#4b4f86" : "#6b3f5c", x, y, 78, 64, 6);
          if ((i * 2 + j) % 5 === 0) {
            disc(c, INK, x + 39, y + 32, 25);
            disc(c, "#8a86b0", x + 39, y + 32, 11);
          } else {
            box(c, screens[(i + j * 2) % 5], x + 8, y + 8, 50, 46, 8);
            if ((i + j) % 3 === 0) ant(c, x + 33, y + 28, 11, INK, { sing: true });
            for (let k = 0; k < 3; k++) disc(c, "#e8e6ff", x + 68, y + 16 + k * 14, 3.5);
          }
        }
      box(c, "#0d1130", 0, h - 14, w, 14);
    },
  },
  mart: {
    sign: ["#fff6df", "#5b2bbf", "アリマート", "ANT MART  24H"],
    inside(c, w, h) {
      fade(c, "#ffffff", "#dff0ff", 0, 0, w, h);
      for (let j = 0; j < 3; j++) shelf(c, 16, 62 + j * 44, 320, ["#ff5c7a", "#ffb02e", "#34c38f", "#4f8bff", "#b46bff", "#fff27a"], 34, 41 + j);
      box(c, "#5b2bbf", 0, 0, w, 10);
      box(c, "#ffb02e", 0, 10, w, 7);
      ant(c, 418, 98, 25, "#2b2350", { shirt: "#5b2bbf", arms: [0.2, 1.2] });
      box(c, "#5b2bbf", 356, h - 70, 156, 70);
      box(c, "#ffb02e", 356, h - 74, 156, 9);
      ant(c, 120, h - 58, 22, "#7a3c2c", { back: true });
      ant(c, 236, h - 56, 20, "#1f4a5e", { back: true });
      c.fillStyle = "#3b3558";
      for (const x of [0, 170, 344, 506]) c.fillRect(x, 0, 6, h);
    },
  },
  shutter: {
    sign: ["#4b4668", "#a9a3c8", "本  古書", "BACK AT DAWN"],
    inside(c, w, h) {
      for (let y = 0; y < h; y += 13) {
        box(c, "#7d789c", 0, y, w, 13);
        box(c, "#9a95b8", 0, y, w, 4);
        box(c, "#4e4970", 0, y + 11, w, 2);
      }
      c.save();
      c.translate(w * 0.46, h * 0.52);
      c.transform(1, -0.12, -0.2, 1, 0, 0);
      word(c, "夜行", 0, 0, 150, "#1ee0d0", 380, INK, 34);
      word(c, "夜行", -4, -6, 150, "#1ee0d0", 380, "#ff3f8e", 9);
      c.restore();
      for (let k = 0; k < 9; k++) box(c, "#1ee0d0", 70 + k * 41, h * 0.72, 4, 14 + ((k * 17) % 40), 2);
      box(c, CREAM, 418, 60, 62, 82);
      word(c, "猫?", 449, 92, 38, "#c92a44", 56, INK, 0);
      box(c, INK, 426, 124, 46, 5);
    },
  },
  laundry: {
    sign: ["#c6f4ff", "#1670b8", "コインランドリー", "SHIRTS WITH SIX SLEEVES"],
    inside(c, w, h) {
      fade(c, "#f2fdff", "#a6e2f5", 0, 0, w, h);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 5; i++) {
          const [x, y] = [8 + i * 101, 8 + j * 96];
          box(c, j ? "#ffffff" : "#e6f3ff", x, y, 94, 90, 6);
          disc(c, "#7ba6c9", x + 47, y + 50, 34);
          disc(c, "#1b3a66", x + 47, y + 50, 27);
          c.save();
          c.beginPath();
          c.arc(x + 47, y + 50, 26, 0, 7);
          c.clip();
          for (let k = 0; k < 4; k++) disc(c, ["#ff7f9f", "#ffd23f", "#7afff0", "#fff"][(k + i) % 4], x + 34 + ((k * 13 + i * 7) % 30), y + 44 + ((k * 11) % 26), 11);
          c.restore();
          box(c, "#ff5c4a", x + 8, y + 7, 18, 7);
          box(c, "#1670b8", x + 62, y + 7, 24, 7);
        }
      ant(c, 356, h - 58, 23, "#5a2744", { shirt: "#ffd23f" });
      box(c, CREAM, 332, h - 26, 48, 26, 2);
    },
  },
  arcade: {
    sign: ["#2a1470", "#7afff0", "ゲーム", "ONE MORE COIN"],
    inside(c, w, h) {
      fade(c, "#35208f", "#160b3e", 0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const x = 12 + i * 126;
        box(c, ["#ff4fae", "#33e0d0", "#ffd23f", "#ff7a3d"][i], x, 12, 112, h - 12, 8);
        fade(c, "#fff4d0", "#ffd4ec", x + 9, 38, 94, 104);
        line(c, "#5e5a80", 5, [x + 40 + i * 9, 38, x + 40 + i * 9, 66]);
        line(c, "#5e5a80", 5, [x + 28 + i * 9, 82, x + 40 + i * 9, 66, x + 52 + i * 9, 82]);
        for (let k = 0; k < 3; k++) cat(c, x + 28 + k * 28, 142, 40, ["#fffaf0", "#ff9ab8", "#ffc53a", "#8fe3ff"][(i + k) % 4], k % 2);
        box(c, INK, x + 9, 142, 94, 10);
        disc(c, "#fff", x + 36, 172, 9);
        box(c, "#fff", x + 62, 166, 26, 12, 4);
        for (let k = 0; k < 6; k++) disc(c, "#ffffffc0", x + 14 + k * 17, 25, 4.5);
      }
    },
  },
};
function shop({ sign: [paper, ink, text, small], inside }: Shop): Draw {
  return (c, w, h) => {
    c.save();
    c.beginPath();
    c.rect(0, HEAD, w, h - HEAD);
    c.clip();
    c.translate(0, HEAD);
    inside(c, w, h - HEAD);
    c.restore();
    box(c, INK, 0, 0, w, HEAD);
    box(c, paper, 6, 6, w - 12, HEAD - 14, 5);
    c.fillStyle = "#ffffff30";
    c.fillRect(8, 8, w - 16, 9);
    // The big word on the left, the small one under a rule on the right.
    word(c, text, w * 0.33, HEAD * 0.48, 62, ink, w * 0.56, ink, 3);
    word(c, small, w * 0.8, HEAD * 0.62, 21, ink, w * 0.34, ink, 0);
    box(c, ink, w * 0.64, HEAD * 0.3, w * 0.32, 5);
    // Posts at the ends, so that two shops never run into each other.
    for (const x of [0, w - 12]) box(c, INK, x, HEAD - 4, 12, h - HEAD + 4);
  };
}

// --- Signs that stick out into the street, tall and narrow.
const columns: Record<string, [paper: string, ink: string, text: string, foot: string]> = {
  karaoke: ["#ff2f8e", "#ffffff", "カラオケ", "♪"],
  ramen: ["#d5203c", "#fff3a0", "ラーメン", "麺"],
  izakaya: [CREAM, "#b01c38", "居酒屋", "2F"],
  pharmacy: ["#0fae68", "#ffffff", "くすり", "薬"],
  cats: ["#ffc53a", "#8c1f2c", "まねき猫", "福"],
  capsule: ["#2350e6", "#d6fbff", "カプセル", "寝"],
  pachinko: ["#ffdf3a", "#e01f5c", "パチンコ", "777"],
  coffee: ["#5a2f24", "#ffd9a0", "喫茶蟻", "珈琲"],
  bath: ["#17a3c9", "#ffffff", "銭湯", "湯"],
  skewers: ["#2a1838", "#ff8a3d", "焼き鳥", "酒"],
  shoes: ["#7a35e0", "#fff27a", "靴六本", "x6"],
  diner: ["#171331", "#38efff", "深夜食堂", "24H"],
  sushi: ["#ffffff", "#1c3fd1", "すし鮨", "魚"],
  arcade: ["#33145c", "#7affc0", "ゲーム", "1UP"],
};
function column([paper, ink, text, foot]: [string, string, string, string]): Draw {
  return (c, w, h) => {
    box(c, INK, 0, 0, w, h);
    box(c, paper, 7, 7, w - 14, h - 14, 6);
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.strokeRect(12, 12, w - 24, h - 24);
    const glyphs = [...text],
      step = (h - 104) / glyphs.length;
    glyphs.forEach((g, i) => {
      c.save();
      c.translate(w / 2, 20 + step * (i + 0.5));
      // The long vowel mark stands upright in a column.
      if (g === "ー") c.rotate(Math.PI / 2);
      word(c, g, 0, 0, Math.min(60, step * 0.86), ink, 60, ink, g > "ー" ? 0 : 3);
      c.restore();
    });
    box(c, ink, 14, h - 78, w - 28, 62, 4);
    word(c, foot, w / 2, h - 46, 40, paper, w - 36, paper, 0);
  };
}
const badges: Record<string, Draw> = {
  cross(c, w, h) {
    box(c, "#0a3d2c", 0, 0, w, h);
    box(c, "#25f08a", w * 0.36, 10, w * 0.28, h - 20);
    box(c, "#25f08a", 10, h * 0.36, w - 20, h * 0.28);
    box(c, "#d8ffe9", w * 0.43, 22, w * 0.14, h - 44);
    box(c, "#d8ffe9", 22, h * 0.43, w - 44, h * 0.14);
  },
  bowl(c, w, h) {
    box(c, "#ffdf9a", 0, 0, w, h);
    c.strokeStyle = "#c8203c";
    c.lineWidth = 9;
    c.strokeRect(5, 5, w - 10, h - 10);
    bowl(c, w / 2, h * 0.52, 44);
    for (let k = -1; k <= 1; k++) line(c, "#fff", 7, [w / 2 + k * 24, 46, w / 2 + k * 24 - 7, 32, w / 2 + k * 24 + 5, 20]);
  },
  face(c, w, h) {
    box(c, "#c8203c", 0, 0, w, h);
    cat(c, w * 0.47, h * 1.24, 150, "#fffaf0", 1);
  },
  note(c, w, h) {
    box(c, "#ff2f8e", 0, 0, w, h);
    disc(c, "#ffffff30", w / 2, h / 2, 54);
    word(c, "♪", w / 2, h * 0.54, 118, "#fff", 100, INK, 10);
  },
};
/** Far away houses: four by four windows, a few of them lit. */
const tower =
  (seed: number): Draw =>
  (c, w, h) => {
    const random = mulberry32(seed);
    c.fillStyle = "#4a4a86";
    c.fillRect(0, 0, w, h);
    const s = w / 4;
    for (let j = 0; j < 4; j++) {
      c.fillStyle = "#38386e";
      c.fillRect(0, j * s, w, 5);
      for (let i = 0; i < 4; i++) {
        const lit = random();
        box(c, lit < 0.2 ? "#ffc987" : lit < 0.3 ? "#8fd0ff" : lit < 0.34 ? "#ff8ac0" : "#2b2b5c", i * s + 9, j * s + 15, s - 18, s - 26);
        c.fillStyle = "#38386e";
        c.fillRect(i * s + s / 2 - 2, j * s + 15, 4, s - 26);
      }
    }
  };

export type ShopName = keyof typeof shops;
export const shopNames = Object.keys(shops);
export const columnNames = Object.keys(columns);

export function paintStreet() {
  const el = document.createElement("canvas");
  el.width = el.height = SIZE;
  const c = el.getContext("2d")!,
    tiles = new Map<string, Tile>();
  let [x, y, row, left] = [0, 0, 0, 0];
  const put = (name: string, w: number, h: number, draw: Draw) => {
    if (x + w + PAD * 2 > SIZE) [x, y, row] = [left, y + row, 0];
    if (y + h + PAD * 2 > SIZE) throw new Error(`No room for ${name} on the street's sheet`);
    const [px, py] = [x + PAD, y + PAD];
    c.save();
    c.translate(px, py);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw(c, w, h);
    c.restore();
    // Stretch the rim into the gap, so that no neighbour shines in from afar.
    c.drawImage(el, px, py, 1, h, px - PAD, py, PAD, h);
    c.drawImage(el, px + w - 1, py, 1, h, px + w, py, PAD, h);
    c.drawImage(el, px - PAD, py, w + PAD * 2, 1, px - PAD, py - PAD, w + PAD * 2, PAD);
    c.drawImage(el, px - PAD, py + h - 1, w + PAD * 2, 1, px - PAD, py + h, w + PAD * 2, PAD);
    tiles.set(name, { u: px / SIZE, v: 1 - (py + h) / SIZE, w: w / SIZE, h: h / SIZE });
    x += w + PAD * 2;
    row = Math.max(row, h + PAD * 2);
  };
  for (const [name, draw] of Object.entries(walls)) put(name, 248, 248, draw);
  for (const [name, draw] of Object.entries(windows)) put(name, 128, 128, draw);
  // Pairs lie side by side: the second picture is one step to the right.
  for (const which of [0, 1]) for (const now of [0, 1]) put(`room${which}${now ? " next" : ""}`, 248, 184, (c, w, h) => room(c, w, h, which, now));
  for (const now of [0, 1]) put(`machines${now ? " next" : ""}`, 248, 184, (c, w, h) => machines(c, w, h, now));
  // They fill the row: two rolling shutters for alleys that are still asleep.
  for (const [i, name] of ["gate", "gate paw"].entries()) put(name, 248, 184, (c, w, h) => rolling(c, w, h, i));
  // Shops are twice as tall. They start a row of their own.
  [x, y, row] = [0, y + row, 0];
  for (const [name, s] of Object.entries(shops)) put("shop " + name, 504, 316, shop(s));
  for (const [name, s] of Object.entries(columns)) put("sign " + name, 92, 440, column(s));
  // The rest shares the corner beside the signs, in two rows.
  left = x;
  row = 256;
  put("tower0", 248, 248, tower(3));
  put("tower1", 248, 248, tower(8));
  [x, y] = [left, y + 256];
  for (const [name, draw] of Object.entries(badges)) put("badge " + name, 128, 128, draw);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, tiles };
}
/** How far the second picture of a pair lies to the right of the first. */
export const PAIR = (248 + PAD * 2) / SIZE;
