import type { RoadArt } from "../roadArt";
import { kit } from "../kit/worlds/tilt";
import { enamel, poolBanner, coinPool } from "../poolPrint";
import { installCabinet } from "../sharkBall";

export const art: RoadArt = {
  kit,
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
};
