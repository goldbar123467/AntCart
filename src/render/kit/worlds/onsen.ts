import { checks, lumps, planks, ruled, stream } from "../floors";
import { bucket, duck, lantern, mast, pile, stack, stake } from "../props";
import type { KitStyle } from "../style";

const vermilion = 0xff5637,
  gold = 0xffcf4a,
  cream = 0xfff3cf,
  green = 0x8fbf45,
  cedar = 0xc98a52;
/** Koi Kiln Springs: buckets, ducks and bamboo round the baths. */
export const kit: KitStyle = {
  accent: [gold, vermilion],
  // Bamboo, a knot every six steps.
  rail: { radius: 0.4, height: 0.6, sides: 7, paint: (i) => (i % 6 === 0 ? 0xe8d27a : green), size: (i) => (i % 6 < 2 ? 1.16 : 1) },
  curb: { top: 0x9b7470, face: 0x5a3a55 },
  dyes: { KerbA: 0x4b9db0, KerbB: cream, Island: 0x6fae4a, RodA: vermilion },
  cord: cream,
  row: { props: [bucket(cedar, 0x6a3b36), bucket(0xd99a5e, vermilion), pile([[0.9, 0.75, 0x8d93a6], [0.66, 0.6, 0xa7adbd], [0.42, 0.45, 0x7c8296]]), bucket(cedar, 0x6a3b36), duck], spacing: 1.95 },
  post: stake([green, 0xe8d27a, green, 0xe8d27a, green], cream, 1.7, 0.17),
  beat: stack([stake([0x6a3b36], vermilion, 1.1, 0.12), 0], [lantern([gold, vermilion, cream]), 1.05, 0.5]),
  mast: mast(0x4a2540, gold, 5, "shade"),
  hazard: duck,
  totems: [pile([[1.05, 0.8, 0x8d93a6], [0.78, 0.66, 0xa7adbd], [0.55, 0.52, 0x7c8296], [0.34, 0.4, 0xb9bfce]]), lantern([gold, cream], 2.2), duck],
  floors: {
    // Cedar walkway above the pools.
    deck: planks(["#b9784a", "#ad6d42", "#c58452"], "#4a2230", 7, ["#33203f", "#fff3cf", "#ff5637"], { nails: "#4a2230" }),
    forks: [
      planks(["#94b356", "#86a54b", "#a2bf63"], "#2f4a2c", 5, ["#2f4a2c", "#fff3cf", "#ffcf4a"]),
      // Bath-house tiles.
      checks(["#4b9db0", "#5fb1c0", "#3f8ca2"], "#1d4358", 192, ["#1d4358", "#fff3cf", "#ff5637"]),
      // A folded towel.
      ruled("#f4ecd9", "#5f8fc4", 384, ["#3a5f94", "#ffffff", "#ff5637"], { margin: "#5f8fc4", thick: 60 }),
    ],
  },
  rough: lumps("#4f7f3a", ["#7fb04c", "#96c45c", "#6a9c42"], "#2f5430", 130, [34, 20]),
  stencil: {
    dye: 0xf2b98a,
    draw(c) {
      // Hot spring.
      c.lineWidth = 20;
      c.beginPath();
      c.ellipse(0, 40, 92, 52, 0, -0.35, Math.PI + 0.35);
      c.stroke();
      for (const x of [-42, 0, 42]) c.stroke(new Path2D(`M${x} 46C${x + 26} 14 ${x - 26}-22 ${x} ${x ? -62 : -92}`));
    },
  },
  flow: stream("#1f7f96", "#7fe0ea"),
  spill: [0x7fe0ea, 0xc9f4f2, 0xffb27a],
  trail: 0xffe6c0,
};
