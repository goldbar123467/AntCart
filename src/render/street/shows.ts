import * as T from "three";
import { ant, bowl, box, disc, fade, INK, line, word, type Pen, type Tile } from "./sheet";

// What the big crossing watches: four programmes of two pictures each. They
// change on the beat, all screens at once. And the arrows, one for each part of
// town, that show the way into a corner. All of them are ten metres wide, so
// they have a sheet of their own.

const WIDE = 504,
  HIGH = 376,
  GAP = 8;
type Show = (c: Pen, w: number, h: number, now: number) => void;

const dots = (c: Pen, w: number, h: number, color: string) => {
  for (let y = 0; y < h; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < w; x += 22) disc(c, color, x, y, 8 * (0.3 + 0.7 * (y / h)));
};
/** The line of text along the bottom. */
const ticker = (c: Pen, w: number, h: number, text: string, ink: string, paper = INK) => {
  box(c, paper, 0, h - 58, w, 58);
  word(c, text, w / 2, h - 28, 40, ink, w - 40, INK, 0);
};

const shows: Record<string, Show> = {
  // The star of the night. Everybody at the crossing knows the words.
  idol(c, w, h, now) {
    fade(c, now ? "#ff2f8e" : "#ff5fae", now ? "#7a1fd6" : "#ff2f8e", 0, 0, w, h);
    dots(c, w, h, "#ffffff2e");
    for (let k = 0; k < 9; k++) {
      const a = (k + now * 0.5) * 0.7;
      line(c, "#fff27a", 9, [w * 0.44 + Math.cos(a) * 180, h * 0.56 + Math.sin(a) * 170, w * 0.44 + Math.cos(a) * 330, h * 0.56 + Math.sin(a) * 320]);
    }
    ant(c, w * 0.44, h * 0.5 - now * 10, 84, "#3d1b52", { sing: !now, mic: true, arms: [now ? 1.5 : 0.5, 0.9], shirt: "#33e0d0" });
    word(c, "六", w * 0.87, h * 0.26, 104, "#fff", 110, "#7a1fd6", 16);
    word(c, "子", w * 0.87, h * 0.58, 104, "#fff", 110, "#7a1fd6", 16);
    ticker(c, w, h, now ? "SING ALONG!" : "ROKKO LIVE TONIGHT", "#fff27a");
  },
  // Who the soup is for.
  hungry(c, w, h, now) {
    fade(c, "#12b886", "#0a5f6e", 0, 0, w, h);
    dots(c, w, h, "#d8ffe926");
    const [x, y] = [w * 0.38, h * 0.54];
    for (const s of [-1, 1]) {
      c.fillStyle = s < 0 ? "#f0892c" : "#2d2440";
      c.beginPath();
      c.moveTo(x + s * 128, y - 40);
      c.lineTo(x + s * 112, y - 172);
      c.lineTo(x + s * 18, y - 108);
      c.fill();
    }
    disc(c, "#fffaf0", x, y, 140, 0.84);
    disc(c, "#f0892c", x - 88, y - 62, 44, 0.8);
    for (const s of [-1, 1]) {
      if (now) {
        disc(c, "#ffe14a", x + s * 58, y - 18, 30, 1.05);
        disc(c, INK, x + s * 54, y - 14, 13, 1.7);
      } else line(c, INK, 10, [x + s * 84, y - 10, x + s * 58, y - 26, x + s * 32, y - 10]);
      for (const k of [0, 1]) line(c, INK, 5, [x + s * 96, y + 22 + k * 20, x + s * 170, y + 10 + k * 34]);
    }
    disc(c, "#ff5c7a", x, y + 16, 12, 0.8);
    if (now) {
      disc(c, "#a81a30", x, y + 60, 34, 1.05);
      disc(c, "#ff8fa3", x, y + 78, 20, 0.6);
    } else line(c, INK, 8, [x - 30, y + 38, x - 14, y + 48, x, y + 36, x + 14, y + 48, x + 30, y + 38]);
    word(c, now ? "まだ?" : "腹ぺこ", w * 0.82, h * 0.3, 78, "#fff27a", 160, INK, 16);
    word(c, now ? "STILL HUNGRY" : "SO HUNGRY", w * 0.82, h * 0.5, 34, "#fff", 160, INK, 8);
    ticker(c, w, h, "WHERE IS MY RAMEN?", "#7affc0");
  },
  soup(c, w, h, now) {
    fade(c, "#ffcf24", "#ff5a2a", 0, 0, w, h);
    dots(c, w, h, "#ffffff30");
    const x = w * 0.38;
    for (let k = -2; k <= 2; k++) line(c, "#ffffffc0", 20, [x + k * 48, h * 0.42, x + k * 48 + (now ? 20 : -20), h * 0.28, x + k * 48 + (now ? -14 : 14), h * 0.12]);
    bowl(c, x, h * 0.48, 132);
    const up = now ? 56 : 0;
    if (now) for (let k = 0; k < 5; k++) line(c, "#ffe29a", 8, [x + k * 11, h * 0.32, x - 10 + k * 13, h * 0.48]);
    for (const s of [0, 26]) line(c, "#7d2f1c", 12, [x + 8 + s, h * 0.48 - up, w * 0.8 + s, h * 0.05 - up * 0.4]);
    word(c, now ? "熱々" : "麺", w * 0.84, h * 0.52, now ? 78 : 130, "#fff", 150, "#a81a30", 20);
    ticker(c, w, h, now ? "DELIVERED BY KART" : "NIGHT NOODLE", "#fff3d6", "#a81a30");
  },
  shoes(c, w, h, now) {
    fade(c, now ? "#33e0d0" : "#8f3fff", now ? "#1c3fd1" : "#ff2f8e", 0, 0, w, h);
    dots(c, w, h, "#ffffff2a");
    for (let k = 0; k < 6; k++) {
      const [x, y] = [84 + (k % 3) * 168, 96 + Math.floor(k / 3) * 128 + ((k + now) % 2 ? -12 : 6)];
      box(c, "#fff", x - 62, y + 18, 124, 20, 9);
      c.fillStyle = ["#ffe14a", "#ff4f7a", "#7affc0"][(k + now) % 3];
      c.beginPath();
      c.moveTo(x - 60, y + 20);
      c.lineTo(x - 54, y - 40);
      c.lineTo(x - 10, y - 40);
      c.quadraticCurveTo(x + 6, y - 6, x + 58, y + 2);
      c.lineTo(x + 62, y + 20);
      c.fill();
      for (let j = 0; j < 3; j++) line(c, "#fff", 6, [x - 16 + j * 13, y - 26 + j * 10, x - 2 + j * 13, y - 32 + j * 10]);
    }
    ticker(c, w, h, now ? "BUY FIVE, GET ONE" : "ONE FOR EVERY FOOT", "#fff27a");
  },
};
export const showNames = Object.keys(shows);

// --- Arrows. They point to the right, for a left-hander they are turned over,
// so nothing on them may be a letter.
const ARROW = 192;
/** The outline every arrow shares, `grow` pixels fatter. */
const shaft = (c: Pen, grow: number) => {
  c.beginPath();
  c.moveTo(22 - grow, 58 - grow);
  c.lineTo(318 - grow * 0.4, 58 - grow);
  c.lineTo(318 - grow * 0.4, 20 - grow * 1.7);
  c.lineTo(484 + grow * 1.5, 96);
  c.lineTo(318 - grow * 0.4, 172 + grow * 1.7);
  c.lineTo(318 - grow * 0.4, 134 + grow);
  c.lineTo(22 - grow, 134 + grow);
  c.closePath();
};
const body = (c: Pen, rim: string, face: string) => {
  for (const [grow, dye] of [[13, INK], [7, rim], [-3, INK], [-7, face]] as const) {
    c.fillStyle = dye;
    shaft(c, grow);
    c.fill();
  }
};
/** Three hooks that run to the right. */
const hooks = (c: Pen, now: number, on: string, off: string, thick = 17) => {
  for (let k = 0; k < 4; k++) line(c, (k + now) % 2 ? on : off, thick, [62 + k * 86, 72, 94 + k * 86, 96, 62 + k * 86, 120]);
};
const arrows: Record<string, Show> = {
  // Two chopsticks hold it, and there is a fishcake on it.
  ramen(c, _w, _h, now) {
    body(c, "#ffc53a", "#c8203c");
    for (const y of [82, 110]) line(c, "#fff3d6", 11, [52, y, 300, y + (y > 96 ? -4 : 4)]);
    for (const [r, dye] of [[42, INK], [37, "#fff8ee"], [25, "#ff4f8a"], [16, "#fff8ee"], [8, "#ff4f8a"]] as const) disc(c, dye, 372, 96, r);
    for (let k = 0; k < 4; k++) disc(c, (k + now) % 2 ? "#ffe14a" : "#a8542a", 52 + k * 82, 58, 8);
    for (let k = 0; k < 4; k++) disc(c, (k + now) % 2 ? "#a8542a" : "#ffe14a", 52 + k * 82, 134, 8);
  },
  karaoke(c, _w, _h, now) {
    body(c, now ? "#ff4fa8" : "#38efff", "#1f1147");
    hooks(c, now, "#ff4fa8", "#38efff");
    line(c, "#ffffff", 5, [64 + now * 86, 78, 88 + now * 86, 96, 64 + now * 86, 114]);
  },
  pharmacy(c, _w, _h, now) {
    body(c, "#eafff2", "#0a3d2c");
    // Lamps in rows, like over every pharmacy.
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 5; j++) {
        const on = (i + Math.abs(j - 2) + now * 3) % 6 < 3;
        disc(c, on ? "#2cff94" : "#125a40", 44 + i * 15, 68 + j * 14, 5.4);
      }
    box(c, INK, 366, 58, 76, 76, 6);
    box(c, "#2cf08a", 392, 66, 24, 60);
    box(c, "#2cf08a", 374, 84, 60, 24);
  },
  // A sleeve, an arm and a paw.
  cats(c, _w, _h, now) {
    const y = 96 + (now ? 9 : -6);
    for (const [grow, dye] of [[11, INK], [0, "#fffaf0"]] as const) {
      line(c, dye, 78 + grow * 2, [92, 100, 356, y]);
      disc(c, dye, 398, y, 68 + grow);
    }
    disc(c, "#f0892c", 196, 88, 26, 0.7);
    disc(c, "#2d2440", 288, 112, 20, 0.7);
    for (const [grow, dye] of [[9, INK], [0, "#c92a44"]] as const) box(c, dye, 34 - grow, 46 - grow, 74 + grow * 2, 104 + grow * 2, 16);
    disc(c, INK, 122, 100, 25);
    disc(c, "#ffc53a", 122, 100, 18);
    disc(c, "#ff8fa3", 392, y + 6, 26, 0.84);
    for (const [dx, dy] of [[30, -38], [56, -12], [56, 20], [26, 42]]) disc(c, "#ff8fa3", 392 + dx, y + dy, 12);
    // It shows where to go, for whoever only sees a paw.
    for (const k of [0, 1]) line(c, k === now ? "#c92a44" : "#ffb8c4", 13, [176 + k * 60, 72, 202 + k * 60, 98, 176 + k * 60, 124]);
  },
  // A board with a rope over it, and two lanterns.
  sake(c, _w, _h, now) {
    body(c, "#c92a3a", "#c98a5a");
    c.fillStyle = "#a56a44";
    for (const y of [82, 108]) c.fillRect(34, y, 284, 4);
    for (const x of [96, 214]) {
      disc(c, INK, x, 96, 42, 1.08);
      disc(c, now === Number(x > 100) ? "#ff5a3a" : "#b32a24", x, 96, 36, 1.08);
      disc(c, "#fff0c4", x, 96, 17, 1.5);
    }
    line(c, "#fff3d6", 15, [300, 74, 336, 60, 336, 132, 300, 118]);
    line(c, "#ffe1a0", 17, [352, 70, 412, 96, 352, 122]);
  },
  capsule(c, _w, _h, now) {
    body(c, "#8fd0ff", "#17308f");
    for (let k = 0; k < 4; k++) {
      const x = 66 + k * 76;
      disc(c, "#dfe9ff", x, 96, 32);
      disc(c, (k + now) % 2 ? "#ffe09a" : "#4c8dff", x, 96, 23);
      if ((k + now) % 2) ant(c, x, 98, 8, "#4a2f6b", { arms: [0, 0] });
    }
    line(c, "#c9f6ff", 18, [372, 66, 420, 96, 372, 126]);
  },
  pachinko(c, _w, _h, now) {
    body(c, "#ff3f6c", "#4b1a86");
    // Golden bulbs all the way round.
    const path = [[34, 70], [322, 70], [322, 42], [450, 96], [322, 150], [322, 122], [34, 122], [34, 70]];
    let i = 0;
    for (let k = 1; k < path.length; k++) {
      const [[ax, ay], [bx, by]] = [path[k - 1], path[k]],
        n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 25));
      for (let j = 0; j < n; j++, i++) disc(c, (i + now) % 2 ? "#ffe14a" : "#ff8a3d", ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n, 9);
    }
    for (let k = 0; k < 3; k++) line(c, "#fff7b0", 15, [96 + k * 78 + now * 22, 82, 116 + k * 78 + now * 22, 96, 96 + k * 78 + now * 22, 110]);
  },
  park(c, _w, _h, now) {
    body(c, "#fff3d6", "#ffc23a");
    c.save();
    shaft(c, -7);
    c.clip();
    c.fillStyle = INK;
    for (let k = -1; k < 8; k++) {
      const x = k * 76 + now * 38;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 38, 0);
      c.lineTo(x + 96, 96);
      c.lineTo(x + 38, 192);
      c.lineTo(x, 192);
      c.lineTo(x + 58, 96);
      c.fill();
    }
    c.restore();
  },
};
export const arrowNames = Object.keys(arrows);

export function paintShows() {
  const el = document.createElement("canvas"),
    tiles = new Map<string, Tile>(),
    [w, h] = [WIDE + GAP, HIGH + GAP];
  // Two pairs in a row: the programmes above, the arrows below.
  el.width = w * 4;
  el.height = Math.ceil(showNames.length / 2) * h + Math.ceil(arrowNames.length / 2) * ARROW;
  const c = el.getContext("2d")!;
  const put = (name: string, draw: Show, i: number, top: number, high: number) => {
    const [x, y] = [(i % 2) * w * 2, top + Math.floor(i / 2) * high];
    for (const now of [0, 1]) {
      c.save();
      c.beginPath();
      // What fills its field runs on into the gap, so that nothing shines in.
      c.rect(x + now * w, y, w, high);
      c.clip();
      c.translate(x + now * w, y);
      draw(c, w, high, now);
      c.restore();
    }
    tiles.set(name, { u: (x + GAP / 2) / el.width, v: 1 - (y + high - GAP / 2) / el.height, w: WIDE / el.width, h: (high - GAP) / el.height });
  };
  showNames.forEach((name, i) => put(name, shows[name], i, 0, h));
  arrowNames.forEach((name, i) => put("arrow " + name, arrows[name], i, Math.ceil(showNames.length / 2) * h, ARROW));
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  /** The second picture of a pair lies this far to the right. */
  return { map, tiles, pair: 0.25 };
}
