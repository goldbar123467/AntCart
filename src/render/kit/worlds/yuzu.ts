import { belt, checks, lumps, planks, ruled } from "../floors";
import { bottle, can, mast, stack, stake, wedge } from "../props";
import type { KitStyle } from "../style";

const orange = 0xff6a1a,
  yellow = 0xffc21c,
  cream = 0xfff8d2,
  blue = 0x1c8fd6,
  mint = 0x3fc9b0;
/** Yuzu Breakwater: cans, straws and fruit crates on the quay. */
export const kit: KitStyle = {
  accent: [yellow, orange],
  // Paper straws.
  rail: { radius: 0.42, height: 0.6, sides: 8, paint: (i, j, s) => ((2 * i + j) % 8 < 4 ? (s < 0 ? blue : orange) : cream) },
  curb: { top: 0x8fc0cf, face: 0x4d7f94 },
  dyes: { KerbA: orange, KerbB: cream, Island: 0x6cc04a, RodA: orange },
  cord: cream,
  row: { props: [can([orange, yellow], cream), can([mint, blue], cream), bottle([0x7cc7a0, 0xf0a63a], cream, orange), can([yellow, orange], cream), can([blue, mint], yellow)], spacing: 1.85 },
  post: stake([cream, orange, cream, orange, cream], yellow, 1.7, 0.16),
  beat: wedge(orange, cream, yellow, 0.75),
  mast: mast(0x24507a, orange, 5.4, "flag"),
  hazard: can([orange, blue], cream, 0xd5dbe6, 0.62, 1.35),
  totems: [wedge(orange, cream, yellow, 1.25), stack([bottle([0x7cc7a0], cream, orange), 0]), wedge(0x8fce3a, cream, 0xd9f06a, 1.1)],
  floors: {
    // Fruit crate boards.
    deck: planks(["#d99a5b", "#cf8d4f", "#e2a768"], "#5b3024", 8, ["#24507a", "#fff8d2", "#ff6a1a"], { nails: "#5b3024" }),
    forks: [
      // Can line conveyor.
      ruled("#2f5674", "#1a344d", 128, ["#1a344d", "#ffc21c", "#fff8d2"], { dots: "#4d7f9c", thick: 14 }),
      // Ice tray.
      checks(["#a9e6f2", "#8ed8ec"], "#3f8fb4", 256, ["#1c8fd6", "#ffffff", "#ffc21c"], { joint: 16 }),
      ruled("#c89a68", "#a87a4c", 96, ["#6b4630", "#fff8d2", "#ff6a1a"], { thick: 12 }),
    ],
  },
  rough: lumps("#e88a1c", ["#ffc13d", "#ffd873", "#ffab2b"], "#b85c10", 150, [30, 13], 0.8),
  stencil: {
    dye: 0xffb52e,
    draw(c) {
      // A slice of yuzu.
      c.lineWidth = 16;
      c.beginPath();
      c.arc(0, 0, 98, 0, 7);
      c.stroke();
      for (let i = 0; i < 8; i++) {
        c.save();
        c.rotate((i * Math.PI) / 4);
        c.fill(new Path2D("M7-16L30-70Q18-80 0-80Q-18-80-30-70L-7-16Z"));
        c.restore();
      }
    },
  },
  flow: belt("#2f5674", "#1a344d"),
  spill: [0xffa81f, 0xffd94a, 0x8fce3a],
  trail: 0xfff3c0,
};
