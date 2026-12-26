import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import { mainFrame } from "./alleyExpress";
import { water, width } from "./course";
import { finReach, KoiCurrent } from "../game/simulation/koiCurrent";

const ink = 0x121335,
  cinnabar = 0xff3b18,
  cream = 0xfff4d7,
  gold = 0xffcf14;
const eye = new T.SphereGeometry(1, 10, 6);
const axis = new T.Matrix4();
const vector = new T.Vector3();

function bead(b: Batch, c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
  b.append(eye, axis.makeScale(w, h, d).setPosition(x, y, z), new T.Color(c), true);
}
function fin(b: Batch, points: number[][], color: number) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
  const index = [];
  for (let i = 2; i < points.length; i++) index.push(0, i - 1, i);
  g.setIndex(index);
  b.append(g, axis.identity(), new T.Color(color), true);
}

// The kiln's living glaze. A continuous section from mouth to tail stock,
// with red saddle markings and a dark lateral line below the gills.
function carp() {
  const b = new Batch(),
    pi = Math.PI;
  const stations = [
    [-2.7, 0.27, 0.23, -0.02],
    [-2.51, 0.48, 0.45, 0.06],
    [-2.13, 0.68, 0.72, 0.11],
    [-1.68, 0.82, 0.94, 0.15],
    [-1.03, 0.9, 1.1, 0.12],
    [-0.45, 0.89, 1.12, 0.1],
    [0.14, 0.8, 1, 0.05],
    [0.68, 0.63, 0.87, 0.01],
    [1.23, 0.49, 0.65, 0],
    [1.69, 0.34, 0.45, 0.02],
    [2.24, 0.23, 0.31, 0.11],
    [2.51, 0.16, 0.27, 0.16],
  ];
  function point(i: number, k: number) {
    const [x, w, h, y] = stations[i],
      a = (k * pi) / 8;
    return [x, y + h * Math.cos(a), w * Math.sin(a)];
  }
  for (let i = 0; i < stations.length - 1; i++)
    for (let k = -8; k < 8; k++) {
      const j = Math.abs(k + 0.5);
      let col = j > 5.6 ? 0xd89ba4 : cream;
      if (
        (i < 4 && j < 2.9) ||
        (i === 4 && k < 0 && j < 2.5) ||
        ((i === 6 || i === 7) && j < 3.6) ||
        (i >= 9 && j < 4.5)
      )
        col = cinnabar;
      if ((i === 5 && j < 1.1) || (i === 8 && j > 2.1 && j < 4) || j > 7) col = ink;
      if (j > 4.5 && col === cinnabar) col = 0xb21339;
      fin(b, [point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1)], col);
    }
  bead(b, ink, -2.68, -0.02, 0, 0.15, 0.26, 0.32);
  bead(b, gold, -2.79, -0.02, 0, 0.09, 0.138, 0.26);
  fin(
    b,
    [
      [-0.94, 1.09, 0],
      [-0.07, 1.78, 0],
      [1.22, 1.12, 0],
      [0.91, 0.58, 0],
    ],
    ink,
  );
  fin(
    b,
    [
      [-0.73, 1.08, 0.03],
      [-0.06, 1.65, 0.03],
      [1, 1.12, 0.03],
      [0.68, 0.78, 0.03],
    ],
    gold,
  );
  for (const s of [-1, 1]) {
    bead(b, ink, -1.94, 0.39, s * 0.72, 0.27, 0.26, 0.104);
    bead(b, gold, -1.98, 0.42, s * 0.79, 0.174, 0.174, 0.07);
    bead(b, ink, -2, 0.43, s * 0.842, 0.11, 0.113, 0.04);
    bead(b, cream, -2.06, 0.478, s * 0.883, 0.05, 0.05, 0.021);
    b.cable(new T.Vector3(-2.49, -0.1, s * 0.36), new T.Vector3(-1.94, -0.61, s * 1.12), 0.063, ink, true);
    fin(
      b,
      [
        [-1, -0.06, 0.71 * s],
        [-0.26, -0.2, 1.78 * s],
        [0.74, -0.42, 2.1 * s],
        [0.2, -0.54, 1.14 * s],
        [-0.67, -0.32, 0.56 * s],
      ],
      ink,
    );
    fin(
      b,
      [
        [-0.94, -0.06, 0.77 * s],
        [-0.21, -0.18, 1.7 * s],
        [0.52, -0.35, 1.94 * s],
        [0.12, -0.43, 1.16 * s],
      ],
      cinnabar,
    );
    fin(
      b,
      [
        [2, 0.13, 0],
        [3.72, 1.51 * s + 0.1, 0],
        [3.52, 0.46 * s + 0.12, 0],
        [2.9, 0.13, 0],
      ],
      ink,
    );
    fin(
      b,
      [
        [2.28, 0.13, 0.03 * s],
        [3.6, 1.3 * s + 0.1, 0.03 * s],
        [3.43, 0.46 * s + 0.12, 0.03 * s],
        [2.96, 0.13, 0.03 * s],
      ],
      cinnabar,
    );
  }
  return b.finish();
}

function finGate() {
  const b = new Batch();
  // Gold and vermilion half-moons with one swept fin at each edge.
  for (const [r, R, z, c] of [
    [-0.09, 0.53, 0, ink],
    [0.01, 0.44, 0.06, cinnabar],
    [0.03, 0.3, 0.11, gold],
    [0.08, 0.15, 0.16, cream],
  ]) {
    b.append(
      new T.RingGeometry(finReach + r, finReach + R, 36, 1, -0.25, Math.PI + 0.5),
      pose(0, 0.83, z),
      new T.Color(c),
      true,
    );
  }
  for (const s of [-1, 1]) {
    const edge = s * finReach;
    b.box(ink, edge, 0.38, 0, 0.28, 0.76, 0.55, true);
    b.box(gold, edge, 0.44, 0.33, 0.16, 0.64, 0.24, true);
    for (const [a, z, c] of [
      [1, 0.04, ink],
      [0.89, 0.08, gold],
      [0.68, 0.11, cinnabar],
    ]) {
      const x = s * 3.26;
      fin(
        b,
        [
          [x, 1.19, z],
          [x + 1.52 * a * s, 1.46, z],
          [x + 2.24 * a * s, 3.2 * a, z],
          [x + 0.18 * s, 2.18, z],
        ],
        c,
      );
    }
    for (let i = 0; i < 3; i++) {
      const a = 0.62 + 0.27 * i;
      bead(b, cream, Math.cos(a) * 3.35 * s, 0.83 + Math.sin(a) * 3.35, 0.17, 0.107, 0.107, 0.06);
    }
  }
  const m = pose(0, 4.16, 0.23).multiply(new T.Matrix4().makeRotationZ(Math.PI * 0.25));
  const g = new T.BoxGeometry();
  for (const [size, z, c] of [
    [1.21, 0, ink],
    [0.99, 0.11, gold],
    [0.44, 0.22, cream],
  ]) {
    b.append(
      g,
      new T.Matrix4().makeScale(size, size, 0.12).setPosition(0, 0, z).premultiply(m),
      new T.Color(c),
      true,
    );
  }
  return b.finish();
}

export function springFish(scene: T.Scene, current: KoiCurrent) {
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false });
  const time = { value: 0 };
  const silk = material.clone();
  silk.onBeforeCompile = (program) => {
    program.uniforms.beat = time;
    program.vertexShader =
      "uniform float beat;\n" +
      program.vertexShader.replace(
        "#include <begin_vertex>",
        `
    #include <begin_vertex>
    float p = position.x;
    float v = beat + instanceMatrix[3].x*.31;
    transformed.z += sin(v-.91*p)*(.09+.65*smoothstep(-1.,3.6,p));
    transformed.y += cos(.54*v+.3*p)*.23;
    `,
      );
  };
  const swimmers = new T.InstancedMesh(carp(), silk, 12);
  const hoops = new T.InstancedMesh(finGate(), material, 3);
  for (const layer of [swimmers, hoops]) {
    layer.frustumCulled = false;
    layer.instanceMatrix.setUsage(T.DynamicDrawUsage);
    layer.visible = false;
    scene.add(layer);
  }
  // Bake all three ticket patterns in advance to avoid any mid-race geometry work.
  const locations = Array.from({ length: 3 }, (_, lap) => {
    const sample = new KoiCurrent(water);
    sample.reset(lap);
    return sample.stations.map((g) => mainFrame(g.distance, g.lane));
  });
  const shoal = Array.from({ length: 12 }, (_, i) => {
    const s = i % 2 === 0 ? 1 : -1;
    const d = water.start + 46 + (i % 8) * 13.5 + (i >= 8 ? 16 : 0);
    const m = mainFrame(d, s * (width * 0.5 - 1.4));
    return m
      .multiply(pose(0, i < 8 ? 3.7 + (i % 3) * 1.04 : 7.4, 0, s * 1.25))
      .scale(vector.setScalar(i >= 8 ? 0.78 : 1.37));
  });
  const local = new T.Matrix4();
  return (seconds: number, lap: number, d: number) => {
    const active = d >= water.start - 72 && d <= water.end + 10;
    hoops.visible = swimmers.visible = active;
    if (!active) return;
    time.value = seconds * 3.64;
    swimmers.count = lap === 3 ? 12 : 8;
    for (let i = 0; i < swimmers.count; i++) {
      local.makeTranslation(Math.sin(seconds * 0.63 + i) * 2.1, 0.46 * Math.sin(seconds + i), 0);
      swimmers.setMatrixAt(i, local.premultiply(shoal[i]));
    }
    swimmers.instanceMatrix.needsUpdate = true;
    const row = locations[current.lap % 3];
    hoops.count = 3 - current.next;
    for (let i = 0; i < hoops.count; i++) hoops.setMatrixAt(i, row[i + current.next]);
    hoops.instanceMatrix.needsUpdate = true;
  };
}
