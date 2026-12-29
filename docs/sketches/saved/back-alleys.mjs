// Draft one, "back alleys". Outdoors, at the bottom of the houses: one crooked
// lane into the next, and never a look further than the next lantern.
// Lap 1: slip through the sleeping lanes and between the paws of the sleeping cat.
// Lap 2: festival night, ramen carts roll into the market and the shrine opens its stairs.
// Lap 3: the cat is awake, her arm swings over the road, the last train runs under your leap.
import { flat, level, loop, mouth, walk } from "../author.mjs";
export default {
  name: "Tokyo A1, back alleys",
  path: [
    ...walk(-93, 0, 0, [
      ["lantern", 97, 100, 9.5],
      ["yokoA", 35, -95],
      ["yokoB", 35, 100],
      ["yokoC", 35, -90],
      ["yokoD", 37, 92],
      ["steps", 86, 125, 10],
      ["footA", 42, -100, 10],
      ["footB", 36, 95],
      ["footC", 42, -57, 11],
      ["footD", 46, 95],
      ["footE", 38, 90],
      ["footF", 35, -90],
      ["footG", 35, -85],
    ]),
    ["footH", -80, 50, 9],
    ["cartsA", -78, -50, 9],
    ["cartsB", -6, -43, 12],
    ...loop("shrine", 26, -57, 15, 14, -118, 214),
    ["top", 50, -122, 10],
    ["tracks", -90, -150, 9.5],
    ...walk(-90, -150, 117, [
      ["crossing", 68, 120, 10],
      ["neonA", 37, -96],
      ["neonB", 36, 104],
      ["neonC", 38, -74, 11],
      ["catA", 56, -82, 10],
    ]),
    ["catB", -240, -40, 10],
    ["homeA", -152, -37, 9],
    ["homeB", -150, 0, 9.5],
  ],
  props: [["shrine hill", 26, -57, 8], ["lucky cat", -218, -84, 13], ["railway", -40, -122, 7], ["kitchen", 14, 100, 9]],
  labels: { "Lantern Corner": ["lantern", 34, -22], "Crooked Lanes": ["yokoB", 44, -10], "Temple Steps": ["steps", 34, 10], "Flooded Footpath": ["footE", -46, 14], "Cart Market": ["cartsA", -44, 12], "Shrine Hill": ["shrine", 46, 14], "Leap Over the Tracks": ["top", 26, -14], "Big Crossing": ["crossing", 34, 22], "Neon Dogleg": ["neonB", 0, 36], "Lucky Cat": ["catA", -24, -14], "Way Home": ["homeA", 40, -16] },
  build(p) {
    const ramp = p.top.out + 24, start = ramp + 12, end = start + 52, merge = end + 20;
    const wa = p.footD.out + 11, wb = p.footH.out + 71;
    const hop = p.catB.out + 20;
    const kitchenIn = p.yokoD.out + 14, ledge = kitchenIn + 18, kitchenOut = p.footC.out + 12;
    const stairsIn = p.cartsA.out + 14, stairsOut = p.shrine.out + 38;
    const pawsIn = p.neonC.out + 19, pawsOut = p.catB.out + 40;
    return {
      road: [[0, 10.2, 10.2], [62, 10.2, 10.2], [p.lantern.in - 3, 6, 6], [p.lantern.out, 4.8, 4.8], [p.yokoD.mid, 4.8, 4.8], ...mouth(kitchenIn, 1, 5), [p.steps.in - 8, 5.2, 5.2], [p.steps.mid, 4.8, 4.8], [p.footC.in, 4.8, 4.8], ...mouth(kitchenOut, 1, 5), [p.footD.out, 4.8, 4.8], [wb, 4.8, 4.8], [p.cartsA.mid, 4.8, 4.8], ...mouth(stairsIn, -1, 5.8), [p.cartsB.mid, 4.8, 4.8], ...mouth(stairsOut, -1, 4.8), [p.top.mid, 4.8, 4.8], [ramp, 5.4, 5.4], [end, 5.6, 5.6], [p.tracks.in, 4.8, 4.8], [p.tracks.out + 2, 5, 5], [p.tracks.out + 14, 11, 11], [p.crossing.in - 6, 11, 11], [p.crossing.mid, 5, 5], ...mouth(pawsIn, -1, 5), [p.catA.in + 2, 4.8, 4.8], [p.catB.out, 5, 5], ...mouth(pawsOut, -1, 5), [p.homeA.in, 4.8, 4.8], [p.homeB.mid, 5, 5], [p.L - 41, 10.2, 10.2]],
      height: [[0, 0], [p.lantern.out, 0], [p.yokoD.out + 8, 4.4], [ledge, 4.4], [ledge + 9, 0.4], [p.steps.in, 0], ...level(kitchenOut, -2, 14, 10), [wa, -2.8], [wb, -2.8], [p.cartsA.out, 0], [p.shrine.at(0.08), 0.2], [p.shrine.out - 2, 8.6], ...level(stairsOut, 8.9, 14, 12), [p.top.out, 10], [ramp, 10], [end, 4.6], [p.tracks.in, 3], [p.crossing.in, 0], [p.L - 40, 0]],
      bank: [[0, 0]],
      verges: [], islands: [],
      forks: [
        { name: "Kitchen Window", side: 1, entry: kitchenIn, exit: kitchenOut, poly: [["in", 21, 10.5], [4, 104, 16], ["out", 14, 14]], rise: (n) => [[0, 4.4], [n * 0.6, 4.6], [n * 0.7, 0], [n - 12, -2], [n, -2]] },
        { name: "Shrine Stairs", side: -1, entry: stairsIn, exit: stairsOut, laps: [2, 3], poly: [["in", 20, 10], [-28, -84, 12], ["out", 15, 14]], rise: (n) => [[0, 0.2], [14, 0.3], [n - 14, 8.9], [n, 8.9]] },
        { name: "Between the Paws", side: -1, entry: pawsIn, exit: pawsOut, laps: [1, 2], poly: [["in", 21, 10], ["out", 21, 10]], rise: (n) => [[0, 0], [n, 0]] },
      ],
      flight: { ramp, start, end, merge, from: 12.2, to: 4.6 },
      water: { start: wa, end: wb, level: -2.8 },
      pads: [], hazards: [], items: [], story: [],
    };
  },
};
