import type { RoadArt } from "../roadArt";
import { springRoad, springsBanner, bathTiles } from "../onsenPrint";
import { installSprings } from "../onsenWorks";

export const art: RoadArt = {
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
  bends: [0.247, 0.299, 0.415, 0.445, 0.568, 0.621, 0.912],
  turns: [
    [0.105, 1, 3],
    [0.238, 1, 13],
    [0.384, -1, 14],
    [0.525, 1, 15],
    [0.685, 1, 6],
    [0.881, 1, 9],
  ],
};
