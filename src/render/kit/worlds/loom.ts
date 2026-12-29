import { belt, checks, ruled, slats, strands } from "../floors";
import { cap, cushion, mast, pin, spool, stack } from "../props";
import type { KitStyle } from "../style";

const red = 0xff4027,
  saffron = 0xffc52a,
  indigo = 0x3f49c4,
  silk = 0xfff4c8,
  teal = 0x27b8b0,
  wood = 0xd9a066;
/** Spindle Riot: spools, pins and yarn from a sewing box. */
export const kit: KitStyle = {
  accent: [saffron, red],
  // Two-ply yarn. The plies bulge as they cross.
  rail: { radius: 0.42, height: 0.6, sides: 8, paint: (i, j, s) => ((3 * i + j) % 8 < 4 ? (s < 0 ? indigo : red) : saffron), size: (i) => (i % 2 ? 1.12 : 0.9) },
  curb: { top: 0x8d80cc, face: 0x4a3d86 },
  dyes: { KerbA: indigo, KerbB: silk, Island: red, RodA: saffron },
  cord: red,
  row: { props: [spool([red, teal], wood), spool([saffron, indigo], wood), spool([teal, 0xff7fb0], wood), spool([indigo, saffron], wood)], spacing: 1.88 },
  post: pin([red, saffron, teal, indigo], 1.7),
  beat: pin([silk, 0xff7fb0, saffron], 1.35, 0.26),
  mast: mast(0x2a1a56, red, 5.4, "flag"),
  hazard: cap(0xcfd6e6, 0x8f9ab4),
  totems: [cushion(red, [saffron, teal, silk, indigo, 0xff7fb0]), stack([spool([teal, saffron], wood), 0])],
  floors: {
    // Gingham.
    deck: checks(["#fff4c8", "#f2705a", "#f9b592"], "#c84a38", 192, ["#2a1a56", "#ffc52a", "#fff4c8"], { joint: 3, shine: false }),
    forks: [
      // Denim with a double seam.
      ruled("#3f5590", "#384c84", 24, ["#1f2a56", "#ffb04a", "#ffb04a"], { margin: "#ffb04a", thick: 8 }),
      // Tape measure.
      ruled("#ffd23c", "#2a1a56", 96, ["#e0a51c", "#2a1a56", "#2a1a56"], { thick: 9 }),
      // Ribbon.
      slats(["#d9304a", "#e23c54", "#cf2842"], "#8a1430", 192, ["#8a1430", "#fff4c8", "#ffc52a"]),
    ],
  },
  rough: strands("#5a49a8", ["#8f7ff0", "#ff7fb0", "#7f6fe0", "#a596ff"], "#2f2370", 56, 15, ["#ffc52a"]),
  stencil: {
    dye: 0xf5d99a,
    draw(c) {
      // A button, sewn on in a hurry.
      c.lineWidth = 22;
      c.beginPath();
      c.arc(0, 0, 90, 0, 7);
      c.stroke();
      c.lineWidth = 13;
      c.stroke(new Path2D("M-30-30L30 30M30-30L-30 30"));
      for (const x of [-30, 30])
        for (const y of [-30, 30]) {
          c.beginPath();
          c.arc(x, y, 16, 0, 7);
          c.fill();
        }
    },
  },
  flow: belt("#4a3d86", "#2a1a56"),
  spill: [red, indigo, teal],
  trail: 0xffe9b8,
};
