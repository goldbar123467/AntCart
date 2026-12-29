import { belt, checks, ruled, scraps, slats } from "../floors";
import { INK, clock, coins, cup, luggage, reel, stack, stake } from "../props";
import type { KitStyle } from "../style";

const yellow = 0xffc928,
  green = 0x1be6aa,
  cream = 0xfff1d6,
  red = 0xe0364a,
  steel = 0xaeb4cc;
/** Metro Driftway: ten to midnight and somebody forgot his lunchbox. */
export const kit: KitStyle = {
  accent: [yellow, green],
  // A grab rail polished by commuters, with worn grips.
  rail: { radius: 0.27, height: 0.76, sides: 6, paint: (i) => (i % 8 < 3 ? yellow : steel), size: (i) => (i % 8 < 3 ? 1.35 : 1) },
  curb: { top: 0x6b6480, face: 0x3b3550 },
  dyes: { KerbA: yellow, KerbB: 0x2a2540, Island: 0x2f7f74, RodA: yellow },
  cord: red,
  row: {
    props: [luggage([0x8a4a3a, 0x2f6f8c, 0x6a4a86], yellow), reel([cream, 0xffd98a], green), luggage([red, 0x2f7f74], cream, true), coins([yellow, steel], INK), clock(red, cream)],
    spacing: 1.95,
  },
  post: stake([yellow, INK, yellow, INK], red, 1.7, 0.16),
  beat: stack([stake([INK, steel], steel, 1, 0.12), 0], [coins([green], INK, 1), 1, 0.45]),
  mast: clock(0x2f7f74, cream, 4.2),
  hazard: cup(cream, [red, 0x2f7f74], 0x6a4a36),
  totems: [clock(yellow, cream), luggage([red, 0x2f6f8c], cream, true), coins([yellow, steel], INK, 9)],
  floors: {
    // Station tiles with a yellow warning strip.
    deck: checks(["#6a6680", "#5f5b76"], "#1c1930", 192, ["#ffc928", "#1c1930", "#8a6a10"]),
    forks: [
      // Escalator steps.
      slats(["#737a96", "#6a718d"], "#15132a", 64, ["#15132a", "#ffc928", "#e0364a"]),
      // The hour hand: one long bar of black steel.
      ruled("#2b2745", "#3a3560", 384, ["#ffc928", "#15132a", "#8a6a10"], { margin: "#ffc928", thick: 10 }),
      // Lost property's rubber conveyor.
      ruled("#35424f", "#1a222c", 128, ["#15132a", "#1be6aa", "#fff1d6"], { dots: "#4c5e6d", thick: 12 }),
    ],
  },
  rough: scraps("#59506a", ["#fff1d6", "#ffd98a", "#f2a6a0", "#bfe8d8"], "#2a2540", 64, 34, "#8a7f96"),
  stencil: {
    dye: 0xd9b44a,
    draw(c) {
      // Ten to midnight.
      c.lineWidth = 20;
      c.beginPath();
      c.arc(0, 0, 94, 0, 7);
      c.stroke();
      c.lineWidth = 17;
      c.stroke(new Path2D("M0 0L-48-48M0 0L-14-56"));
      for (let i = 0; i < 12; i += 3) c.fillRect(Math.sin(i * 0.5236) * 70 - 8, Math.cos(i * 0.5236) * 70 - 8, 16, 16);
    },
  },
  flow: belt("#6a718d", "#2a2745"),
  spill: [0x8a5a34, 0x15122a, green],
  trail: 0xffe9b0,
};
