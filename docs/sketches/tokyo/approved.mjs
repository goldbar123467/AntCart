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
/** Set to true once the game knows a branch with a gate, and one that is a trick. */
const knows = { gate: false, trick: false };
export default {
  name: "Midnight Tokyo",
  options: { soften: 2.6, tight: 5.5, loose: 26 },
  path: [
    ...walk(-93, 0, 0, [
      ["face", 164, -98, 9.5],
      ["hillA", 53, -84],
      ["hillB", 54, 96],
      ["hillC", 36, -90],
      ["hillD", 54, 100],
      ["hillE", 38, 82],
      ["hillF", 38, -84],
      ["hillG", 36, 86],
      ["hillH", 48, 86],
      ["hillI", 72, -86],
      ["hillJ", 45, 86, 10],
      ["belly", 198, -96, 10],
      ["arcA", 42, 96],
      ["arcB", 38, -92],
      ["arcC", 40, -92],
      ["arcD", 38, 88],
      ["arcE", 36, -88],
      ["arcF", 46, -88],
    ]),
    ["back", 178, 60, 9],
    ["tail", 181, -2, 9],
    ["scramble", 68, -2, 17],
    ...walk(68, -2, 130, [
      ["lowA", 60, 56, 10],
      ["lowB", 38, -94],
      ["lowC", 66, 90],
      ["lowD", 44, -90],
      ["lowE", 43, 88],
      ["lowF", 50, 94],
      ["lowG", 44, -92],
    ]),
    ["lowH", -171, 102, 9],
    ["lowI", -167, 69, 9],
    ["lowJ", -209, 70, 9],
    ...loop("round", -225.5, 44, 16.5, 16.5, 0, -270),
    ["deckA", -166, 60.5, 9],
    ["deckB", -164, 0, 9.5],
  ],
  props: [["car park", -225.5, 44, 9], ["giant cat", 128, -2, 21], ["lift", -125.6, 34, 7]],
  labels: { "Roof Deck": ["10", 0, 24], "Jump at her Face": ["112", 0, -26], "Balcony Leap": ["600", -34, 16], "Flooded Arcade": ["arcD", -10, 30], "Between her Paws": ["1160", 50, 24], "Big Crossing": ["1215", -40, -20], "Karaoke Street": ["lowE", 40, 14], "Round Ramp Up": ["round", 0, -50], "Parking Deck": ["deckB", 0, -30] },
  build(p) {
    const hop = p.face.in - 55;
    const lipsIn = p.face.in - 17, lipsOut = p.hillJ.out + 37;
    const ramp = lipsOut + 13, start = ramp + 14, end = start + 72, merge = end + 20;
    const wa = p.arcA.out + 4, wb = p.arcE.out + 14;
    const barIn = p.lowC.out + 12, barOut = p.lowG.out + 10;
    const liftIn = p.lowH.in - 14, liftOut = p.deckB.in - 13;
    const over = p.round.out + 6;
    const round = (list) => list.map(([, x, z]) => [x, z, 0]);
    const shaft = round(loop("s", -125.6, 34, 12, 12, 180, 180 + 630));
    const body = round(loop("b", 128, -2, 27, 27, -40, -418));
    return {
      road: [[0, 10.2, 10.2], [66, 10.2, 10.2], [hop - 6, 8, 8], [hop + 30, 8, 8], ...alley(lipsIn, 1, 6, { reach: 10 }), [p.face.out, 5, 5], [p.hillD.mid, 4.8, 4.8], [p.hillE.out + 20, 5.6, 5.6], [p.hillF.in, 4.8, 4.8], [p.hillG.mid, 4.8, 4.8], [p.hillG.out + 18, 5.6, 5.6], [p.hillH.in, 4.8, 4.8], [p.hillJ.out, 5, 5], ...alley(lipsOut, -1, 5, { reach: 11 }), [ramp + 4, 5.6, 5.6], [end, 5.8, 5.8], [p.belly.in, 4.8, 4.8], [p.arcA.in, 4.8, 4.8], [p.arcA.out + 10, 5.4, 5.4], [p.arcE.out, 5, 5], [p.tail.in, 4.8, 4.8], [p.tail.out + 6, 5.4, 5.4], [p.tail.out + 24, 6, 6], [p.scramble.in - 34, 6, 6], [p.scramble.in - 20, 11, 11], [p.scramble.out + 10, 11, 11], [p.lowA.in - 4, 5.2, 5.2], [p.lowC.mid, 4.8, 4.8], ...alley(barIn, 1, 5), [p.lowD.mid, 4.8, 4.8], [p.lowG.mid, 4.8, 4.8], ...alley(barOut, 1, 5, { reach: 11 }), ...alley(liftIn, 1, 5, { reach: 11 }), [p.lowH.mid, 4.8, 4.8], [p.lowJ.out, 4.8, 4.8], [p.round.at(0.5), 5.2, 5.2], [p.round.out, 6, 6], [p.deckA.in - 2, 6, 6], [p.deckA.mid, 5, 5], ...alley(liftOut, 1, 5, { reach: 11 }), [p.deckB.mid, 5.2, 5.2], [p.L - 41, 10.2, 10.2]],
      height: [[0, 0], [hop - 14, 0], [hop, 0.4], [hop + 24, -4], ...level(lipsIn, -4.6, 8, 12), [p.hillA.in, -6.4], ...ledge(p.hillA.out + 20, -6.8, 3.4), [p.hillB.out, -11], [p.hillC.mid, -12], [p.hillE.out, -14.2], [p.hillG.in, -15.4], ...ledge(p.hillH.out + 16, -16.2, 3.6), [p.hillI.out, -20.4], ...level(lipsOut, -20.6, 9, 11), [ramp + 2, -20.6], [end, -34], [p.belly.in, -35], [wa, -40], [wb, -40], [p.scramble.out, -40], [p.lowC.in, -38.6], ...level(barIn, -38.2, 9, 10), ...level(barOut, -31.6, 9, 9), ...level(liftIn, -31.4, 9, 10), [p.lowJ.in, -24.6], [p.round.in, -22.6], [p.round.out, -9.6], [p.deckA.in, -8], ...level(liftOut, -4.8, 9, 9), [p.deckB.out + 14, -0.3], [p.L - 41, 0]],
      bank: [[0, 0]],
      // Her garden. Whoever comes too late for the mouth lands here.
      verges: [{ start: lipsIn + 13, end: p.hillA.in - 6, side: 1, width: 11 }],
      islands: [],
      forks: [
        { name: "Cat's Mouth", side: 1, mouth: 3, half: 3, run: 4, entry: lipsIn, exit: lipsOut, ...(knows.gate && { gate: { at: 46, beats: [[0, 5, 2.4], [70, 4.4, 2], [140, 3.2, 1.4]] } }), gap: { start: 35.5, end: 46, arc: 0.8 }, poly: [["in", 12, 14], [96, -2, 20], [156, -2, 12], ...body, [104, -48, 10.6], ["out", 18, 10.6]], rise: (n) => [[0, -4.6], [12, -4.6], [35, -1.2], [47, -1.9], [98, -1.9], [n - 62, -19.4], [n - 24, -20.6], [n, -20.6]] },
        { name: "Karaoke Bar", side: 1, mouth: 3, half: 3, run: 4, entry: barIn, exit: barOut, laps: [2, 3], poly: [["in", 24, 14], ["out", 24, 14]], rise: (n) => [[0, -38.2], [n, -31.6]] },
        { name: "Express Lift", side: 1, mouth: 3, half: 3, run: 4, entry: liftIn, exit: liftOut, ...(knows.trick && { trick: true }), poly: [["in", 18, 9.6], ...shaft, [-162, 46, 10.4], ["out", 9, 12]], rise: (n) => [[0, -31.4], [16, -31], [n - 185, -24], [n - 50, -6.4], [n, -5.4]] },
      ],
      gaps: [{ start: hop, end: hop + 24, arc: 2.4 }, { start: over, end: over + 20, arc: 1.6 }],
      flight: { ramp, start, end, merge, from: -18.4, to: -34, deck: false },
      water: { start: wa, end: wb, level: -40, depth: 6 },
      pads: [], hazards: [], items: [],
      story: [
        { lap: 1, at: 14, say: "The lift is broken. Soup goes by kart!" },
        { lap: 1, at: p.hillB.out + 6, say: "Down the hill, and don't spill a drop" },
        { lap: 1, at: merge + 6, say: "Under her arm. Shh, she is asleep" },
        { lap: 1, at: p.lowB.out + 8, say: "Back up for the next bowl" },
        { lap: 2, at: 14, say: "Second bowl! The city wakes up" },
        { lap: 2, at: p.arcA.out + 6, say: "Somebody left the tap running" },
        { lap: 2, at: p.lowB.out + 8, say: "Straight through the karaoke bar!" },
        { lap: 3, at: 14, say: "The big pot is boiling over!" },
        { lap: 3, at: p.hillB.out + 6, say: "Soup behind you! Drive!" },
        { lap: 3, at: p.tail.out + 10, say: "She is awake. And very hungry" },
        { lap: 3, at: p.lowB.out + 8, say: "Last climb. Bring her dinner!" },
      ],
    };
  },
};
