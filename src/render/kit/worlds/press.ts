import { belt, checks, ruled, scraps } from "../floors";
import { INK, bottle, luggage, mast, pile, reel, stack, stake } from "../props";
import type { KitStyle } from "../style";

const cyan = 0x00b4f0,
  magenta = 0xff1f86,
  yellow = 0xffd21c,
  paper = 0xfff4d4,
  wood = 0xe0b07a;
/** Misprint Mile: ink pots, paper rolls and pencils. */
export const kit: KitStyle = {
  accent: [yellow, magenta],
  // Pencils laid end to end: rubber, ferrule, paint, bare wood, lead.
  rail: {
    radius: 0.44,
    height: 0.6,
    sides: 6,
    paint: (i, j, s) => {
      const k = i % 13;
      return k === 0 ? INK : k === 1 ? 0xff9fbd : k === 2 ? 0xc9ced9 : k === 12 ? wood : j % 2 ? (s < 0 ? cyan : magenta) : s < 0 ? 0x0a86c4 : 0xd4126b;
    },
    size: (i) => (i % 13 === 0 ? 0.08 : i % 13 === 12 ? 0.62 : 1),
  },
  curb: { top: 0xa99fc6, face: 0x5a4f88 },
  dyes: { KerbA: INK, KerbB: paper, Island: magenta, RodA: cyan },
  cord: magenta,
  row: { props: [bottle([cyan], paper, INK), reel([paper, 0xf2e3b6], magenta), bottle([magenta], paper, INK), bottle([yellow], paper, INK), reel([0xf2e3b6, paper], cyan)], spacing: 1.95 },
  post: stake([yellow, yellow, yellow, wood], INK, 1.65, 0.17),
  beat: stack([bottle([cyan, magenta, yellow], paper, INK), 0, 0.5]),
  mast: mast(INK, cyan, 5.4, "flag"),
  hazard: pile([[0.72, 0.8, 0xfffaf0], [0.5, 0.55, paper]]),
  totems: [stack([luggage([cyan, magenta], paper), 0], [bottle([yellow], paper, INK), 1.6, 0.75]), stake([magenta, magenta, magenta, wood], INK, 3.2, 0.42)],
  floors: {
    // A page out of an exercise book.
    deck: ruled("#f3ead0", "#8fc6e6", 96, ["#191031", "#ff1f86", "#00b4f0"], { margin: "#ff7fae", thick: 7 }),
    forks: [
      // Yesterday's paper.
      ruled("#cfc7b4", "#8a8296", 48, ["#191031", "#fff4d4", "#ff1f86"], { thick: 14 }),
      // Film strip.
      ruled("#241a40", "#3b2d62", 192, ["#ffd21c", "#191031", "#191031"], { dots: "#fff4d4", thick: 10 }),
      // Cutting mat.
      checks(["#1f8a72", "#1c806a"], "#8fe0c0", 128, ["#0f4a40", "#ffd21c", "#fff4d4"], { joint: 4, shine: false }),
    ],
  },
  rough: scraps("#b9a8d6", ["#fff4d4", "#fffaf0", "#ffd21c", "#7fd8f7", "#ff8fbf"], "#3a2a66", 62, 40, "#8a7fb0"),
  stencil: {
    dye: 0xf4e6f8,
    draw(c) {
      // Registration mark.
      c.lineWidth = 15;
      for (const r of [40, 76]) {
        c.beginPath();
        c.arc(0, 0, r, 0, 7);
        c.stroke();
      }
      c.fillRect(-7, -108, 14, 216);
      c.fillRect(-108, -7, 216, 14);
    },
  },
  flow: belt("#e9dfc4", "#b7a8d0"),
  spill: [cyan, magenta, yellow, INK],
  trail: 0xfff4d4,
};
