import type { RoadArt } from "../roadArt";
import { dockAsphalt, yuzuTape, installYuzuWorks } from "../yuzuWorks";

export const art: RoadArt = {
  launch: "JUICE LIFT",
  pave: dockAsphalt,
  banner: yuzuTape,
  split: ["↖  FIZZ CUT      /      MAIN  ↗", "#ff8217"],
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
  bends: [0.19, 0.22, 0.5, 0.78, 0.81, 0.94],
  turns: [
    [0.069, 1, 7],
    [0.145, -1, 16],
    [0.445, -1, 13],
    [0.615, 1, 8],
    [0.714, -1, 18],
    [0.879, 1, 6],
    [0.937, -1, 6],
  ],
};
