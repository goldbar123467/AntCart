import type { RoadArt } from "../roadArt";
import { silkRoad, silkBanner, dyeVat } from "../silkPrint";
import { attachSpoils, installWhiskers } from "../sailSnatch";

export const art: RoadArt = {
  launch: "↑ SILK RAID",
  pave: silkRoad,
  banner: silkBanner,
  tiles: dyeVat,
  install: (scene, { sails }) => sails && installWhiskers(scene, sails),
  attachSpoils,
  palette: {
    LoomRed: 0xff3c24,
    LoomBlue: 0x343ab1,
    LoomSilk: 0xfff4c2,
    Gold: 0xffc51e,
    Rose: 0xff4727,
    Cyan: 0x38ecfa,
    Concrete: 0x6259a3,
    Edge: 0xffcf40,
    Apron: 0x622b57,
    Girders: 0x160e3d,
  },
  bends: [0.065, 0.332, 0.493, 0.593, 0.698, 0.764, 0.837, 0.906],
  turns: [
    [0.038, 1, 6],
    [0.297, -1, 8],
    [0.475, 1, 4],
    [0.546, -1, 9],
    [0.675, 1, 3],
    [0.733, -1, 7],
    [0.82, 1, 4],
    [0.864, -1, 11],
  ],
};
