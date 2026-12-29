import { checks, planks, ruled, slats, strands, stream } from "../floors";
import { aerial, bucket, mast, parcel, peg, plant, stack, stake, twigs } from "../props";
import type { KitStyle } from "../style";

const sky = 0x37d6ff,
  rose = 0xff4f8b,
  cream = 0xf3efff,
  wood = 0x9a6a48;
/** Neon Rooftop: washing, parcels and a crow's nest up among the aerials. */
export const kit: KitStyle = {
  accent: [sky, rose],
  // Mailing tubes wrapped in air-mail tape.
  rail: {
    radius: 0.4,
    height: 0.6,
    sides: 8,
    paint: (i, j) => [rose, cream, 0x3a57d8, cream][((2 * i + j) % 8) >> 1],
    size: (i) => (i % 10 === 0 ? 1.18 : 1),
  },
  curb: { top: 0x5d6a98, face: 0x323a63 },
  dyes: { KerbA: rose, KerbB: cream, Island: 0x3f8f86, RodA: 0x3a57d8 },
  cord: cream,
  row: { props: [bucket(0x3f8f86, cream), parcel([0xc99a62, 0xb98550], rose), plant(0xd9693f, 0x4fbf6b), bucket(0x6a5bd0, cream), parcel([0xb98550, 0xc99a62], sky)], spacing: 1.95 },
  post: peg([0xffc94f, rose, sky, 0x7de07a]),
  beat: stack([stake([cream, 0x5d6a98], sky, 1.2, 0.1), 0], [mast(0x5d6a98, rose, 1.5, "flag"), 0.6]),
  mast: aerial(0xaab6dd, rose),
  hazard: twigs([wood, 0x7a4f38, 0xb98550]),
  totems: [plant(0xd9693f, 0x4fbf6b), stack([bucket(0x3f8f86, cream), 0], [twigs([wood, 0x7a4f38]), 1.5, 0.9])],
  floors: {
    // Painted roofing sheets.
    deck: slats(["#2f5f73", "#33687c", "#2b586c"], "#12253d", 96, ["#141b38", "#f3efff", "#ff4f8b"], { nails: "#9fd8e6" }),
    forks: [
      // A bed sheet on the line.
      checks(["#f3efff", "#ff9dbd", "#f7c6d8"], "#5a3a70", 192, ["#3a57d8", "#fff7ff", "#ffc94f"], { joint: 4, shine: false }),
      // Fire escape grating.
      ruled("#3c4568", "#141b38", 48, ["#141b38", "#ffc94f", "#ff4f8b"], { thick: 20 }),
      planks(["#8a5f45", "#7d543d", "#946a4d"], "#2a1a30", 6, ["#141b38", "#f3efff", "#37d6ff"]),
    ],
  },
  rough: strands("#4b4566", ["#a87a52", "#8c6243", "#c2935f"], "#241c3c", 60, 11, ["#f3efff"]),
  stencil: {
    dye: 0x5fb9e8,
    draw(c) {
      // Kssh: an aerial and its waves.
      c.fill(new Path2D("M-14 104L-4-20H4L14 104Z"));
      c.beginPath();
      c.arc(0, -34, 20, 0, 7);
      c.fill();
      c.lineWidth = 17;
      for (const r of [54, 94])
        for (const s of [0, Math.PI]) {
          c.beginPath();
          c.arc(0, -34, r, s - 0.75, s + 0.75);
          c.stroke();
        }
    },
  },
  flow: stream("#2a4a78", "#4f83c4"),
  spill: [sky, 0x8f7bff, 0xf3efff],
  trail: 0xc9d6ff,
};
