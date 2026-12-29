import { belt, checks, lumps, ruled, slats } from "../floors";
import { INK, bottle, bowl, maki, mast, pile, stack, stake } from "../props";
import type { KitStyle } from "../style";

const red = 0xff4a30,
  lime = 0xc6f643,
  rice = 0xfff8de,
  blue = 0x2450c8,
  salmon = 0xff8a5c,
  nori = 0x1c4038;
/** Maki Switch: the belt of a sushi bar. */
export const kit: KitStyle = {
  accent: [lime, red],
  // Lacquered chopsticks, thick end to thin end.
  rail: {
    radius: 0.46,
    height: 0.6,
    sides: 8,
    paint: (i, _, s) => (i % 15 === 0 ? INK : i % 15 === 3 || i % 15 === 5 ? 0xffc738 : i % 15 > 11 ? rice : s < 0 ? blue : red),
    size: (i) => 1.1 - 0.05 * (i % 15),
  },
  curb: { top: 0x7f93d8, face: 0x33479c },
  dyes: { KerbA: red, KerbB: rice, Island: nori, RodA: blue },
  cord: lime,
  row: { props: [maki([salmon, lime]), maki([0xffc738, red]), maki([lime, salmon]), bottle([0x4a1c26], rice, red, 2.1), maki([red, 0xffc738])], spacing: 1.95 },
  post: stake([rice, red, red, red], red, 1.7, 0.15),
  beat: stack([maki([salmon, 0xffc738, lime]), 0, 0.55]),
  mast: mast(INK, red, 5.2, "flag"),
  hazard: pile([[0.74, 0.62, 0x8fd03a], [0.5, 0.5, 0xa6e04a], [0.24, 0.36, 0xc6f643]]),
  totems: [stack([maki([salmon, lime]), 0], [maki([0xffc738, red]), 1.9, 0.72]), bowl(blue, rice, 0xffc738)],
  floors: {
    // Bamboo rolling mat.
    deck: slats(["#cfc07a", "#c2b26c", "#d8ca88", "#b9ad66"], "#4d4a30", 64, ["#1c2c4a", "#fff8de", "#ff4a30"], { cords: "#fff8de" }),
    forks: [
      // A sheet of nori.
      ruled("#23483e", "#1b3a33", 96, ["#0f2422", "#c6f643", "#fff8de"], { thick: 20 }),
      // Salmon.
      slats(["#ff8f60", "#ff8656", "#ff9a6e"], "#ffd9c0", 192, ["#7a2a24", "#fff8de", "#c6f643"]),
      checks(["#c0392f", "#b23029"], "#6b1a20", 256, ["#2a0c1d", "#ffc738", "#fff8de"]),
    ],
  },
  rough: lumps("#e6dcc0", ["#fffdf2", "#fff8de", "#f8efd2"], "#b5a57e", 190, [30, 13]),
  stencil: {
    dye: 0xd6dcf2,
    draw(c) {
      // Catch of the day.
      c.fill(new Path2D("M0-108C52-70 56 6 0 58L44 104H-44L0 58C-56 6-52-70 0-108Z"));
      c.globalCompositeOperation = "destination-out";
      c.beginPath();
      c.arc(18, -58, 10, 0, 7);
      c.fill();
      c.lineWidth = 9;
      for (const y of [-26, 0, 26]) c.stroke(new Path2D(`M-24 ${y - 8}Q0 ${y + 10} 24 ${y - 8}`));
    },
  },
  flow: belt("#55628c", "#232c52"),
  spill: [0x5a2418, 0x8fd03a, 0x3a1410],
  trail: 0xffeed0,
};
