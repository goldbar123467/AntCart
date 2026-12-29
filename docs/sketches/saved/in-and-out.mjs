// Midnight Tokyo, draft B1: "Tradesmen's Entrance". The last bowl of the night
// has to reach the big lucky cat, the streets are full, so you take the doors:
// kitchen, karaoke house, roofs, pachinko hall, flooded arcade, capsule hotel.
// Lap 1: nobody expects you. Doors open one after another.
// Lap 2: they know you. The waiter crosses, a neon sign has come down between
//        two roofs, and the cat has begun to wave.
// Lap 3: the whole street helps. The pharmacy lifts its shutter, the pachinko
//        hall pays out right at you, and the bowl is still hot.
import { fitted, lay } from "../street.mjs";
export default {
  name: "Tokyo B1, In and Out",
  options: { soften: 2.6, tight: 5.5, loose: 26 },
  path: lay(26, [
    ["door", 60, 16, 4, 0],
    ["stove", -120, 18, 10],
    ["backdoor", 75, 12, 8],
    ["bins", -95, 12, 8],
    ["crates", 70, 13, 8],
    ["echo", -120, 14, 16],
    ["songA", 90, 10.5, 21, 0],
    ["songB", 90, 10.5, 21, 0],
    ["songC", 90, 10.5, 21, 0],
    ["songD", 90, 10.5, 24, 0.2],
    ["roofA", -120, 13, 34, 0],
    ["roofB", 95, 14, 30, 0.3],
    ["roofC", -115, 13, 136, 0.1],
    ["rowA", 65, 13, 32, 0.4],
    ["rowB", -115, 13, 10],
    ["cross", 150, 20, 20],
    ["stairs", -70, 14, 18, 0],
    ["poolA", 80, 15, 14],
    ["poolB", -90, 13, 12],
    ["poolC", 110, 14, 8],
    ["hotel", 80, 13, 10],
    ["bunkA", -80, 11, 10],
    ["bunkB", 40, 13, 14],
    ["shutterA", 110, 12, 14],
    ["shutterB", -160, 12, 16],
    ["last", 150, 19, 0],
  ], { end: -160 }),
  props: [["the cook", 52, 0, 13], ["the lucky cat", -145, 19, 11]],
  labels: {
    "Night Noodle kitchen": ["stove", 0, 34],
    "Bin alley": ["bins", 36, 14],
    "Karaoke house: four rooms, one storey up": ["songB", 20, 60],
    Roofs: ["roofB", -46, 4],
    "Leap over the first corner": ["683", -62, -18],
    "Pachinko hall": ["rowA", 40, 10],
    "The big crossing": ["cross", 40, 14],
    "Flooded arcade": ["poolB", 6, 30],
    "Capsule hotel": ["bunkA", 44, -4],
    Shutters: ["shutterB", 34, 10],
    "Once round the cat": ["last", -20, -40],
  },
  build(p) {
    const start = p.roofC.out + 30, ramp = start - 18, end = start + 62, merge = end + 22;
    const hall = p.rowA.out, out = p.rowB.in;
    const cellar = -4, steps = p.cross.out + 5, bed = p.hotel.mid;
    const kitchen = [p.stove.in + 2, 5.5, 5.5];
    return {
      road: [[0, 10, 10], [58, 10, 10], [86, 6.4, 6.2], [112, 6.4, 6.2], [p.stove.in + 4, 6, 5.5], [p.stove.out - 4, 5.5, 5.5], [p.backdoor.in + 4, 5.5, 5], [p.bins.in + 4, 4.4, 4.4], [p.bins.out + 6, 4.4, 4.4], [p.bins.out + 18, 6.2, 4.4], [p.bins.out + 58, 6.2, 4.8], [p.echo.mid, 5, 5.5], [p.songA.in, 5, 5], [p.songD.in, 5, 5], [p.songD.mid + 2, 6.2, 5], [p.roofA.in + 5, 6.2, 5],
        [p.roofA.mid, 4.8, 5], [p.roofB.in + 2, 5, 5], [p.roofB.in + 9, 6.2, 5], [p.roofB.out + 28, 6.2, 5], [ramp, 5.5, 5.5], [end, 5.5, 5.5], [merge - 2, 6, 6], [p.rowA.mid, 7.5, 7.5], [hall + 4, 8.6, 8.6], [out - 4, 8.6, 8.6], [p.rowB.mid, 6.5, 6.5], [p.cross.in, 7, 7], [p.cross.at(0.3), 11, 9], [p.cross.at(0.7), 11, 9], [p.cross.out + 8, 6, 6],
        [p.poolC.out, 5.5, 5.5], [bed, 4.6, 4.6], [p.bunkB.mid, 4.6, 4.6], [p.shutterA.in - 14, 6.2, 5], [p.shutterA.in + 20, 6.2, 5.5], [p.shutterB.in, 5.5, 5.5], [p.last.in, 6.2, 6], [p.last.mid, 6.8, 6.4], [p.last.out + 12, 9, 9], [p.L - 18, 10, 10]],
      height: [[0, 0], [p.crates.out, 0], [p.songA.in - 10, 0.6], [p.songA.mid + 4, 1], [p.songB.in, 3], [p.songB.out, 3.6], [p.songC.in, 5.6], [p.songC.out, 6.2], [p.songD.in, 8.2], [p.songD.out - 4, 9.4], [p.songD.out + 14, 9.6], [p.roofA.out + 30, 9.6], [ramp - 6, 9.6], [end, 7], [merge, 7], [p.rowA.mid, 6.4], [out, 1], [p.rowB.out, 0], [p.cross.in, 0],
        [steps - 2, 0], [steps + 3, -1.3], [steps + 8, -1.3], [steps + 13, -2.6], [steps + 19, -2.8], [p.poolA.in - 9, cellar], [p.poolC.out, cellar], [p.poolC.out + 8, cellar], [p.shutterA.in - 12, 2], [p.shutterB.in, 2], [p.last.in, 1], [p.last.at(0.3), 0.6], [p.last.at(0.62), 0.6], [p.last.out + 6, 0], [p.L - 14, 0]],
      bank: [[0, 0]],
      verges: [{ side: 1, start: p.cross.at(0.25), end: p.cross.at(0.75), width: 4 }],
      // Rows of pachinko machines: left, right, left.
      islands: [[hall + 2, -2], [(hall + out) / 2 + 2, 2]].map(([s, lane]) => ({ start: s, end: s + 13, lane, half: 1.4 })),
      forks: fitted("tokyo-b1", [
        // Behind the cook's back, over his counter.
        { name: "Serving Hatch", side: -1, mouth: 3, half: 3, run: 4, entry: 110.3, exit: p.bins.out + 26.3, poly: [["in", 20, 11], [52.6, -26, 20.7], ["out", 24, 11]], rise: (l) => [[0, 0], [l * 0.34, 0], [l * 0.42, 1.5], [l * 0.48, 0.2], [l, 0]] },
        // A neon sign has come down between two roofs.
        { name: "Fallen Sign", side: -1, mouth: 3, half: 3, run: 4, laps: [2, 3], entry: p.roofA.in - 9, exit: p.roofB.out + 14, poly: [["in", 24, 13], ["out", 30, 13]], gap: (l) => ({ start: l * 0.42, end: l * 0.42 + 14, arc: 1.4 }), rise: (l) => [[0, 9.6], [l * 0.26, 9.8], [l * 0.42, 11.4], [l * 0.42 + 14, 10.4], [l * 0.75, 9.6], [l, 9.6]] },
        // Straight on through the shop, out in the middle of the last bend.
        { name: "Night Pharmacy", side: -1, mouth: 3, half: 3, run: 4, laps: [3], entry: p.shutterA.in - 2, exit: p.last.at(0.46) - 5.9, poly: [["in", 35.2, 17.1], ["out", 21.3, 11.9]], rise: (l) => [[0, 2], [l * 0.45, 2.8], [l * 0.62, 0.8], [l, 0.6]] },
      ]),
      flight: { ramp, start, end, merge, from: 13.2, to: 7, deck: false },
      water: { start: p.poolA.in - 8, end: p.poolC.in - 1, level: cellar, depth: 6 },
      movers: [
        { kind: "cross", at: 50, lane: 2.4, reach: 4.4, period: 5, radius: 1.1, laps: [2] }, // the waiter
        { kind: "roll", at: out, lane: -5.8, along: -36, period: 3.4, radius: 1.3, laps: [3] }, // the jackpot
        { kind: "roll", at: out, lane: 5.8, along: -36, period: 3.4, phase: 0.5, radius: 1.3, laps: [3] },
        { kind: "stomp", at: p.last.at(0.62), lane: 4.2, period: 3.2, radius: 1.7, laps: [2, 3] }, // the cat's paw
      ],
      pads: [[p.bunkB.out + 4, 0], [p.last.out + 16, 0]],
      // Every karaoke room has something to grab and something to dodge: coins
      // swing from the inside of one corner to the outside of the next, and a
      // loudspeaker stands where a lazy kart drifts wide.
      coins: ["songA", "songB", "songC"].flatMap((room) => [0, 1, 2, 3].map((i) => [p[room].out + 3 + i * 4, 2.4 - i * 1.5])),
      hazards: [["songB", -3.4], ["songC", 3.2], ["songD", -3.4]].map(([room, lane]) => [p[room].in + (lane > 0 ? -9 : 14), lane]),
      items: [80, p.echo.out + 2, p.cross.out + 30, p.shutterA.out + 8],
      story: [
        { lap: 1, at: 20, say: "The last bowl, and every street is full." },
        { lap: 1, at: 270, say: "Room for one more at karaoke?" },
        { lap: 1, at: 640, say: "Through the pachinko hall, mind the rows." },
        { lap: 1, at: 1100, say: "The big cat is asleep. Go round again." },
        { lap: 2, at: 20, say: "Waiter, coming through!" },
        { lap: 2, at: 400, say: "A sign fell down. That makes a bridge." },
        { lap: 2, at: 1050, say: "She is waving! Mind the paw." },
        { lap: 3, at: 20, say: "The soup is still hot. Last lap!" },
        { lap: 3, at: 640, say: "Jackpot! The balls roll your way." },
        { lap: 3, at: 990, say: "The pharmacy lifts its shutter for you." },
      ],
    };
  },
};
