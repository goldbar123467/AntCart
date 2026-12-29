// Midnight Tokyo, "Last Order". The story is in docs/track-design.md, the plan for
// each small part in docs/tokyo-parts.md.
import { loop } from "../author.mjs";
// The start straight has two ways that mirror each other. Coins split from the
// middle of the grid and lead along both. The middle fills up with the story:
// empty on lap 1, a waiter on lap 2, a fish cake on lap 3.
/** How high a kart flies over a ramp at 28 m/s, so coins can hang on its path. */
const arc = (metres, up) => {
  const t = metres / 28;
  return Math.round((0.16 * up + up * t - 6.325 * t * t + 0.3) * 10) / 10;
};
const both = (list) => list.flatMap(([d, l, up = 0]) => [-1, 1].map((side) => [d, side * l, up]));
const laps12 = [1, 2];
const straight = {
  coins: [
    // Out of the grid through the gap in the middle, where the pack leaves room.
    [10, 0],
    [16, 0],
    // Right: out to the serving tray, over it, and down before the pad.
    [22, 1.7, 0, laps12],
    [28, 3.1, 0, laps12],
    [33.5, 3.8, 0, laps12],
    [43.5, 3.9, arc(6.5, 7), laps12],
    [50, 4, arc(13, 7), laps12],
    [56.5, 4.3, arc(19.5, 7), laps12],
    [63, 4.6, arc(26, 7), laps12],
    [76, 5.2, 0, laps12],
    [82, 5.5, 0, laps12],
    // Left: a long easy bow along the guests. Three more coins, no jump.
    ...[
      [22, -1.7],
      [28, -3.3],
      [34, -4.6],
      [40, -5.4],
      [46, -5.9],
      [52, -6],
      [58, -5.9],
      [64, -5.7],
      [70, -5.6],
      [75, -5.6],
    ].map(([d, l]) => [d, l, 0, laps12]),
    // Lap 3: round the fish cake on both sides, each over its own little ramp.
    ...both([
      [22, 2.6],
      [28, 5],
      [34, 6.6],
      [49.5, 7, arc(6.5, 6)],
      [56, 6.9, arc(13, 6)],
      [62.5, 6.6, arc(19.5, 6)],
      [75, 5.9],
    ]).map(([d, l, up]) => [d, l, up, [3]]),
    // After the boxes both ways meet again and lean into the queue.
    [106, -0.4],
    [112, -0.7],
    [118, -1.8],
  ],
  kickers: [
    { at: 37, lane: 3.8, half: 2.5, up: 7, laps: laps12 },
    ...[-1, 1].map((side) => ({ at: 43, lane: side * 7, half: 2, up: 6, laps: [3] })),
  ],
  // The waiter carries his tower of bowls right under the jump, and the left way
  // stays clear of him. He joins once somebody draws him, so that nobody runs
  // into an invisible ant: { kind: "cross", at: 50, lane: 2.4, reach: 4.4, period: 5, radius: 1.1, laps: [2] }
  movers: process.env.WAITER ? [{ kind: "cross", at: 50, lane: 2.4, reach: 4.4, period: 5, radius: 1.1, laps: [2] }] : [],
  // Behind the fish cake the soup runs down the middle towards you. Both coin
  // ways stay dry.
  currents: [{ start: 66, end: 94, along: -5, from: -3.2, to: 3.2, laps: [3] }],
  // The right pad lies eight metres further on, so a trick over the tray pays.
  pads: [
    [80, -5.6],
    [88, 5.6],
  ],
};

export default {
  name: "Midnight Tokyo",
  path: [
    ["queueA", 24, 0, 32],
    ["queueB", 64, -34, 28],
    ["lantern", 130, -34, 17],
    ["counter", 98, 20, 60],
    ...loop("bowl", 52, 124, 38, 38, 0, 180),
    ...loop("cat", 54, -140, 40, 28, 180, 450),
    ["shutterA", -150, -113, 17],
    ["shutterB", -150, -56, 17],
    ["vending", -234, -56, 18],
    ["last", -234, 0, 24],
  ],
  props: [
    ["ramen bowl", 52, 124, 30],
    ["lucky cat", 50, -138, 14],
    ["vending machine", -196, -28, 9],
  ],
  labels: {
    "Queue Chicane": ["queueB", -10, -40],
    "Lantern Corner": ["lantern", 50, -20],
    "Counter Drop": ["counter", 60, 20],
    "Ramen Bowl": ["425", 0, 40],
    "Spoon Launch": ["545", -60, 10],
    "Lucky Cat": ["820", 40, -30],
    "Flooded Underpass": ["975", -20, 40],
    "Shutter Alley": ["shutterA", -40, -30],
    "Last Order": ["last", -30, 40],
  },
  build(p) {
    const chopIn = p.counter.mid - 4,
      drop = chopIn + 42; // lip of the counter
    const chopOut = p.bowl.out + 24;
    const ramp = chopOut + 17,
      start = ramp + 28,
      end = start + 104,
      merge = end + 52;
    const flapIn = merge + 14,
      flapOut = p.cat.out + 17,
      waterIn = flapOut + 14,
      waterOut = waterIn + 112;
    const coinIn = p.shutterB.out + 19,
      coinOut = p.last.out + 28;
    return {
      road: [
        [0, 12, 12],
        [125, 12, 12], // eight karts arrive here side by side
        [p.queueB.mid, 8, 9],
        [p.lantern.in - 14, 11, 7],
        [p.lantern.mid, 9, 7.5],
        [chopIn - 25, 7, 12],
        [chopIn + 26, 7, 12],
        [drop + 6, 8, 9],
        [p.bowl.in, 10, 9],
        [p.bowl.mid, 11, 9.5],
        [p.bowl.out - 14, 9, 10],
        [chopOut - 26, 7, 12],
        [chopOut + 15, 10.2, 12],
        [ramp + 12, 10.2, 12],
        [start, 10.5, 11],
        [end - 4, 10, 12],
        [merge, 9, 12],
        [flapIn - 5, 7, 12],
        [flapIn + 26, 7, 12],
        [flapIn + 48, 8, 8],
        [p.cat.at(0.45), 8, 8],
        [p.cat.at(0.75), 9, 8],
        [flapOut - 26, 7, 12],
        [flapOut + 27, 9.5, 12],
        [waterOut, 9.5, 9.5],
        [waterOut + 34, 9.5, 9.5],
        [p.shutterA.mid, 7, 8],
        [p.shutterB.in, 8, 7],
        [coinIn - 26, 12, 7],
        [coinIn + 26, 12, 7],
        [p.vending.mid, 9, 9],
        [p.last.mid, 9, 10],
        [coinOut - 26, 12, 10],
        [p.L - 20, 12, 12],
      ],
      height: [
        [0, 0],
        [70, 0],
        [p.queueB.mid, 1.5],
        [p.lantern.in, 6],
        [chopIn - 20, 9],
        [chopIn + 16, 9],
        [drop, 9.6],
        [drop + 14, 3.4],
        [drop + 30, 3],
        [p.bowl.at(0.3), 1.4],
        [p.bowl.at(0.65), 1.8],
        [chopOut - 16, 4.5],
        [chopOut + 16, 4.5],
        [end, 10],
        [flapIn - 16, 10],
        [flapIn + 18, 10],
        [p.cat.at(0.45), 7.5],
        [flapOut - 36, 0.3],
        [flapOut - 16, 0],
        [waterOut + 34, 0],
        [p.shutterB.mid - 8, 2.4],
        [p.shutterB.out + 2, 3],
        [coinIn + 17, 3],
        [p.last.mid, 0.4],
        [p.last.out + 5, 0],
        [p.L - 14, 0],
      ],
      bank: [
        [0, 0],
        [p.queueA.in, 0],
        [p.queueA.mid, 4],
        [p.queueB.mid, -5],
        [p.lantern.in - 10, 0],
        [p.lantern.mid, -9],
        [chopIn - 17, 0],
        [drop + 34, 0],
        [p.bowl.at(0.25), -16],
        [p.bowl.at(0.7), -14],
        [chopOut - 36, 0], // flat until the Chopsticks deck has parted from the road
        [flapIn + 45, 0], // the same for the Cat Flap
        [p.cat.at(0.45), -10],
        [flapOut - 24, 0],
        [waterOut + 32, 0],
        [p.shutterA.mid, 5],
        [p.shutterB.mid, -4],
        [p.shutterB.out, 0],
        [coinIn + 30, 0], // and for both ends of the Coin Return
        [p.vending.mid + 4, 6],
        [p.last.in + 2, 7],
        [coinOut - 38, 0],
      ],
      verges: [
        { side: 1, start: p.bowl.at(0.18), end: p.bowl.at(0.78), width: 9, laps: [1, 2] },
        { side: -1, start: 104, end: p.queueA.out + 14, width: 8 } /* clear of the noodle market */,
      ],
      islands: [
        { start: 44, end: 64, lane: 0, half: 2.2, laps: [3] },
        { start: p.bowl.at(0.38), end: p.bowl.at(0.38) + 26, lane: 1.4, half: 2, laps: [3] },
        { start: waterOut + 14, end: waterOut + 32, lane: 0, half: 1.6 },
      ],
      forks: [
        {
          name: "Chopsticks",
          asWritten: true,
          side: 1,
          entry: chopIn,
          exit: chopOut,
          laps: [2, 3],
          poly: [
            ["in", 14, 34],
            [55, 130, 17],
            ["out", 34, 18],
          ],
          rise: (n) => [
            [0, 9],
            [16, 9],
            [n * 0.36, 9.8],
            [n * 0.7, 8.2],
            [n - 30, 4.5],
            [n, 4.5],
          ],
          gap: (n) => ({ start: n * 0.34, end: n * 0.34 + 15, arc: 1.5 }),
          pads: (n) => [[n * 0.34 - 18, 0]],
        },
        {
          name: "Cat Flap",
          asWritten: true,
          side: 1,
          entry: flapIn,
          exit: flapOut,
          laps: [1, 2],
          poly: [
            ["in@z", -153, 16],
            [66, -153, 16],
            ["out@x", 66, 16],
          ],
          rise: (n) => [
            [0, 10],
            [n * 0.36, 10],
            [n * 0.48, 5.4],
            [n * 0.56, 4.6],
            [n * 0.72, 0.2],
            [n - 22, 0],
            [n, 0],
          ],
        },
        {
          name: "Coin Return",
          asWritten: true,
          side: -1,
          entry: coinIn,
          exit: coinOut,
          laps: [3],
          poly: [
            ["in@x", -215.5, 16.5],
            ["out@x", -215.5, 16.5],
          ],
          rise: (n) => [
            [0, 3],
            [26, 3.1],
            [n * 0.47, 5.1],
            [n * 0.6, 1.4],
            [n - 32, 0],
            [n, 0],
          ],
          pads: (n) => [[n - 26, 0]],
        },
      ],
      flight: { ramp, start, end, merge, from: 9.6, to: 10 },
      water: { start: waterIn, end: waterOut, level: 0 },
      coins: straight.coins,
      kickers: straight.kickers,
      currents: straight.currents,
      movers: straight.movers,
      pads: [
        ...straight.pads,
        [drop + 44, -4.5],
        [p.bowl.out + 8, -5],
        [p.cat.at(0.5), -4.5],
        [waterOut + 23, 5.5],
        [p.shutterB.out + 6, 4],
        [coinOut + 24, 6],
      ],
      hazards: [
        [p.queueB.mid + 4, -4],
        [p.lantern.in - 6, 3.5],
        [p.lantern.out + 6, -4],
        [p.bowl.mid - 14, -7],
        [p.cat.at(0.62), 4.5],
        [p.shutterA.out + 5, 4],
        [p.vending.mid, -6],
      ],
      items: [
        96,
        p.lantern.in - 16,
        drop + 52,
        p.bowl.out - 6,
        p.cat.at(0.3),
        waterOut + 40,
        p.vending.in - 8,
        coinOut + 44,
      ],
      story: [
        { lap: 1, at: 14, say: "Order up! One ramen for the big cat." },
        { lap: 1, at: chopIn - 12, say: "Hop the counter. Don't spill!" },
        { lap: 1, at: ramp - 14, say: "Spoon's loaded. Bon appetit!" },
        { lap: 1, at: flapIn - 6, say: "Cat's asleep. Try the flap." },
        { lap: 2, at: 14, say: "Cook dropped his chopsticks!" },
        { lap: 2, at: chopIn - 12, say: "Ooh. Free bridge on the right." },
        { lap: 2, at: flapIn - 6, say: "She smells it. That paw's moving." },
        { lap: 2, at: p.shutterA.in - 20, say: "Is that lid meant to rattle?" },
        { lap: 3, at: 14, say: "BOIL OVER! Watch the fishcakes!" },
        { lap: 3, at: drop + 20, say: "Who put a tidal wave in my soup?" },
        { lap: 3, at: flapIn - 6, say: "Flap's shut. She's sitting on it." },
        { lap: 3, at: coinIn - 34, say: "Vending machine's down. Go through!" },
        { lap: 3, at: p.L - 44, say: "Table for one cat: served!" },
      ],
    };
  },
};
