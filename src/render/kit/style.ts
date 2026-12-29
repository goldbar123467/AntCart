import type { Prop } from "./props";

type Brush = CanvasRenderingContext2D;
/** Paints 1536 x 3072 units, one road width by about 85 m, like `pave`. */
export type Floor = (c: Brush, random: () => number) => void;

/** What one circuit builds its roadside from. Everything a driver passes is an
 * object of that world. Only the shapes and the colours change per circuit, the
 * places come from the course. */
export interface KitStyle {
  /** Two strong colours, for signs and arrows. */
  accent: [bright: number, second: number];
  /** The long low object along open stretches. `paint` gives the dye of facet
   * j at step i on side s, `size` swells or thins it. A step is 1.85 m. */
  rail: {
    radius: number;
    height: number;
    sides: number;
    glow?: boolean;
    paint: (i: number, j: number, side: number) => number;
    size?: (i: number) => number;
  };
  curb: { top: number; face: number };
  cord: number;
  /** Shoulder to shoulder round the outside of tight corners. */
  row: { props: Prop[]; spacing: number };
  /** Holds the cords of an open guard, and ends every run of barrier. */
  post: Prop;
  /** Every 9 m behind the low rail. */
  beat: Prop;
  /** Every 36 m. The tall thin things that sell the speed. */
  mast: Prop;
  /** What a kart can knock into, 1 m wide. */
  hazard: Prop;
  /** Along the middle of a median. */
  totems: Prop[];
  /** Floor of the high stretches of road, and one for each branch. */
  floors: { deck: Floor; forks: Floor[] };
  /** One 8 m square of rough ground on a 512 unit canvas that wraps. */
  rough: (c: Brush, random: () => number) => void;
  /** Spills on the road, and the trail the ants have worn along the fast line. */
  spill: number[];
  trail: number;
}
