import type { RoadArt } from "../roadArt";
import { kit } from "../kit/worlds/onsen";
import { springRoad, springsBanner, bathTiles } from "../onsenPrint";
import { installSprings } from "../onsenWorks";

export const art: RoadArt = {
  kit,
  launch: "KITE RISE",
  pave: springRoad,
  banner: springsBanner,
  tiles: bathTiles,
  install: (scene, { koi }) => koi && installSprings(scene, koi),
  palette: {
    KoiRed: 0xff4b32,
    KoiBlue: 0x067792,
    Pith: 0xfff9d9,
    Bamboo: 0x98b93e,
    BambooGold: 0xeeb64b,
    Rose: 0xff573b,
    Cyan: 0xffdc77,
    Concrete: 0x7b5064,
    Edge: 0xffefd4,
    Girders: 0x311938,
    Apron: 0x512f48,
  },
};
