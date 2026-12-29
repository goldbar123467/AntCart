// Midnight Tokyo, "Downhill". The last ramen of the night has to reach the giant
// cat. She sits at the bottom of the hill and looks you in the face up on the
// roof deck of a car park, where the kitchen is.
// Lap 1: the lift is broken, so the soup goes down by kart while the hill sleeps.
// Lap 2: shutters go up, music comes out, and you can race straight through the karaoke bar.
// Lap 3: the pot on the roof has boiled over and the soup chases you all the way down.
//
// How you meet the cat: her face from the grid, closer in the jump off the roof,
// her belly under the raised arm in the big leap, and at last the way out between
// her paws. Everything is drawn round that.
import { flat, level, loop, mouth, walk } from "../author.mjs";
/** The street a little wider on one side, where an alley leaves it. */
const alley = (d, side, rest, { wide = 6.1, reach = 13 } = {}) => mouth(d, side, rest, { wide, reach });
/** A short steep fall in a street that throws the kart: from y to y - drop. */
const ledge = (d, y, drop, long = 10) => [[d - 14, y], [d, y], [d + long, y - drop], [d + long + 12, y - drop - 0.3]];
/** A line of coins from d on, five metres apart, one lane for each of them. */
const line = (d, lanes, { up = [], laps } = {}) => lanes.map((lane, i) => [d + i * 5, lane, up[i] ?? 0, ...(laps ? [laps] : [])]);
export default {
  name: "Midnight Tokyo",
  options: { soften: 2.6, tight: 5.5, loose: 26 },
  path: [
    ...walk(-93, 0, 0, [
      ["face", 160, -98, 9.5],
      ["hillA", 53, -84],
      ["hillB", 54, 96],
      ["hillC", 36, -90],
      ["hillD", 54, 100],
      ["hillE", 38, 82],
      ["hillF", 38, -84],
      ["hillG", 36, 86],
      ["hillH", 48, 86],
      ["hillI", 72, -86],
      ["hillJ", 49, 86, 10],
      ["belly", 198, -96, 10],
      ["arcA", 42, 96],
      ["arcB", 38, -92],
      ["arcC", 40, -92],
      ["arcD", 38, 88],
      ["arcE", 36, -88],
      ["arcF", 46, -88],
    ]),
    ["back", 178, 60, 9],
    ["tail", 181, 0, 9],
    ["scramble", 68, 0, 17],
    ...walk(68, 0, 130, [
      ["lowA", 60, 56, 10],
      ["lowB", 38, -94],
      ["lowC", 66, 90],
      ["lowD", 44, -90],
      ["lowE", 43, 88],
      ["lowF", 50, 94],
      ["lowG", 44, -92],
    ]),
    ["lowH", -171, 102, 9],
    ["lowI", -168, 60, 9],
    ["lowJ", -209, 62, 9],
    ...loop("round", -225.5, 44, 16.5, 16.5, 0, -270),
    ["deckA", -166, 60.5, 9],
    ["deckB", -164, 0, 9.5],
  ],
  props: [["car park", -225.5, 44, 9], ["giant cat", 128, 0, 21], ["lift", -115, 34, 8]],
  labels: { "Roof Deck": ["10", 0, 24], "Jump at her Face": ["112", 0, -26], "Balcony Leap": ["600", -34, 16], "Flooded Arcade": ["arcD", -10, 30], "Between her Paws": ["1160", 50, 24], "Big Crossing": ["1215", -40, -20], "Karaoke Street": ["lowE", 40, 14], "Round Ramp Up": ["round", 0, -50], "Parking Deck": ["deckB", 0, -30] },
  build(p) {
    const hop = p.face.in - 55;
    const lipsIn = p.face.in - 17, lipsOut = p.hillJ.out + 32;
    const ramp = lipsOut + 13, start = ramp + 14, end = start + 72, merge = end + 20;
    const wa = p.arcA.out + 4, wb = p.arcF.in - 3;
    const barIn = p.lowC.out + 12, barOut = p.lowG.out + 10;
    const liftIn = p.lowH.out + 7, liftOut = p.deckB.in - 13;
    const over = p.round.out + 6;
    const round = (list) => list.map(([, x, z]) => [x, z, 0]);
    const shaft = round(loop("s", -115, 34, 13, 13, 236, 450 + 360));
    const body = round(loop("b", 128, 0, 27, 27, -40, -422));
    return {
      road: [[0, 10.2, 10.2], [66, 10.2, 10.2], [hop - 6, 8, 8], [hop + 30, 8, 8], ...alley(lipsIn, 1, 6, { reach: 10 }), [p.face.out, 5, 5], [p.hillC.out, 4.8, 4.8], [p.hillD.in, 5.3, 5.3], [p.hillE.out + 20, 5.6, 5.6], [p.hillF.in, 4.8, 4.8], [p.hillG.mid, 4.8, 4.8], [p.hillG.out + 18, 5.6, 5.6], [p.hillH.in, 4.8, 4.8], [p.hillJ.out, 5, 5], ...alley(lipsOut, -1, 5, { reach: 11 }), [ramp + 4, 5.6, 5.6], [end, 5.8, 5.8], [p.belly.in, 4.8, 4.8], [p.arcA.in, 4.8, 4.8], [p.arcA.out + 10, 5.4, 5.4], [p.arcE.out, 5, 5], [p.tail.in, 4.8, 4.8], [p.tail.out + 6, 5.4, 5.4], [p.tail.out + 24, 6, 6], [p.scramble.in - 34, 6, 6], [p.scramble.in - 20, 11, 11], [p.scramble.out + 10, 11, 11], [p.lowA.in - 4, 5.2, 5.2], [p.lowC.mid, 4.8, 4.8], ...alley(barIn, 1, 5), [p.lowD.mid, 4.8, 4.8], [p.lowG.mid, 4.8, 4.8], ...alley(barOut, 1, 5, { reach: 11 }), [p.lowH.mid, 4.8, 4.8], ...alley(liftIn, 1, 5, { reach: 9 }), [p.lowJ.out, 4.8, 4.8], [p.round.at(0.5), 5.2, 5.2], [p.round.out, 6, 6], [p.deckA.in - 2, 6, 6], [p.deckA.mid, 5, 5], ...alley(liftOut, 1, 5, { reach: 11 }), [p.deckB.mid, 5.2, 5.2], [p.L - 41, 10.2, 10.2]],
      height: [[0, 0], [61, 0], [hop - 7, -2.3], [hop, -1.9], [hop + 24, -3.3], ...level(lipsIn, -3.3, 8, 12), [p.hillA.in, -5.2], ...ledge(p.hillA.out + 20, -5.7, 4.2), [p.hillB.out, -11], [p.hillC.mid, -12], [p.hillE.out, -14.2], [p.hillG.in, -15.4], ...ledge(p.hillH.out + 16, -16.2, 3.6), [p.hillI.out, -20.4], ...level(lipsOut, -20.6, 9, 11), [ramp + 2, -20.6], [end, -34], [p.belly.in, -35], [wa, -40], [wb, -40], [p.scramble.out, -40], [p.lowC.in, -38.6], ...level(barIn, -38.2, 9, 10), ...level(barOut, -31.6, 9, 9), ...level(liftIn, -30.6, 6, 12), [p.lowJ.in, -24.6], [p.round.in, -22.6], [p.round.out, -9.6], [p.deckA.in, -8], ...level(liftOut, -4.8, 9, 9), [p.deckB.out + 14, -0.3], [p.L - 41, 0]],
      bank: [[0, 0]],
      // Her garden. Whoever comes too late for the mouth lands here.
      verges: [{ start: lipsIn + 14, end: p.hillA.in - 6, side: 1, width: 14 }],
      islands: [
        // Two lines over the big crossing. The quick one is on the left of it.
        { start: p.scramble.in - 18, end: p.scramble.in - 9, lane: 1.8, half: 1.3 },
        // Ramen carts roll out when the city wakes up. They stand where the wide line would go.
        { start: p.hillC.out + 23, end: p.hillC.out + 28, lane: -0.8, half: 0.7, laps: [2] },
        { start: p.lowB.out + 34, end: p.lowB.out + 39, lane: -0.8, half: 0.7, laps: [2, 3] },
        { start: p.belly.out + 9, end: p.belly.out + 14, lane: 0.8, half: 0.7, laps: [3] },
      ],
      forks: [
        { name: "Cat's Mouth", side: 1, mouth: 1, half: 4, run: 4, entry: lipsIn, exit: lipsOut, gate: { at: 41, beats: [[0, 1.65, 0.8], [1.6, 3.2, 2.8], [70, 4.4, 2], [140, 3.2, 1.4]] }, bare: [0, 310], gap: { start: 30.5, end: 41, arc: 0.8 }, poly: [["in", 12, 14], [96, 0, 30], [156, 0, 12], ...body, ["out", 22, 11.6]], rise: (n) => [[0, -3.3], [12, -3.3], [32, -2.3], [42, -1.9], [92, -1.9], [n - 70, -19.4], [n - 24, -20.6], [n, -20.6]] },
        { name: "Karaoke Bar", side: 1, mouth: 3, half: 3, run: 4, entry: barIn, exit: barOut, laps: [2, 3], poly: [["in", 24, 14], ["out", 24, 14]], rise: (n) => [[0, -38.2], [n, -31.6]] },
        { name: "Express Lift", side: 1, mouth: 3, half: 3, run: 4, entry: liftIn, exit: liftOut, trick: true, poly: [["in", 24, 16], ...shaft, [-162, 47, 10.4], ["out", 9, 12]], rise: (n) => [[0, -30.6], [16, -30.2], [n - 202, -25], [n - 62, -6.6], [n, -4.8]] },
      ],
      gaps: [{ start: hop, end: hop + 24, arc: 2.4 }, { start: over, end: over + 20, arc: 1.6 }],
      flight: { ramp, start, end, merge, from: -18.4, to: -34, deck: false },
      water: { start: wa, end: wb, level: -40, depth: 6 },
      // The coins lie on the good line, so whoever follows them learns the bends.
      coins: [
        ...line(12, [1, 1, 1, 1]),
        // Left the quick way to the lip, right the coins that lead to her mouth.
        ...line(38, [-4.5, -4.5, -4.5]),
        ...line(hop - 32, [1, 1, 1]),
        ...line(hop + 5, [1, 1, 1], { up: [1.6, 2.2, 1.4] }),
        ...line(hop + 5, [-3, -3, -3], { up: [1.6, 2.2, 1.4] }),
        // For whoever sits in her garden: a little comfort, and the way out.
        ...line(p.face.out + 14, [10.5, 9, 7]),
        ...line(p.hillA.out + 3, [-1.8, -0.6, 0]),
        ...line(p.hillA.out + 25, [0, 0, 0], { up: [1.2, 1.7, 0.9] }),
        ...line(p.hillB.out + 2, [1.2, 0, -1.4, -2.8]),
        ...line(p.hillE.out + 1, [2, 0.4, -1.2]),
        ...line(p.hillF.out + 1, [-2.2, -0.6, 0.6, 1.8]),
        ...line(p.hillH.out + 21, [0, 0, 0], { up: [1.2, 1.6, 0.8] }),
        ...line(p.hillI.out + 8, [0, 0, 0.4]),
        ...line(p.arcA.out + 3, [1.6, 0, -1.4]),
        ...line(p.arcC.out + 3, [-1.6, -0.4, 0.8]),
        ...line(p.back.out + 9, [2, 2, 2, 2], { laps: [1] }),
        ...line(p.back.out + 21, [-1.6, -1.6, -1.6], { up: [1, 1.4, 0.7], laps: [2, 3] }),
        ...line(p.tail.out + 32, [0.6, -0.4, -1.4]),
        ...line(p.tail.out + 58, [-2.6, -3.4, -4.2, -5]),
        ...line(p.scramble.out + 15, [-4.4, -3, -1.8, -0.4]),
        ...line(p.lowA.out + 4, [2, 0.8, -0.6]),
        ...line(p.lowC.out + 3, [1.8, 0.8, -0.4]),
        ...line(p.lowD.out + 3, [-1.6, 0, 1.4]),
        ...line(p.lowE.out + 5, [-1.4, -2.4, -3, -2.8], { laps: [1] }),
        ...line(p.lowF.out + 3, [1.6, 0.2, -1.2]),
        ...line(p.lowG.out + 14, [2, 2, 2], { up: [1, 1.4, 0.7] }),
        ...line(p.lowH.out + 3, [1.4, 0.8, 0.6]),
        ...line(p.round.at(0.25), [-2, -2, -2]),
        ...line(p.round.at(0.7), [-2, -2, -2]),
        ...line(over + 4, [0, 0, 0], { up: [1.4, 1.8, 1.2] }),
        ...line(p.deckA.out + 6, [-1.2, 0.2, 0.6]),
        ...line(p.deckB.out + 1, [2, 2, 2]),
      ],
      kickers: [
        // A plank behind her back, once the city is awake.
        { at: p.back.out + 18, lane: -1.6, half: 1.6, up: 4, laps: [2, 3] },
        // And one before the car park. Whoever takes it sees the lift sign from above.
        { at: p.lowG.out + 11, lane: 2, half: 1.6, up: 4 },
      ],
      movers: [
        // A kitten bats at karts from the pavement of karaoke street.
        { kind: "swing", at: p.lowE.out + 15, lane: 3, reach: 1.1, period: 2.6, radius: 1.1, laps: [2, 3] },
        // Its ball of wool rolls over the big crossing and back.
        { kind: "cross", at: p.scramble.in + 3, lane: 2, reach: 5.5, period: 8, radius: 1.6, laps: [3] },
        // A waiter with a tower of bowls crosses at the lights, on every lap.
        { kind: "cross", at: p.scramble.out + 5, lane: -1, reach: 4, period: 5.5, phase: 0.4, radius: 1.1 },
        // A delivery scooter, slower than you, through her tunnel.
        { kind: "roll", at: p.tail.out + 12, along: 58, lane: 3.4, period: 6, radius: 1, laps: [2, 3] },
      ],
      // Pads stand where a good line pays: left on the deck, left on the crossing, after the last corner.
      pads: [[56, -4.5], [p.tail.out + 48, -2.4], [p.back.out + 5, 1.6], [p.L - 26, 3]],
      hazards: [],
      items: [p.hillC.out + 13, merge + 11, p.tail.out + 26, p.lowB.out + 20, p.lowH.out + 20],
      story: [
        { lap: 1, at: p.face.out + 6, say: "The lift is broken. Soup goes by kart!" },
        { lap: 1, at: p.hillD.out + 8, say: "Down the hill, and don't spill a drop" },
        { lap: 1, at: merge + 6, say: "Under her arm. Shh, she is asleep" },
        { lap: 1, at: p.lowB.out + 8, say: "Back up for the next bowl" },
        { lap: 1, at: p.L - 66, say: "Second bowl! The city wakes up" },
        { lap: 2, at: p.arcA.out + 6, say: "Somebody left the tap running" },
        { lap: 2, at: p.lowB.out + 8, say: "Straight through the karaoke bar!" },
        { lap: 2, at: p.L - 66, say: "The big pot is boiling over!" },
        { lap: 3, at: p.face.out + 6, say: "Soup behind you! Drive!" },
        { lap: 3, at: p.tail.out + 10, say: "She is awake. And very hungry" },
        { lap: 3, at: p.lowB.out + 8, say: "Last climb. Bring her dinner!" },
      ],
    };
  },
};
