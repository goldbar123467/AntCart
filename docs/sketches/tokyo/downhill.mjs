// Draft two, "downhill". You start on the top deck of a car park and race down
// through a stack of streets, one long breath, to the cat at the very bottom.
// Then up again inside the car park, for the next order.
// Lap 1: the lift is broken, so the soup goes down by kart while the hill sleeps.
// Lap 2: shutters go up, music comes out, and you can race straight through the karaoke bar.
// Lap 3: the pot on the roof has boiled over and the soup chases you all the way down.
import { flat, level, loop, mouth, walk } from "../author.mjs";
export default {
  name: "Tokyo A2, downhill",
  path: [
    ...walk(-93, 0, 0, [
      ["roofEnd", 101, 100, 9.5],
      ["stepA", 35, -95],
      ["stepB", 64, 100],
      ["essA", 45, 90],
      ["essB", 64, -95],
      ["essC", 34, 95],
      ["essD", 35, -90],
      ["essE", 34, 90],
      ["hairA", 50, -100, 10],
      ["hairB", 36, -75, 11],
      ["balcony", 126, -60, 10],
      ["lowA", 40, 130, 11],
      ["lowB", 50, 100],
      ["arcA", 60, -95],
      ["arcB", 34, 90],
      ["arcC", 44, 90],
      ["arcD", 35, -95],
      ["lowC", 72, -100],
      ["lowD", 35, 100],
    ]),
    ["plaza", -210, 217, 11],
    ["songA", -200, 130, 9],
    ["songB", -234, 131, 9],
    ["songC", -228, 86, 9],
    ["songD", -195, 90, 9],
    ["songE", -193.5, 56, 20],
    ...loop("round", -210, 18, 16.5, 16.5, 0, -270),
    ["deckA", -162, 34.5, 9],
    ["deckB", -160, 0, 9.5],
  ],
  props: [["car park", -210, 18, 9], ["lucky cat", -162, 168, 15]],
  labels: { "Roof Deck": ["20", 0, 24], "Bathhouse Hill": ["stepB", -30, -26], "The Staircase": ["essC", -44, -16], "Night Hairpin": ["hairA", -40, 4], "Balcony Leap": ["500", 0, -28], "Kitchen Corner": ["lowA", 40, -10], "Flooded Arcade": ["arcB", 40, 14], "Big Crossing": ["890", 34, 8], "Karaoke Street": ["songB", 6, 26], "Round Ramp Up": ["round", 6, 70], "Parking Deck": ["deckA", 40, 16] },
  build(p) {
    const ramp = p.hairB.out + 8, start = ramp + 14, end = start + 54, merge = end + 20;
    const wa = p.lowB.out + 20, wb = p.arcD.out + 6;
    const pawsIn = p.lowC.in - 13, pawsOut = p.plaza.out + 25;
    const stairsIn = p.stepA.out + 13, stairsOut = p.essA.out + 26;
    const barIn = p.songA.in - 16, barOut = p.songD.out + 12;
    return {
      road: [[0, 10.2, 10.2], [62, 10.2, 10.2], [p.roofEnd.in - 3, 6, 6], [p.roofEnd.out, 4.8, 4.8], ...mouth(stairsIn, 1, 5), [p.stepB.mid, 4.8, 4.8], [p.essA.mid, 4.8, 4.8], ...mouth(stairsOut, 1, 5), [p.essB.in - 3, 4.8, 4.8], [p.essE.mid, 4.8, 4.8], [p.essE.out + 14, 5.6, 5.6], [p.hairA.in, 5, 5], [p.hairB.out, 5, 5], [ramp, 5.4, 5.4], [end, 5.6, 5.6], [p.balcony.in, 4.8, 4.8], [p.lowB.mid, 4.8, 4.8], [p.lowB.out + 14, 5.6, 5.6], [p.arcA.in, 4.8, 4.8], [p.arcD.mid, 4.8, 4.8], ...mouth(pawsIn, 1, 5), [p.lowC.mid, 4.8, 4.8], [p.lowD.out, 4.8, 4.8], [p.lowD.out + 14, 11, 11], [p.plaza.in - 6, 11, 11], [p.plaza.mid, 5.2, 5.2], ...mouth(pawsOut, 1, 5, { reach: 12 }), ...mouth(barIn, 1, 5), [p.songA.mid, 4.8, 4.8], [p.songD.mid, 4.8, 4.8], ...mouth(barOut, 1, 5), [p.round.at(0.5), 5.2, 5.2], [p.round.out + 6, 6.2, 6.2], [p.deckA.in - 4, 6.2, 6.2], [p.deckA.out, 4.8, 4.8], [p.deckB.mid, 5, 5], [p.L - 41, 10.2, 10.2]],
      height: [[0, 0], [56, 0], [p.roofEnd.out, -2], ...level(stairsIn, -4, 11, 11), ...level(stairsOut, -10.4, 11, 11), [p.essC.mid, -14.5], [p.essE.out, -19], [p.hairB.out, -20], [ramp, -21], [end, -30], [p.balcony.in, -31], [p.lowB.in, -33.6], [wa, -34], [p.plaza.out - 2, -34], ...level(pawsOut, -33.9, 11, 10), ...level(barIn, -33.4, 9, 11), ...level(barOut, -27.6, 11, 11), [p.round.in, -23.5], [p.round.out, -9.4], [p.deckA.in, -6.4], [p.deckB.out, 0], [p.L - 40, 0]],
      bank: [[0, 0]],
      verges: [], islands: [],
      forks: [
        { name: "Bathhouse Stairs", side: 1, entry: stairsIn, exit: stairsOut, poly: [["in", 21, 10.6], ["out", 21, 10.6]], rise: (n) => [[0, -4], [n, -10.4]] },
        { name: "Between the Paws", side: 1, entry: pawsIn, exit: pawsOut, laps: [1, 2], poly: [["in", 24, 14], ["out", 25, 12]], rise: (n) => [[0, -34], [n, -33.9]] },
        { name: "Karaoke Bar", side: 1, entry: barIn, exit: barOut, laps: [2, 3], poly: [["in", 24, 14], ["out", 24, 14]], rise: (n) => [[0, -33.4], [n, -27.6]] },
      ],
      flight: { ramp, start, end, merge, from: -19.2, to: -30 },
      water: { start: wa, end: wb, level: -34 },
      pads: [], hazards: [], items: [], story: [],
    };
  },
};
