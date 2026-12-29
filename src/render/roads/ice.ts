import type { RoadArt } from "../roadArt";
import { kit } from "../kit/worlds/ice";
import { iceRoad, iceBanner, slushTray } from "../icePrint";
import { installShavings } from "../iceBurst";

export const art: RoadArt = {
  kit,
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
};
