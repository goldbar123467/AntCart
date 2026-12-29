import * as T from "three";
import { ant, bowl, box, disc, fade, INK, line, word, type Pen, type Tile } from "./sheet";

// What the big crossing watches: four programmes of two pictures each. They
// change on the beat, all screens at once. On a sheet of their own, because
// they are ten metres wide.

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

export function paintShows() {
  const el = document.createElement("canvas");
  el.width = (WIDE + GAP) * 2;
  el.height = showNames.length * (HIGH + GAP);
  const c = el.getContext("2d")!,
    tiles = new Map<string, Tile>();
  showNames.forEach((name, i) => {
    const y = i * (HIGH + GAP) + GAP / 2;
    for (const now of [0, 1]) {
      c.save();
      c.beginPath();
      // The background runs on into the gap, so that no neighbour shines in.
      c.rect(now * (WIDE + GAP), y - GAP / 2, WIDE + GAP, HIGH + GAP);
      c.clip();
      c.translate(now * (WIDE + GAP), y - GAP / 2);
      shows[name](c, WIDE + GAP, HIGH + GAP, now);
      c.restore();
    }
    tiles.set(name, { u: GAP / 2 / el.width, v: 1 - (y + HIGH) / el.height, w: WIDE / el.width, h: HIGH / el.height });
  });
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  /** The second picture of a pair lies half the sheet to the right. */
  return { map, tiles, pair: 0.5 };
}
