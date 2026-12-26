import * as T from "three";
import type { RoadArt } from "../roadArt";
import { pressRoad, pressBanner, installPress } from "../pressInk";

export const art: RoadArt = {
  launch: "PAGE FLIP",
  pave: pressRoad,
  banner: pressBanner,
  tiles(c) {
    // A calibration chart submerged in the turquoise roller bath.
    c.fillStyle = "#283965";
    c.fillRect(0, 0, 1024, 2048);
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 8; i++) {
        const edge = Math.min(i, 7 - i);
        const bright = ["#07dfff", "#fe4883", "#ffff4c", "#271f49"][j % 4];
        c.fillStyle = !edge ? bright : edge === 1 ? "#3c8c93" : (i + j) % 2 ? "#38788c" : "#285c7b";
        c.fillRect(128 * i + 2, 128 * j + 2, 124, 124);
        if (edge === 1 && j % 2 === 0) {
          c.fillStyle = "#d4ffff";
          c.fillRect(i * 128 + 28, j * 128 + 60, 72, 8);
          c.fillRect(i * 128 + 60, j * 128 + 28, 8, 72);
        }
      }
    }
  },
  decorate(furniture, frame, length) {
    const post = new T.MeshBasicMaterial({ color: 0x191031, toneMapped: false });
    const platen = new T.MeshBasicMaterial({ color: 0xffc91d, toneMapped: false });
    for (const side of [-1, 1]) {
      for (const [bar, x, h] of [
        [post, 13.45, 18],
        [platen, 13.45, 7],
      ] as const) {
        const trim = bar === platen;
        const mesh = new T.Mesh(new T.BoxGeometry(trim ? 0.67 : 1.72, h, trim ? 1.9 : 1.6), bar);
        mesh.applyMatrix4(frame(236 / length, side * x, trim ? 4.6 : 5.2));
        mesh.translateZ(trim ? -0.91 : -1.1);
        furniture.add(mesh);
      }
    }
  },
  install: (scene, { print }) => print && installPress(scene, print),
  palette: {
    PressPink: 0xff0980,
    PressBlue: 0x009ee8,
    Stock: 0xfff1b9,
    Rose: 0xff227a,
    Cyan: 0x0bf0fe,
    Concrete: 0x8d83af,
    Edge: 0xfff6da,
    Apron: 0x43377e,
    Girders: 0x191031,
  },
  bends: [0.244, 0.345, 0.441, 0.747, 0.816, 0.877],
  turns: [
    [0.211, -1, 8],
    [0.319, 1, 8],
    [0.42, -1, 8],
    [0.716, -1, 8],
    [0.793, 1, 7],
    [0.853, -1, 8],
  ],
};
