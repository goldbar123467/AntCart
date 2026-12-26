import type { RoadArt } from "../roadArt";
import { iceRoad, iceBanner, slushTray } from "../icePrint";
import { installShavings } from "../iceBurst";

export const art: RoadArt = {
  launch: "SHAVE OFF",
  pave: iceRoad,
  banner: iceBanner,
  tiles: slushTray,
  install: (scene, { shave }) => shave && installShavings(scene, shave),
  palette: {
    IceBlue: 0x28d6ff,
    IceJam: 0xf2256b,
    IceMilk: 0xfff5c9,
    Rose: 0xff326b,
    Cyan: 0x17d3fe,
    Concrete: 0x648dd5,
    Edge: 0xe8ffff,
    Apron: 0x554798,
    Girders: 0x22194c,
  },
  bends: [0.309, 0.44, 0.7, 0.868, 0.939],
  turns: [
    [0.028, -1, 3],
    [0.071, 1, 5],
    [0.134, -1, 5],
    [0.21, 1, 4],
    [0.289, -1, 10],
    [0.405, 1, 8],
    [0.501, -1, 3],
    [0.686, -1, 7],
    [0.85, 1, 6],
    [0.908, -1, 6],
  ],
};
