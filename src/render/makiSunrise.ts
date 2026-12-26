import * as T from "three";
import { mulberry32 } from "../game/random";
import { tau, at, roll, sides, type Frame } from "./iceCarvers";
import { Rig } from "./loomDragon";
import { nori, soy, cobalt, sky, rice, porcelain, amber, prawn, roe, plum, lime, sea } from "./makiExpress";

function dawn() {
  const image = document.createElement("canvas");
  image.width = 2048;
  image.height = 1024;
  const c = image.getContext("2d")!,
    r = mulberry32(6);
  const sky = c.createLinearGradient(0, 110, 0, 549);
  for (const [y, color] of [
    [0, "#1644ae"],
    [0.46, "#0f9cf0"],
    [0.69, "#41dfed"],
    [0.865, "#fff1c5"],
    [1, "#ff9852"],
  ] as const)
    sky.addColorStop(y, color);
  c.fillStyle = sky;
  c.fillRect(0, 0, 2048, 1024);
  const oval = (x: number, y: number, a: number, b: number, h: string) => {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, tau);
    c.fillStyle = h;
    c.fill();
  };
  for (let j = 0; j < 22; j++) {
    c.save();
    c.translate(245, 402);
    c.rotate((j * tau) / 22);
    c.fillStyle = "#ffffd62b";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-43, -360);
    c.lineTo(7, -363);
    c.fill();
    c.restore();
  }
  for (let i = 4; i >= 0; i--) oval(245, 402, 52 + i * 7, 52 + i * 7, i ? "#ffcb4f6b" : "#fffbd5");
  for (let j = 0; j < 18; j++) {
    const x = 92 + j * 116,
      y = 305 + 160 * r(),
      s = 10 + 26 * r();
    const cloud = Array.from({ length: 12 }, (_, i) => [
      i / 2.7 - 2,
      Math.sin(((i + 1) / 13) * Math.PI) * (0.41 + r()),
    ]);
    for (const offset of [-2048, 0, 2048])
      for (let i = 2; i >= 0; i--) {
        const h = ["#fffce1", "#ffc6a2", "#798ee6"][i],
          base = y + i * 4;
        for (const [a, k] of cloud) oval(x + offset + a * s, base - k * s * 0.67, k * s, k * s * 0.81, h);
        oval(x + offset, base, 3.4 * s, s * 0.16, h);
        oval(x + offset + 0.64 * s, base + 9, s * 1.8, 1.36, h);
      }
  }
  for (let i = 0; i < 59; i++) {
    const x = 2048 * r(),
      y = 315 + 140 * r(),
      s = 4 + 14 * r();
    c.fillStyle = i % 4 ? "#fffef2" : "#304084";
    c.beginPath();
    c.moveTo(x - s, y - 1);
    c.lineTo(x - 0.29 * s, y - 0.17 * s);
    c.lineTo(x, y);
    c.lineTo(x + s, y - 0.51 * s);
    c.lineTo(x + 0.5 * s, y - 0.1 * s);
    c.lineTo(x, y + 0.22 * s);
    c.fill();
  }
  const texture = new T.CanvasTexture(image);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.RepeatWrapping;
  return texture;
}

export function sunrise(scene: T.Scene) {
  scene.fog = new T.Fog(0xffefca, 103, 435);
  scene.background = new T.Color(0xffdead);
  const sky = new T.Mesh(
    new T.SphereGeometry(380, 48, 24),
    new T.MeshBasicMaterial({
      map: dawn(),
      side: T.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sky.geometry.setDrawRange(0, sky.geometry.index!.count);
  sky.frustumCulled = false;
  sky.name = "Tuna auction • daybreak";
  sky.renderOrder = -10;
  sky.material.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <project_vertex>",
      "gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;",
    );
  };
  scene.add(sky);
}

// A tuna auction house with a sawtooth clerestory, alternating curtains and a tuna wind vane.
export function hall(isRed: boolean) {
  const b = new Rig(),
    m = new T.Matrix4(),
    roof = isRed ? plum : cobalt,
    accent = isRed ? prawn : sea;
  b.bar(m, soy, 0, -3.8, 0, 66, 34, 37, false);
  b.bar(m, rice, 0, 9.7, 0, 65.8, 6.5, 38.8);
  for (let j = -4; j <= 4; j++) {
    const x = j * 7.1;
    b.bar(m, roof, x, 9.7, 19.51, 6.39, 5.61, 0.34);
    b.bar(m, sky, x, 10.61, 19.76, 6, 1.39, 0.34);
    b.bar(m, rice, x - 1.13, 9.61, 20.05, 0.31, 5, 0.42);
    b.bar(m, nori, x, 1.57, 22.17, 7.09, 9.89, 0.83);
    b.bar(m, j % 3 ? accent : roof, x, 1.85, 22.61, 6.78, 9.93, 0.51);
    b.dot(m, rice, x, 2.31, 22.98, 2.4);
    const q = at(m, x, 2.36, 23.11);
    b.cut(
      q,
      roof,
      0,
      [
        -2.47, 1.04, -0.73, 0.56, 0.11, 1.65, 0.4, 1.16, 1.76, 0.27, 1.39, -0.57, 0.07, -0.71, -1.17, -0.24,
        -2.15, -0.99,
      ],
    );
    b.dot(q, rice, 1.13, 0.29, 0.09, 0.35);
    b.bar(m, nori, x - 0.1, -10, 19, 1.01, 18.01, 1.44);
    b.bar(m, amber, x - 1.71, -6.03, 19.61, 0.69, 3.63, 1.1);
  }
  for (const s of sides) {
    const q = roll(at(m, 17.3 * s, 19.33, 0), -0.29 * s);
    b.bar(q, nori, 0, 0, 0, 38, 3.68, 49);
    b.bar(q, roof, 0, 1.22, 0, 38, 3.04, 49.08);
    b.bar(q, accent, 0, 1.49, 24.64, 38.11, 2.18, 0.8);
    b.bar(q, rice, 0, 0.59, 25.15, 38, 0.55, 0.36);
    for (let k = 0; k < 11; k++) b.bar(q, isRed ? roe : sky, 0, 2.66, k * 4.51 - 22.3, 38.1, 0.39, 0.59);
  }
  b.bar(m, nori, 0, 6.9, 0, 72, 1.51, 48);
  b.bar(m, amber, 0, 6.85, 24.36, 71.5, 0.73, 0.48);
  b.bar(m, roof, 0, 23.56, 0, 4.85, 5.76, 52);
  b.bar(m, rice, 0, 25.72, 0, 5.18, 0.66, 53);
  b.bar(m, nori, 0, 25.44, 7, 0.86, 13, 1.04);
  const f = roll(at(m, -1.9, 32.04, 8), 0.13);
  for (const s of sides) {
    const q = at(f, 0, 0, 0.2 * s, s > 0 ? 0 : Math.PI);
    b.cut(
      q,
      nori,
      0,
      [
        -15, 7, -8, 1, -4, 4, -3, 9, 1, 5, 8, 4, 15, 0, 8, -3, 3, -3, 2, -6, -2, -3, -8, -1, -15, -6, -12,
        0.1,
      ],
      s,
    );
    b.cut(
      q,
      isRed ? roe : sky,
      0.12,
      [-13, 4, -8, 0, -3.7, 3, -2.6, 6, 1, 4, 8, 3, 13, 0, -8, -0.3, -13, -4, -11, 0.1],
      s,
    );
    b.cut(q, rice, 0.23, [-7, -0.41, 11, -0.4, 7, -2.48, 0, -2.49], s);
    b.dot(q, nori, s * 7.47, 1.44, 0.26, 1.43);
    b.dot(q, porcelain, s * 7.82, 1.74, 0.41, 0.66);
  }
  return b.finish();
}

export function bowlStack(distant = false) {
  const b = new Rig(),
    m = new T.Matrix4();
  const profile = distant
    ? [
        [0.01, -3.63],
        [8.91, -3.21],
        [13, 0],
        [0.01, 0.04],
      ]
    : [
        [0.01, -3.63],
        [6.52, -3.63],
        [9.4, -3.04],
        [12.94, -0.39],
        [13, 0],
        [12.61, 0.34],
        [11, 0.04],
        [7, -1],
        [0.001, -1],
      ];
  const shape = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(p[0], p[1])),
    distant ? 16 : 24,
  );
  for (let i = 0; i < 5; i++) {
    const y = -i * 2.76;
    b.shape(m, shape, i % 2 ? cobalt : rice, 0.4 * Math.sin(i * 3), y, 0, 1, 1, 1);
    b.drum(m, i % 2 ? porcelain : cobalt, 0, y - 0.23, 0, 13.09, 0.69, true);
  }
  b.drum(m, porcelain, 0, 0, 0, 11.7, 0.37, true);
  b.drum(m, cobalt, 0, 0.16, 0, 10.73, 0.13, true);
  b.drum(m, rice, 0, 0.23, 0, 9.94, 0.12, true);
  if (!distant)
    for (let i = 0; i < 23; i++) {
      const q = at(m, 0, 0, 0, (i * tau) / 23);
      b.dot(q, cobalt, 0, -1.34, 12.66, 1.04, 0.68);
      b.dot(q, rice, 0, -1.45, 12.78, 0.63, 0.4);
    }
  return b.finish();
}

export function sticks() {
  const b = new Rig(),
    m = new T.Matrix4();
  for (const s of sides) {
    const stick = roll(at(m, 0.6 * s, 0, 0), -0.072 * s);
    b.bar(stick, soy, 0, 2.7, 0, 1.22, 22.2, 1.29);
    b.bar(stick, amber, 0, 2.88, 0.39, 0.93, 21.8, 0.89);
    b.bar(stick, prawn, 0, 9.78, 0.3, 1.09, 8.12, 1.36);
    for (let i = 0; i < 3; i++) b.bar(stick, rice, 0, 13.11 - i * 1.23, 0.37, 1.23, 0.53, 1.58);
  }
  b.disc(m, nori, 0, 0, 0, 2.47, 2.9);
  b.pin(m, 0, 0, 1.65, 1.88, lime);
  b.disc(m, soy, 0, 10.86, 0, 3.88, 3);
  b.dot(m, rice, 0, 10.86, 1.66, 3.41);
  b.dot(m, prawn, 0, 10.86, 1.76, 2.53);
  return b.finish();
}
