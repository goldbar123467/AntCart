import type { RoadArt } from "../roadArt";
import { kit } from "../kit/worlds/loom";
import { silkRoad, silkBanner, dyeVat } from "../silkPrint";
import { attachSpoils, installWhiskers } from "../sailSnatch";

export const art: RoadArt = {
  kit,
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
};
