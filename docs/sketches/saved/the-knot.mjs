// Midnight Tokyo, draft B2: "The Knot". One road tied round one giant lucky
// cat, the last guest of the night: past her feet, under her cellar, past her
// belly, past her face, and at last through her door.
// Lap 1: she sleeps. You only ever see the next street above or below you.
// Lap 2: the smell of soup wakes her. She lifts a paw, and a way opens between
//        her feet. The other paw pats the street at her belly.
// Lap 3: she wants her bowl. Everything waves you home, straight down the
//        fishmonger's steps.
import { fitted } from "../street.mjs";
export default {
  name: "Tokyo B2, The Knot",
  options: { soften: 2.6, tight: 5.5, loose: 26 },
  path: [
    ["door", 28, 0, 12],
    ["feetA", 18, 38, 10],
    ["feetB", 54, 54, 10],
    ["feetC", 44, 104, 11],
    ["feetD", 0, 84, 11],
    ["quay", -36, 118, 12],
    ["canalA", -84, 82, 12],
    ["canalB", -54, 44, 11],
    ["canalC", -84, 4, 11],
    ["canalD", -58, -34, 11],
    ["climbA", -78, -78, 11],
    ["climbB", -24, -68, 11],
    ["climbC", -18, -130, 12],
    ["climbD", 28, -120, 12],
    ["bellyA", -18, -64, 11],
    ["bellyB", 24, -28, 11],
    ["bellyC", 0, 66, 11],
    ["faceA", -34, 76, 11],
    ["faceB", -46, 42, 11],
    ["north", -46, -134, 14],
    ["homeA", -98, -120, 11],
    ["homeB", -90, -74, 10],
    ["homeC", -134, -92, 11],
    ["homeD", -132, -40, 11],
    ["homeE", -180, -50, 11],
    ["last", -174, 0, 12],
  ],
  props: [["the lucky cat", -24, 38, 11], ["the cook", 52, -4, 12]],
  labels: {
    "Under the cook's nose": ["door", 40, -46],
    "Past her feet": ["feetB", 34, 10],
    "Quayside": ["quay", -40, 12],
    "Canal, under the grid": ["canalB", -64, 0],
    "Back lanes, going up": ["climbC", 30, -14],
    "Past her belly": ["820", 60, 24],
    "Past her face": ["960", -74, 20],
    "Leap over the grid": ["1045", -60, 6],
    "Neon crossing": ["north", 16, -14],
    "Fish market lanes": ["homeC", -40, -16],
    "Last hairpin": ["homeE", -30, -10],
  },
  build(p) {
    const start = p.faceB.out + 58, ramp = start - 18, end = start + 62, merge = end + 20;
    return {
      road: [[0, 10, 10], [58, 10, 10], [86, 6.2, 6.2], [p.door.mid, 6, 6], [p.door.out + 6, 5, 6.2], [p.feetA.out + 14, 5, 6.2], [p.feetB.mid, 4.8, 4.8], [p.feetC.mid, 5, 5], [p.feetD.in + 4, 5, 5], [p.feetD.out - 3, 5, 6.2], [p.quay.in + 6, 5, 6.2], [p.quay.out, 5.5, 5.5],
        [p.canalD.out, 5.5, 5.5], [p.climbA.mid, 5, 5], [p.climbC.mid, 4.8, 4.8], [p.climbD.out + 4, 5, 5], [p.bellyA.in - 24, 5, 6.2], [p.bellyA.mid + 2, 5, 6.2], [p.bellyB.in, 5, 5], [p.bellyC.in - 58, 5, 5], [p.bellyC.in - 50, 5, 6.2], [p.bellyC.in - 4, 5, 6.2], [p.bellyC.out, 5, 5], [p.faceB.out, 5.5, 5.5],
        [ramp, 5.5, 5.5], [end, 5.5, 5.5], [merge - 4, 9, 9], [p.north.mid, 8, 10], [p.north.out + 10, 5.5, 5.5], [p.homeB.mid, 4.6, 4.6], [p.homeC.mid, 5, 5], [p.homeC.out - 2, 6.2, 5], [p.homeD.in - 2, 6.2, 5], [p.homeE.mid, 5, 5], [p.last.mid, 6, 6], [p.last.out + 14, 9.5, 9], [p.L - 24, 10, 10]],
      height: [[0, 0], [p.feetD.mid, 0], [p.feetD.out + 4, -0.6], [p.quay.in + 6, -1], [p.canalA.in - 8, -5], [p.canalD.out, -5], [p.climbB.in, -1], [p.climbB.out, 0.6], [p.climbD.out, 7], [p.bellyA.in - 22, 7.8], [p.bellyA.out, 8], [p.bellyC.in, 8], [p.faceB.mid, 14], [ramp, 15], [end, 7], [merge, 7], [p.homeA.out, 5], [p.homeC.out - 4, 1.6], [p.homeD.in, 1.4], [p.last.in, 0], [p.L - 10, 0]],
      bank: [[0, 0]],
      verges: [], islands: [],
      forks: fitted("tokyo-b2", [
        // She lifts a paw, and there is a way.
        { name: "Between the Paws", side: 1, mouth: 3, half: 3, run: 4, laps: [2, 3], entry: p.feetA.in - 6, exit: p.quay.in - 8, poly: [["in", 22, 11], ["out", 26, 12]], rise: (l) => [[0, 0], [l * 0.5, 0], [l, -0.9]] },
        // Straight over the start street, along the cat's belly.
        { name: "Window Cleaner's Plank", side: 1, mouth: 3, half: 3, run: 4, entry: p.bellyA.in - 8, exit: p.bellyC.in - 26, poly: [["in", 22, 14], [-10, -20, 30], ["out", 24, 20]], gap: (l) => ({ start: l * 0.46, end: l * 0.46 + 18, arc: 1.4 }), rise: (l) => [[0, 7.8], [l * 0.3, 8], [l * 0.46, 9.6], [l * 0.46 + 18, 8.6], [l * 0.8, 8], [l, 8]] },
        // The fishmonger's steps, straight down to the finish.
        { name: "Fishmonger's Steps", side: -1, mouth: 3, half: 3, run: 4, laps: [3], entry: p.homeC.out + 8, exit: p.L - 30, poly: [["in", 24, 11], ["out", 22, 11]], rise: (l) => [[0, 1.5], [l * 0.4, 2.4], [l * 0.6, 0.4], [l, 0]] },
      ]),
      flight: { ramp, start, end, merge, from: 18, to: 7, deck: false },
      water: { start: p.canalA.in - 2, end: p.canalD.in - 2, level: -5, depth: 6 },
      movers: [
        { kind: "cross", at: 50, lane: 2.4, reach: 4.4, period: 5, radius: 1.1, laps: [2] }, // the waiter
        { kind: "stomp", at: p.bellyC.in - 54, lane: 2.6, period: 3.2, radius: 1.8, laps: [2, 3] }, // her paw
      ],
      pads: [[p.faceB.out + 16, 0], [p.last.out + 14, 0]], hazards: [], items: [80, p.quay.in + 14, p.climbC.out + 4, merge + 10],
      story: [
        { lap: 1, at: 20, say: "The last bowl is for the big cat." },
        { lap: 1, at: 320, say: "Down to the canal, under your own start." },
        { lap: 1, at: 740, say: "Hello again, cat. She is fast asleep." },
        { lap: 1, at: 1000, say: "Over the start and into the crowd!" },
        { lap: 2, at: 20, say: "Something smells good. She lifts a paw." },
        { lap: 2, at: 740, say: "Mind the pat!" },
        { lap: 2, at: 1000, say: "Now both her eyes are open." },
        { lap: 3, at: 20, say: "She is hungry. Last lap!" },
        { lap: 3, at: 870, say: "Right past her nose, bowl first." },
        { lap: 3, at: 1120, say: "The fishmonger opens his steps." },
      ],
    };
  },
};
