// A test bench, not a map: grey streets of 8 to 12 m with doglegs, one alley, a
// short leap, short bent water and a parked cart.
export default {
  name: "Street Lab",
  path: [
    ["one", 78, 0, 10], ["two", 78, 46, 9], ["three", 128, 46, 9.5], ["four", 128, 112, 10],
    ["five", 66, 112, 9], ["six", 66, 166, 9], ["seven", 106, 166, 9], ["eight", 106, 226, 10],
    ["nine", -82, 226, 10.5], ["ten", -34, 172, 9.5], ["eleven", -34, 110, 9], ["twelve", -84, 110, 9],
    ["thirteen", -84, 52, 9.5], ["fourteen", -140, 52, 9.5], ["fifteen", -140, 108, 9.5], ["sixteen", -196, 108, 10],
    ["seventeen", -196, 0, 11], ["start", -93, 0, 0],
  ],
  options: { soften: 1.6, tight: 4 },
  build(p) {
    const leap = p.eight.out + 26;
    return {
      road: [
        [0, 10, 10], [44, 10, 10], [64, 5.5, 5.5], [p.two.in, 5, 5], [p.three.in - 40, 6, 6], [p.three.in - 6, 6, 6], [p.three.out, 5, 5],
        [p.four.out, 6, 6], [p.five.in - 4, 6, 6], [p.five.out, 4.2, 4.2], [p.six.out, 4.2, 4.2], [p.seven.out, 5.5, 5.5], [leap - 20, 5.5, 5.5],
        [leap + 90, 6, 6], [p.nine.out, 5.5, 5.5], [p.eleven.in, 5, 5], [p.thirteen.out, 4.6, 4.6], [p.fifteen.out, 4.6, 4.6], [p.sixteen.out, 5.5, 5.5],
        [p.seventeen.out, 6, 6], [p.L - 60, 10, 10],
      ],
      height: [[0, 0], [p.five.out, 0], [p.seven.out, 7], [leap - 20, 7], [leap + 66, 2], [p.nine.in, 2], [p.eleven.in, 0], [p.L - 1, 0]],
      bank: [[0, 0]],
      verges: [], islands: [{ start: p.sixteen.out + 40, end: p.sixteen.out + 45, lane: 1, half: 0.7 }],
      forks: [{ name: "Back door", side: 1, entry: p.two.out + 3, exit: p.four.out + 30, mouth: 3, half: 3, run: 4, asWritten: true,
        via: [[98.5, 50.2], [101.8, 53.5], [103, 58], [103, 72], [103, 86], [103, 99.5], [101.8, 104.4], [98.4, 107.7]], rise: [[0, 0], [1, 0]] }],
      flight: { ramp: leap - 16, start: leap, end: leap + 55, merge: leap + 75, from: 8.4, to: 2, deck: false },
      water: { start: p.twelve.out + 6, end: p.fourteen.out + 26, level: 0, depth: 5 },
      pads: [[p.four.out + 12, 0], [p.nine.out + 14, 2]],
      hazards: [], items: [58, p.seven.in + 20, p.ten.out + 14, p.sixteen.out + 14],
      story: [{ lap: 1, at: 14, say: "Lab." }, { lap: 1, at: 500, say: "Lab." }, { lap: 2, at: 14, say: "Lab." }, { lap: 2, at: 500, say: "Lab." }, { lap: 3, at: 14, say: "Lab." }, { lap: 3, at: 500, say: "Lab." }],
    };
  },
};
