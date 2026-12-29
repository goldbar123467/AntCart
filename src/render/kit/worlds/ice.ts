import { checks, lumps, ruled, slats, stream } from "../floors";
import { ball, cap, cube, pile, shards, stack, stake } from "../props";
import type { KitStyle } from "../style";

const jam = 0xf2256b,
  blue = 0x35cbff,
  milk = 0xfff8e4,
  waffle = 0xe2a052,
  mint = 0x7ff0d0;
/** Syrup Avalanche: sugar, scoops and lolly sticks on the shaved-ice hill. */
export const kit: KitStyle = {
  accent: [blue, jam],
  // Sticks of rock.
  rail: { radius: 0.42, height: 0.6, sides: 8, paint: (i, j, s) => ((2 * i + j) % 8 < 3 ? (s < 0 ? 0x1f8fe0 : jam) : milk) },
  curb: { top: 0xc4d8ff, face: 0x6480c8 },
  dyes: { KerbA: jam, KerbB: milk, Island: 0xbfe9ff, RodA: jam },
  cord: jam,
  row: { props: [cube([milk, 0xe9f6ff], 0xcfe4ff), pile([[0.95, 1.05, 0xff8fb8], [0.7, 0.8, milk]]), cube([0xe9f6ff, milk], 0xcfe4ff), pile([[0.95, 1.05, 0x8fdcff], [0.7, 0.8, 0xff8fb8]]), cube([milk], 0xcfe4ff)], spacing: 1.9 },
  post: stake([0xf0cf9a, 0xf0cf9a, jam, jam], jam, 1.7, 0.18),
  beat: stack([cap(waffle, 0xc07f38, 0.5, 0.9), 0], [ball([0xff8fb8, 0x8fdcff, milk], 0.42), 0.75]),
  mast: stake([milk, jam, milk, jam, milk, jam, milk, jam], jam, 5.2, 0.16),
  hazard: ball([jam], 0.6, 0x3f7f3a),
  totems: [shards([blue, milk, 0x8fdcff]), pile([[1.05, 1, 0xff8fb8], [0.85, 0.85, milk], [0.62, 0.65, 0x8fdcff], [0.26, 0.4, jam]])],
  floors: {
    // Ice cream wafer.
    deck: checks(["#e6aa60", "#dc9c50"], "#a8672c", 192, ["#7a3f2a", "#fff8e4", "#f2256b"], { joint: 18 }),
    forks: [
      // Chocolate bar.
      checks(["#6b3a34", "#75423a"], "#35191f", 384, ["#35191f", "#fff8e4", "#ff8fb8"], { joint: 20 }),
      // Pink wafer.
      slats(["#ff9cbf", "#ffabc9", "#f98db3"], "#b0447a", 128, ["#7a2550", "#fff8e4", "#35cbff"]),
      ruled("#8fd6f7", "#6fbfe8", 192, ["#22194c", "#fff8e4", "#7ff0d0"], { thick: 26 }),
    ],
  },
  rough: lumps("#cfe6ff", ["#ffffff", "#eef8ff", "#e0f0ff"], "#8fb2e6", 120, [40, 26]),
  stencil: {
    dye: 0xbfe6ff,
    draw(c) {
      // One scoop or two?
      c.fill(new Path2D("M-46 8H46L0 112Z"));
      c.beginPath();
      c.arc(-30, -22, 34, 0, 7);
      c.moveTo(64, -22);
      c.arc(30, -22, 34, 0, 7);
      c.moveTo(34, -66);
      c.arc(0, -66, 34, 0, 7);
      c.fill();
    },
  },
  flow: stream("#c2185b", "#ff7fae"),
  spill: [jam, blue, mint],
  trail: 0xe6f4ff,
};
