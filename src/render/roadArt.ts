import type { Group, Matrix4, Scene } from "three";
import type { BankShot } from "../game/simulation/bankShot";
import type { KoiCurrent } from "../game/simulation/koiCurrent";
import type { PrintRun } from "../game/simulation/printRun";
import type { SailRun } from "../game/simulation/sailRun";
import type { ShaveRun } from "../game/simulation/shaveRun";
import type { trackId } from "./course";
import type { KitStyle } from "./kit/style";

type Frame = (t: number, lane: number, y: number) => Matrix4;
type Plate = [title: string, accent: string];
type Brush = CanvasRenderingContext2D;
type Update = (time: number, lap: number, distance: number) => void;
interface Runs {
  balls?: BankShot;
  koi?: KoiCurrent;
  print?: PrintRun;
  sails?: SailRun;
  shave?: ShaveRun;
}

export type RoadArt = {
  palette: Record<string, number>;
  pave: (c: Brush, narrow: boolean, random: () => number, glazed: boolean) => void;
  tiles?: (c: Brush) => void;
  launch: string;
  jump?: Plate;
  /** What the rails, signs, floors and rough ground are made of. */
  kit: KitStyle;
  decorate?: (furniture: Group, frame: Frame, length: number) => void;
  install?: (scene: Scene, runs: Runs) => Update | undefined;
  attachSpoils?: typeof import("./sailSnatch").attachSpoils;
} & ({ banner: (c: Brush) => void } | { banner?: undefined; title: string });

// Keep each course's paint, animated props and signs behind one async entry.
// The original three cities share the same night asphalt and stencil patterns.
export async function loadRoadArt(id: typeof trackId): Promise<RoadArt> {
  switch (id) {
    case "yuzu":
      return (await import("./roads/yuzu")).art;
    case "onsen":
      return (await import("./roads/onsen")).art;
    case "press":
      return (await import("./roads/press")).art;
    case "ice":
      return (await import("./roads/ice")).art;
    case "loom":
      return (await import("./roads/loom")).art;
    case "maki":
      return (await import("./roads/maki")).art;
    case "tilt":
      return (await import("./roads/tilt")).art;
    default:
      return (await import("./roads/night")).nightArt(id);
  }
}
