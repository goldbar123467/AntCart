import type { RoadArt } from "../roadArt";
import { kit } from "../kit/worlds/yuzu";
import { dockAsphalt, yuzuTape, installYuzuWorks } from "../yuzuWorks";

export const art: RoadArt = {
  kit,
  launch: "JUICE LIFT",
  pave: dockAsphalt,
  banner: yuzuTape,
  install: installYuzuWorks,
  palette: {
    Rind: 0xff670f,
    Juice: 0xffc11a,
    Pith: 0xfffacf,
    Rose: 0xff5a24,
    Cyan: 0x1cdcf9,
    Concrete: 0x6999aa,
    Edge: 0xffefca,
    Apron: 0x366074,
    Girders: 0x172741,
  },
};
