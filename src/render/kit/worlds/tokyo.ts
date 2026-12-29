import { belt, checks, planks, slats, strands } from "../floors";
import { INK, bottle, bowl, can, cup, lantern, mast, stack, stake, type Prop } from "../props";
import { districts, type DistrictName } from "../../street/district";
import { tokyoTown } from "../../tokyoTown";
import { ballBucket, beerCrate, capsuleBall, laundryBasket, picket, riceSack, sakeBarrel, speaker, tyres } from "../goods";
import type { Floor, KitStyle } from "../style";

const red = 0xff3d3a,
  cream = 0xfff3dc,
  gold = 0xffc22e;
/** Slice of pink-swirled fishcake, bobbing on its edge. */
const fishcake: Prop = (m, at, i) => {
  const lean = at.clone();
  lean.multiply(at.clone().identity().makeRotationX(-0.42 + 0.2 * (i % 2)));
  m.lathe(lean, [[0.78, 0, INK], [0.86, 0.06, cream], [0.86, 0.42, INK], [0.82, 0.46, cream], [0.56, 0.47, 0xff6f9f], [0.4, 0.48, cream], [0.24, 0.49, 0xff6f9f], [0, 0.5]], 10);
};

/** The ground in front of Night Noodle: long wet boards that run from the grid
 * towards the cook. Few joints across, so the floor stays calm while the pack
 * stands on it, and two brass inlays that point the way. */
const shopBoards: Floor = (c, random) => {
  planks(["#8a5c55", "#93655b", "#7e524f", "#8c5a50"], "#4c2c38", 8, ["#3a1f36", "#fff3dc", "#ffb648"], { nails: "#c4917a" })(c, random);
  // Rail light on wet wood, broken by the boards. Cyan left, rose right.
  for (const [side, glow] of [
    [-1, "#21eeff"],
    [1, "#ff3f7c"],
  ] as const)
    for (let y = 0; y < 3072; y += 128) {
      const wide = 120 + random() * 210;
      for (const [k, alpha] of [
        [1, "1c"],
        [0.5, "26"],
      ] as const) {
        c.fillStyle = glow + alpha;
        c.fillRect(side < 0 ? 114 : 1422 - wide * k, y + 6, wide * k, 116);
      }
    }
  for (const x of [576, 960]) {
    c.fillStyle = "#4a2f3c";
    c.fillRect(x - 11, 0, 22, 3072);
    c.fillStyle = "#e2a457";
    c.fillRect(x - 6, 0, 12, 3072);
    c.fillStyle = "#ffd894";
    for (let y = 0; y < 3072; y += 384) c.fillRect(x - 6, y + 30, 12, 150);
  }
};

const noodles = [cup(cream, [red, 0x2a8f8c, gold], 0xf4e7cb), bottle([0x5a2030], cream, red, 2.2), cup(cream, [0x2a8f8c, red], 0xf4e7cb), can([0x2453a8, 0x8c2f3a], gold)];
/** What stands along the kerb in each part of town. */
const goods: Record<DistrictName, Prop[]> = {
  ramen: noodles,
  roof: noodles,
  karaoke: [speaker],
  pharmacy: [beerCrate],
  cats: [riceSack],
  sake: [sakeBarrel],
  capsule: [capsuleBall, capsuleBall, laundryBasket],
  pachinko: [ballBucket],
  plaza: [beerCrate, laundryBasket, riceSack],
  park: [tyres],
};

/** Midnight Tokyo: a ramen counter at closing time. */
export const kit: KitStyle = {
  town: {
    at: tokyoTown.at,
    tubes: tokyoTown.tubes,
    kerb: (d) => districts[tokyoTown.at(d)].kerb,
    // Under the cat's tongue lies a garden, see tokyoGarden.ts.
    row: (d) => (d > 138 && d < 192 ? [picket] : goods[tokyoTown.at(d)]),
  },
  accent: [gold, red],
  // Strip lights off the shopfronts, in the colours of the district.
  rail: {
    radius: 0.24,
    height: 0.66,
    sides: 6,
    glow: true,
    paint: (i, _, side, d) => (i % 8 === 0 ? INK : tokyoTown.tubes(d)[side < 0 ? 0 : 1]),
    size: (i) => (i % 8 < 2 ? 1.35 : 1),
  },
  curb: { top: 0x6d5f86, face: 0x3d3658 },
  dyes: { KerbA: 0xe4567f, KerbB: 0xe6d3b8, Island: 0xc8312f, RodA: red },
  line: [0xe0313a, cream],
  cord: gold,
  row: {
    props: noodles,
    spacing: 1.9,
    low: true,
  },
  post: stake([red, red, red, 0x2a1530, cream], cream, 1.75, 0.15),
  // The small lanterns behind the rail are alive. See tokyoGate.ts.
  mast: mast(0x2a1530, 0xffd069, 5.4, "ball"),
  hazard: fishcake,
  totems: [stack([bowl(red, cream, gold), 0]), lantern([0xffd069, 0xff8a3c], 2.4)],
  floors: {
    forecourt: shopBoards,
    // The lacquered counter above the street.
    deck: slats(["#a24a49", "#ad5450", "#984443", "#b45c54"], "#4a1c2c", 128, ["#1d0f24", "#ffd069", "#ff5a3c"], { nails: "#e0a052" }),
    forks: [
      // Two chopsticks side by side.
      planks(["#c8312f", "#b92a2f", "#d23a33"], "#2a0c1d", 2, ["#7d1a26", "#ffd069", "#fff3dc"], { split: 96 }),
      // The cat's tatami.
      checks(["#8fa35c", "#7c9150"], "#3a4a2c", 384, ["#27344a", "#fff3dc", "#ff6f9f"], { joint: 12 }),
      // The coin chute of a vending machine.
      slats(["#6d7ba0", "#7785aa", "#64729a"], "#1f2747", 96, ["#1a2040", "#ffc22e", "#21eeff"]),
    ],
  },
  // The giant cat sits behind both. Her open mouth is the sign.
  openView: { forks: ["Cat's Mouth"], jumps: true },
  // Noodles that slopped over the rim, with spring onion.
  rough: strands("#b9692a", ["#ffd774", "#ffcb5c", "#f7bd49"], "#6e3417", 62, 17, ["#7ed957", "#4fb848"]),
  stencil: {
    dye: 0xe8c890,
    draw(c) {
      // The cat's paw.
      c.beginPath();
      c.ellipse(0, 42, 58, 48, 0, 0, 7);
      for (const [x, y] of [[-76, -18], [-30, -66], [30, -66], [76, -18]]) {
        c.moveTo(x + 22, y);
        c.ellipse(x, y, 22, 32, x / 260, 0, 7);
      }
      c.fill();
    },
  },
  flow: belt("#5a2433", "#3a1524"),
  // A lacquered serving tray that somebody leaned on the kerb.
  kicker: { face: 0xb81d33, rim: gold, side: 0x7d1226, arrow: 0xffe3a0 },
  pool: 0xffb765,
  spill: [0xb65a1f, 0xd9822b, 0x7a3016],
  trail: 0xffd9a0,
};
