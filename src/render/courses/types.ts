import type { Gate } from "../../game/simulation/gate";
import type { Chase } from "../../game/simulation/soup";
import type { Light } from "../../game/startClock";

/** Everything that makes one circuit. All distances are metres along the lap
 * from the start line, lanes are metres right of the centre line (left is
 * negative), heights are world Y. Lists keyed by distance are closed: the last
 * key eases back into the first. */
export interface CourseDef {
  name: string;
  /** Closed centre line in XZ. Starts at the finish line, heading +X. */
  points: [x: number, z: number][];
  /** Paved half-widths [distance, left, right]. This is what shapes a corner:
   * pinch the entry, open the exit, or push one side out for a second line. */
  road: [distance: number, left: number, right: number][];
  /** Road height. A smooth curve through every key that never overshoots, see
   * `flowing`. A short steep fall after a rise throws the kart into the air, so
   * crests and drops are jumps. Glide and water replace it inside their own
   * stretch: the water supplies its own dip below `level`. */
  height: [distance: number, y: number][];
  /** Degrees. Positive raises the right-hand side, which helps a left-hander. */
  bank: [distance: number, degrees: number][];
  /** Rideable rough past the paint, `width` metres deep, no rail in between.
   * Slow, unless the driver is boosting. Put them inside corners to make a cut. */
  verges: Verge[];
  /** Solid medians standing in the road. They split it into two lines. */
  islands: Island[];
  /** Separate roads that peel off and come back later. Up to four a lap. Their
   * entry-exit intervals never overlap, whatever side they are on. */
  forks: Fork[];
  /** Launch ramp, take-off, landing, end of the raised landing deck, and the
   * heights of the lip and the touchdown. A short leap between houses has no
   * raised landing deck (`deck: false`). It may be 50 m long, bend, and land in
   * a street, where the road takes over 4 m after the touchdown. */
  flight: { ramp: number; start: number; end: number; merge: number; from: number; to: number; deck?: boolean };
  /** Submerged stretch. `level` is the water surface and `depth` how far below
   * it the road runs, 10 m if left out. A flooded passage of 60 m wants about 5.
   * The way out is 1.9 times as long as the water is deep. */
  water: { start: number; end: number; level: number; depth?: number };
  /** The street before the start is asleep, and each bell wakes a part of it.
   * World X that the light has reached before the first bell, after each of the
   * three and after GO. Begin with what stands furthest ahead of the grid. */
  start?: { light: Light };
  /** Something that runs down the road behind the player on one lap, such as
   * soup that boiled over. See `SoupWave`. */
  chase?: Chase;
  /** Missing road. The kart sails across on an arc this many metres high. */
  gaps?: { start: number; end: number; arc: number }[];
  /** How far the road curls up into a half-pipe, 0 to 1. */
  pipe?: [distance: number, amount: number][];
  /** Small ramps standing in the road, five metres long up to their lip at
   * `at`. They throw the kart up at `up` m/s (6 is a hop of a second, 8.5 a big
   * one), and a trick in the air pays a boost on landing. */
  kickers?: Kicker[];
  /** Road that moves: a conveyor belt, a river, wind. Pushes every kart. */
  currents?: Current[];
  /** Things on the move that knock a kart over. */
  movers?: Mover[];
  /** Stretch the train runs through, against the traffic. */
  tunnel?: { start: number; end: number };
  pads: [distance: number, lane: number][];
  /** Cones and other knock-over trouble. `laps` as for islands. */
  hazards: [distance: number, lane: number, laps?: Laps][];
  /** Coins that stand on the road in lines a kart can follow. `up` lifts one
   * above the road, for the arc over a ramp. They come back on every lap. A
   * coin less than `coinChain` metres after the last one rings a note higher.
   * Away from the listed stretch the old single coins stay. */
  coins?: Coin[];
  /** Rows of item boxes. Their number and lanes follow the width of the road. */
  items: number[];
  /** Distances for this circuit's own mini game, such as print strips. */
  features?: Record<string, number[]>;
  /** What happens on the way round, told in a caption as the kart gets there. */
  story: Beat[];
}
export type Coin = [distance: number, lane: number, up?: number, laps?: Laps];
export interface Kicker {
  at: number;
  lane: number;
  /** Half of its width. */
  half: number;
  up: number;
  laps?: Laps;
}
export interface Current {
  start: number;
  end: number;
  /** Metres per second along the lap. Negative runs against the traffic. */
  along: number;
  /** Metres per second towards the right. */
  across?: number;
  /** Lanes it covers, the whole road when left out. Two belts side by side
   * with opposite signs make a choice. */
  from?: number;
  to?: number;
  laps?: Laps;
}
export interface Mover {
  /** cross: walks from side to side at a steady pace. swing: the same like a
   * pendulum. stomp: waits up high, then slams down on its lane. roll: travels
   * `along` metres down the road and starts again (negative: towards you). */
  kind: "cross" | "swing" | "stomp" | "roll";
  at: number;
  lane: number;
  /** How far it goes to either side of `lane`. */
  reach?: number;
  along?: number;
  /** Seconds for one round. */
  period: number;
  /** 0 to 1, to set several of them out of step. */
  phase?: number;
  radius: number;
  laps?: Laps;
}
/** Laps (1, 2, 3) on which a piece exists. Left out means all of them. This is
 * how a circuit changes while its story unfolds. */
export type Laps = number[];
export interface Beat {
  lap: 1 | 2 | 3;
  at: number;
  /** At most about 40 characters. Read at 90 km/h with a rival alongside. */
  say: string;
}
export interface Fork {
  name: string;
  /** -1 leaves and rejoins on the left, 1 on the right. */
  side: -1 | 1;
  /** Mouths in lap metres. */
  entry: number;
  exit: number;
  /** World XZ points the branch passes through between its mouths. Free-form:
   * it may climb, spiral, cross the main road or dive through a building. */
  via: [x: number, z: number][];
  /** Absolute height along the branch, u from 0 to 1. Crests throw the kart. */
  rise: [u: number, y: number][];
  /** Boost pads on the branch. */
  pads?: [u: number, lane: number][];
  /** Missing deck. The kart sails across on an arc this many metres high. */
  gap?: { start: number; end: number; arc: number };
  /** Closed off by a barrier on the other laps. */
  laps?: Laps;
  /** Makes it an alley: a real opening in the wall of a street, that a kart
   * enters by driving through it. Metres from the centre line to the middle of
   * the alley, where it starts beside the street. The road needs `mouth` + `half`
   * on that side for a few metres, or less where the alley turns off at once.
   * Without it a branch is a lane of a wide road, 7.6 m out. */
  mouth?: number;
  /** Half the width of its deck, 4.15 if left out. An alley may have 3. */
  half?: number;
  /** Metres it runs beside the street at both ends before it may turn, 10 if
   * left out. */
  run?: number;
  /** Alleys only. Something opens and shuts in it. Whoever comes when it is shut
   * bounces off and falls to the ground beside the main road, so there has to be
   * a verge under it, and a `gap` of 8 m or more in the alley that ends at the
   * gate if the alley runs above that ground. */
  gate?: Gate;
  /** Metres of it that the road builder leaves to the scenery. It makes the floor
   * and the walls to drive against there, and nothing to look at. */
  bare?: [from: number, to: number];
  /** It takes longer than the road. Rivals know, except for one who forgets. */
  trick?: boolean;
}
export interface Verge {
  side: -1 | 1;
  start: number;
  end: number;
  width: number;
  /** On the other laps a rail stands along the paint. */
  laps?: Laps;
}
export interface Island {
  start: number;
  end: number;
  lane: number;
  /** Half of its width at the widest point. Both ends taper to a nose. */
  half: number;
  laps?: Laps;
}
