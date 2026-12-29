import { belt, checks, lumps, planks, ruled } from "../floors";
import { INK, ball, bumper, coins, mast, stack, stake } from "../props";
import type { KitStyle } from "../style";

const orange = 0xff6a24,
  mint = 0x48ffdb,
  gold = 0xffd21e,
  ivory = 0xfff4cb,
  blue = 0x2f52d0,
  chrome = 0xbce8f2;
/** Riptide Tilt: the inside of a pinball table by the pool. */
export const kit: KitStyle = {
  accent: [gold, orange],
  // Flipper rubber stretched over pegs.
  rail: { radius: 0.36, height: 0.66, sides: 6, paint: (i, j, s) => (i % 7 === 0 ? chrome : j === 2 || j === 3 ? ivory : s < 0 ? mint : orange), size: (i) => (i % 7 < 2 ? 1.28 : 1) },
  curb: { top: 0x7f97e0, face: 0x33479c },
  dyes: { KerbA: orange, KerbB: ivory, Island: blue, RodA: orange },
  cord: chrome,
  row: { props: [bumper([orange], ivory), bumper([mint], ivory), coins([gold, 0xffb81c], INK), bumper([gold], ivory), bumper([0xff4f8b], ivory)], spacing: 2.02 },
  post: stake([ivory, orange, ivory], gold, 1.6, 0.2),
  beat: stack([bumper([gold, mint, orange], ivory), 0, 0.55]),
  mast: mast(INK, mint, 5.2, "ball"),
  hazard: ball([0xc3d0e2], 0.68),
  totems: [bumper([orange, mint], ivory), coins([gold, 0xffb81c], INK, 9), stack([bumper([gold], ivory), 0], [bumper([orange], ivory), 1.66, 0.65])],
  floors: {
    // The playfield.
    deck: planks(["#d6a062", "#cc9556", "#dfab6e"], "#6b3a30", 10, ["#150934", "#48ffdb", "#ff6a24"]),
    forks: [
      // Coin chute.
      ruled("#7d8fb8", "#4a5a88", 64, ["#150934", "#ffd21e", "#ff6a24"], { thick: 16 }),
      // The felt under the glass.
      checks(["#2f7f8c", "#2b7682"], "#1f5f6c", 384, ["#150934", "#fff4cb", "#ffd21e"], { joint: 5, shine: false }),
      ruled("#3a2a7a", "#55409c", 192, ["#ffd21e", "#150934", "#ff6a24"], { dots: "#ff4f8b", thick: 10 }),
    ],
  },
  rough: lumps("#c98a14", ["#ffd21e", "#ffe063", "#f2b512"], "#8a5208", 100, [40, 34]),
  stencil: {
    dye: 0xbfe9ff,
    draw(c) {
      // Extra ball.
      c.beginPath();
      for (let i = 0; i < 10; i++) c.lineTo(Math.sin(i * 0.6283) * (i % 2 ? 44 : 104), -Math.cos(i * 0.6283) * (i % 2 ? 44 : 104));
      c.fill();
    },
  },
  flow: belt("#33479c", "#1d2a6b"),
  spill: [mint, 0xff4f8b, blue],
  trail: 0xe8f7ff,
};
