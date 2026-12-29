import type { DistrictName } from "../street/district";
import type { Prop } from "./props";

type Brush = CanvasRenderingContext2D;
/** Paints 1536 x 3072 units, one road width by about 85 m, like `pave`. */
export type Floor = (c: Brush, random: () => number) => void;

/** What one circuit builds its roadside from. Everything a driver passes is an
 * object of that world. Only the shapes and the colours change per circuit, the
 * places come from the course. */
export interface KitStyle {
  /** A circuit with parts of town. Its floors, kerbs and barriers ask which
   * one they are in, by lap metre, and its corners bring their own arrows. */
  town?: { at(d: number): DistrictName; tubes(d: number): readonly [number, number]; kerb(d: number): readonly [number, number]; row(d: number): readonly Prop[] };
  /** Two strong colours, for signs and arrows. */
  accent: [bright: number, second: number];
  /** The long low object along open stretches. `paint` gives the dye of facet
   * j at step i on side s and lap metre d, `size` swells or thins it. A step is 1.85 m. */
  rail: {
    radius: number;
    height: number;
    sides: number;
    glow?: boolean;
    paint: (i: number, j: number, side: number, d: number) => number;
    size?: (i: number) => number;
  };
  curb: { top: number; face: number };
  /** Paint for the channels that Blender builds: kerb stripes, the top of the
   * medians and the collars of the columns. */
  dyes: { KerbA: number; KerbB: number; Island: number; RodA: number };
  /** The two rows of checks on the line. The kerb's colours if left out. */
  line?: [number, number];
  cord: number;
  /** Shoulder to shoulder round the outside of tight corners. `low` keeps them
   * half as tall everywhere, where there is something to see behind them. */
  row: { props: Prop[]; spacing: number; low?: boolean };
  /** Holds the cords of an open guard, and ends every run of barrier. */
  post: Prop;
  /** Behind the low rail, in step on both sides: one every beat of the song
   * at full speed. Left out where a circuit draws its own, livelier ones. */
  beat?: Prop;
  /** Every 36 m. The tall thin things that sell the speed. */
  mast: Prop;
  /** What a kart can knock into, 1 m wide. */
  hazard: Prop;
  /** Along the middle of a median. */
  totems: Prop[];
  /** Floor of the high stretches of road, one for each branch, and one for the
   * ground around the start line if `FORECOURT` in road.py names the circuit. */
  floors: { deck: Floor; forks: Floor[]; forecourt?: Floor };
  /** One 8 m square of rough ground on a 512 unit canvas that wraps. */
  rough: (c: Brush, random: () => number) => void;
  /** Emblem painted on open road. Drawn about the origin in 220 units. */
  stencil: { dye: number; draw: (c: Brush) => void };
  /** What moving road is made of, on a 256 unit canvas that wraps and flows
   * upwards. Arrows are added on top. */
  flow: (c: Brush) => void;
  /** Light that the small things behind the rail throw on the road. */
  pool?: number;
  /** What a trick ramp is made of. The accent colours if left out. */
  kicker?: { face: number; rim: number; side: number; arrow: number };
  /** Where something behind the signs has to be seen. These branches have no
   * gate, and with `jumps` there is no board over the road before a gap. Small
   * boards beside the road say it instead. */
  openView?: { forks: string[]; jumps: boolean };
  /** Spills on the road, and the trail the ants have worn along the fast line. */
  spill: number[];
  trail: number;
}
