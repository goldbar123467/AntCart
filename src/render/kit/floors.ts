import type { Floor } from "./style";

type Brush = CanvasRenderingContext2D;
type Rand = () => number;
const W = 1536,
  H = 3072;
const any = <X>(list: readonly X[], random: Rand) => list[Math.floor(random() * list.length)];

/** Every floor keeps the same frame, so the edge of the road always reads the
 * same way: a dark gutter, a bright line, then the surface. */
function frame(c: Brush, gutter: string, line: string, tick: string) {
  for (const s of [0, 1]) {
    c.save();
    if (s) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    c.fillStyle = gutter;
    c.fillRect(0, 0, 92, H);
    c.fillStyle = line;
    c.fillRect(100, 0, 13, H);
    c.fillStyle = tick;
    for (let y = 0; y < H; y += 192) c.fillRect(26, y + 24, 40, 96);
    c.restore();
  }
}
const scuffs = (c: Brush, random: Rand, n: number, dark: string, light: string) => {
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 3 ? dark : light;
    c.fillRect(random() * W, random() * H, 3 + random() * 26, 1 + random() * 6);
  }
};
type Trim = [gutter: string, line: string, tick: string];

/** Boards or slats laid across the road. The joints rush past, which makes this
 * the fastest looking floor. `tall` divides 3072. */
export const slats =
  (tones: readonly string[], ink: string, tall: number, trim: Trim, { nails = "", cords = "" } = {}): Floor =>
  (c, random) => {
    for (let y = 0; y < H; y += tall) {
      c.fillStyle = any(tones, random);
      c.fillRect(0, y, W, tall);
      c.fillStyle = "#ffffff1f";
      c.fillRect(0, y + 5, W, tall * 0.13);
      c.fillStyle = ink;
      c.fillRect(0, y, W, 6);
      c.globalAlpha = 0.24;
      for (let i = 0; i < 5; i++) c.fillRect(random() * W, y + tall * (0.25 + random() * 0.6), 80 + random() * 420, 4);
      c.globalAlpha = 1;
      if (nails) {
        c.fillStyle = nails;
        for (const x of [170, 1348]) c.fillRect(x, y + tall / 2 - 7, 18, 14);
      }
    }
    if (cords) {
      c.fillStyle = cords;
      for (const x of [380, 1140]) for (let y = 0; y < H; y += tall) c.fillRect(x + ((y / tall) % 2 ? 9 : 0), y + 2, 15, tall - 4);
    }
    scuffs(c, random, 700, "#0c071c26", "#ffffff14");
    frame(c, ...trim);
  };

/** Planks along the road, with staggered ends. */
export const planks =
  (tones: readonly string[], ink: string, across: number, trim: Trim, { nails = "", split = 0 } = {}): Floor =>
  (c, random) => {
    const wide = W / across;
    for (let i = 0; i < across; i++) {
      let y = -random() * 700;
      while (y < H) {
        const tall = 620 + Math.floor(random() * 3) * 190;
        c.fillStyle = any(tones, random);
        c.fillRect(i * wide, y, wide, tall);
        c.fillStyle = ink;
        c.fillRect(i * wide, y, wide, 7);
        c.globalAlpha = 0.25;
        for (let k = 0; k < 4; k++) c.fillRect(i * wide + (0.15 + random() * 0.7) * wide, y + random() * tall * 0.6, 4, 90 + random() * 260);
        c.globalAlpha = 1;
        if (nails) {
          c.fillStyle = nails;
          for (const f of [0.2, 0.74]) c.fillRect((i + f) * wide, y + 28, 13, 13);
        }
        y += tall;
      }
      c.fillStyle = ink;
      c.fillRect(i * wide - 4, 0, 8, H);
      c.fillStyle = "#ffffff1c";
      c.fillRect(i * wide + 6, 0, 9, H);
    }
    if (split) {
      c.fillStyle = ink;
      c.fillRect(W / 2 - split / 2, 0, split, H);
    }
    scuffs(c, random, 600, "#0c071c26", "#ffffff14");
    frame(c, ...trim);
  };

/** Squares in two tones: tiles, gingham, waffle, checked cloth. */
export const checks =
  (tones: readonly [string, string, string?], ink: string, size: number, trim: Trim, { joint = 6, shine = true } = {}): Floor =>
  (c, random) => {
    for (let j = 0; j < H / size; j++)
      for (let i = 0; i < W / size; i++) {
        const n = (i % 2) + (j % 2);
        c.fillStyle = tones[2] ? (tones[n] as string) : tones[(i + j) % 2] ?? tones[0];
        c.fillRect(i * size, j * size, size, size);
        c.fillStyle = ink;
        c.fillRect(i * size, j * size, size, joint);
        c.fillRect(i * size, j * size, joint, size);
        if (shine) {
          c.fillStyle = "#ffffff26";
          c.fillRect(i * size + joint, j * size + joint, size - joint, size * 0.09);
        }
      }
    scuffs(c, random, 500, "#0c071c24", "#ffffff14");
    frame(c, ...trim);
  };

/** Plain sheet with ruled lines: paper, metal, cloth on a roll. */
export const ruled =
  (sheet: string, rule: string, gap: number, trim: Trim, { margin = "", thick = 8, dots = "" } = {}): Floor =>
  (c, random) => {
    c.fillStyle = sheet;
    c.fillRect(0, 0, W, H);
    c.fillStyle = rule;
    for (let y = 0; y < H; y += gap) c.fillRect(0, y, W, thick);
    if (margin) {
      c.fillStyle = margin;
      c.fillRect(300, 0, 10, H);
      c.fillRect(1226, 0, 10, H);
    }
    if (dots) {
      c.fillStyle = dots;
      for (let y = gap / 2; y < H; y += gap) for (let x = 150; x < W - 100; x += 118) c.fillRect(x, y - 9, 34, 18);
    }
    scuffs(c, random, 800, "#0c071c22", "#ffffff1c");
    frame(c, ...trim);
  };

// --- Moving road: 256 units are one arrow long, and it flows upwards. --------------
type Flow = (c: Brush) => void;
/** Treads of a conveyor or an escalator. */
export const belt =
  (tread: string, groove: string): Flow =>
  (c) => {
    c.fillStyle = tread;
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      c.fillStyle = groove;
      c.fillRect(0, y, 256, 13);
      c.fillStyle = "#ffffff26";
      c.fillRect(0, y + 13, 256, 7);
    }
  };
/** Long ripples for water, syrup and wind. */
export const stream =
  (deep: string, crest: string): Flow =>
  (c) => {
    c.fillStyle = deep;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = crest;
    for (const [x, y, h] of [[16, 20, 92], [70, 140, 80], [186, 46, 104], [232, 170, 70], [120, 210, 40]]) {
      c.beginPath();
      c.roundRect(x, y, 11, h, 6);
      c.roundRect(x + 17, y + h * 0.3, 7, h * 0.5, 4);
      c.fill();
    }
  };

// --- Rough ground: 512 units are 8 m, and the canvas has to wrap. -----------------
const R = 512;
/** Draw something near an edge again on the opposite side. */
function wrapped(c: Brush, x: number, y: number, reach: number, draw: () => void) {
  for (const dx of [-R, 0, R])
    for (const dy of [-R, 0, R]) {
      if (x + dx < -reach || x + dx > R + reach || y + dy < -reach || y + dy > R + reach) continue;
      c.save();
      c.translate(x + dx, y + dy);
      draw();
      c.restore();
    }
}
type Rough = (c: Brush, random: Rand) => void;

/** Rounded lumps with an ink underline: gravel, rice, moss, crushed ice. */
export const lumps =
  (ground: string, tones: readonly string[], ink: string, n: number, [w, h]: [number, number], turn = Math.PI): Rough =>
  (c, random) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, R, R);
    for (let i = 0; i < n; i++) {
      const [x, y, k, a, dye] = [random() * R, random() * R, 0.6 + random() * 0.8, (random() - 0.5) * turn * 2, any(tones, random)];
      wrapped(c, x, y, 60, () => {
        c.rotate(a);
        for (const [dy, paint, s] of [[4, ink, 1.12], [0, dye, 1]] as const) {
          c.fillStyle = paint;
          c.beginPath();
          c.ellipse(0, dy, w * k * s, h * k * s, 0, 0, 7);
          c.fill();
        }
        c.fillStyle = "#ffffff55";
        c.fillRect(-w * k * 0.4, -h * k * 0.55, w * k * 0.5, h * k * 0.24);
      });
    }
  };

/** Long wavy strands with bits floating between them: noodles, yarn, grass. */
export const strands =
  (ground: string, tones: readonly string[], ink: string, n: number, thick: number, bits: readonly string[] = []): Rough =>
  (c, random) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, R, R);
    c.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const [x, y, a, bend, dye] = [random() * R, random() * R, random() * 6.3, 40 + random() * 50, any(tones, random)];
      wrapped(c, x, y, 170, () => {
        c.rotate(a);
        for (const [w, paint] of [[thick + 9, ink], [thick, dye]] as const) {
          c.strokeStyle = paint;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(-130, 0);
          c.bezierCurveTo(-60, -bend, -10, bend, 50, 0);
          c.quadraticCurveTo(90, -bend * 0.7, 130, 0);
          c.stroke();
        }
      });
    }
    bits.forEach((dye, j) => {
      for (let i = 0; i < 5; i++) {
        const [x, y] = [random() * R, random() * R];
        wrapped(c, x, y, 40, () => {
          c.lineWidth = 22;
          c.strokeStyle = ink;
          c.beginPath();
          c.arc(0, 0, 15 + (j % 2) * 5, 0, 7);
          c.stroke();
          c.lineWidth = 12;
          c.strokeStyle = dye;
          c.stroke();
        });
      }
    });
  };

/** Torn flat scraps: paper, foil, nori, felt. */
export const scraps =
  (ground: string, tones: readonly string[], ink: string, n: number, size: number, marks = ""): Rough =>
  (c, random) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, R, R);
    for (let i = 0; i < n; i++) {
      const [x, y, a, dye] = [random() * R, random() * R, random() * 6.3, any(tones, random)];
      const corners = Array.from({ length: 5 }, (_, k) => {
        const t = (k * Math.PI * 2) / 5,
          r = size * (0.6 + random() * 0.6);
        return [Math.cos(t) * r, Math.sin(t) * r * 0.8];
      });
      wrapped(c, x, y, size * 1.4, () => {
        c.rotate(a);
        for (const [s, paint] of [[1.16, ink], [1, dye]] as const) {
          c.fillStyle = paint;
          c.beginPath();
          for (const [u, v] of corners) c.lineTo(u * s, v * s);
          c.fill();
        }
        if (marks) {
          c.fillStyle = marks;
          for (let k = -1; k < 2; k++) c.fillRect(-size * 0.4, k * size * 0.24, size * (0.5 + 0.2 * ((i + k) & 1)), 5);
        }
      });
    }
  };
