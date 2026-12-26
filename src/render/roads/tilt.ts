import type { RoadArt } from "../roadArt";
import { enamel, poolBanner, coinPool } from "../poolPrint";
import { installCabinet } from "../sharkBall";

export const art: RoadArt = {
  launch: "PLUNGER",
  pave: enamel,
  banner: poolBanner,
  tiles: coinPool,
  install: (scene, { balls }) => balls && installCabinet(scene, balls),
  palette: {
    TiltOrange: 0xff6223,
    TiltBlue: 0x1937a7,
    TiltIvory: 0xfff4cb,
    TiltChrome: 0xbce8f2,
    Gold: 0xffd21e,
    Rose: 0xff5324,
    Cyan: 0x48ffdb,
    Concrete: 0x546bba,
    Edge: 0xfff6c2,
    Apron: 0x255ac0,
    Girders: 0x150934,
  },
  bends: [0.297, 0.422, 0.474, 0.557, 0.646, 0.852, 0.923],
  turns: [
    [0.264, -1, 12],
    [0.4, 1, 5],
    [0.448, -1, 4],
    [0.512, -1, 12],
    [0.632, 1, 5],
    [0.84, -1, 3],
    [0.872, 1, 3],
    [0.896, -1, 9],
  ],
};
