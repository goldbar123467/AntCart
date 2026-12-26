import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import { movingFleet } from "./alleyBatches";

const navy = 0x221739,
  vermilion = 0xd32626,
  marigold = 0xffa831,
  paper = 0xffedb5;
const pi = Math.PI;
function silk() {
  const el = document.createElement("canvas");
  el.width = 1024;
  el.height = 1152;
  const c = el.getContext("2d")!;
  const palettes = [
    ["#e53720", "#ff9539", "#9f1236"],
    ["#15448f", "#48cade", "#171e55"],
    ["#f69616", "#ffe46d", "#dd3e1e"],
  ];
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(0, i * 384);
    const [body, gold, shadow] = palettes[i];
    const cream = "#fff6ce",
      ink = "#161231";
    function stripe(x: number, w: number, col: string) {
      c.fillStyle = col;
      c.fillRect(x, 0, w, 384);
    }
    function disk(x: number, y: number, r: number, col: string) {
      c.beginPath();
      c.arc(x, y, r, 0, 2 * pi);
      c.fillStyle = col;
      c.fill();
    }
    c.beginPath();
    c.rect(0, 0, 1024, 384);
    c.clip();
    stripe(0, 1024, body);
    // Printed scales on both sides of the silk tube.
    for (let k = 0; k < 11; k++)
      for (let j = -1; j < 7; j++) {
        const x = 73 + k * 63,
          y = 28 + 64 * j + (k % 2) * 32;
        disk(x, y, 44, shadow);
        disk(x + 4, y, 40, cream);
        disk(x + 7, y, 38, k % 3 ? body : gold);
        disk(x + 11, y, 25, shadow);
        disk(x + 12, y, 19, body);
      }
    stripe(0, 198, shadow);
    for (let j = 0; j < 16; j++) {
      c.beginPath();
      c.moveTo(0, j * 24);
      c.lineTo(268, 192 + (j - 8) * 13);
      c.lineTo(0, j * 24 + 18);
      c.fillStyle = j % 2 ? gold : body;
      c.fill();
    }
    stripe(0, 9, ink);
    stripe(13, 8, cream);
    stripe(698, 326, body);
    for (const y of [96, 288]) {
      c.beginPath();
      c.arc(830, y, 156, 0.57 * pi, 1.43 * pi);
      c.strokeStyle = shadow;
      c.lineWidth = 44;
      c.stroke();
      c.strokeStyle = cream;
      c.lineWidth = 16;
      c.stroke();
      for (const [r, col] of [
        [82, ink],
        [75, cream],
        [61, ink],
        [54, gold],
        [40, ink],
      ] as const)
        disk(848, y, r, col);
      disk(863, y - 22, 14, cream);
      disk(824, y + 12, 5, cream);
      for (let j = 0; j < 3; j++) {
        const top = y + (y > 192 ? 1 : -1) * (56 + j * 15);
        c.beginPath();
        c.moveTo(907, top);
        c.lineTo(967, top + (j - 1) * 12);
        c.strokeStyle = j === 1 ? cream : gold;
        c.lineWidth = 7;
        c.stroke();
      }
    }
    stripe(968, 56, ink);
    stripe(974, 32, cream);
    stripe(1008, 10, gold);
    c.restore();
  }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function koi() {
  const g = new T.BufferGeometry();
  const xyz: number[] = [],
    uv: number[] = [],
    idx: number[] = [],
    color: number[] = [];
  const rows = 16,
    cols = 32;
  // Open-ended mouths and fluted tails. The UV seam is on the back of each fish.
  for (const [i, [x, y, z, length, r]] of [
    [17, 8, 2, 17, 2.95],
    [10, 3, 3, 11.33, 1.94],
    [19, 2.3, 2, 8, 1.25],
  ].entries()) {
    const offset = xyz.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k <= cols; k++) {
        const u = k / cols,
          a = j / rows,
          phi = 2 * pi * a;
        const profile = 0.25 + 0.73 * Math.sin(pi * (0.92 * u - 0.13)) + 0.64 * Math.max(1 - u * 3, 0);
        const tail = Math.max(0, 1 - u * 4);
        const radius = r * (profile + 0.11 * Math.pow(u, 13) + tail * 0.43 * Math.abs(Math.cos(phi)));
        xyz.push(
          x - length * (1 - u) + tail * Math.sin(phi) ** 2 * r,
          y + Math.cos(phi) * radius,
          z + Math.sin(phi) * radius,
        );
        uv.push(u, 1 - (i + 0.006 + 0.988 * a) / 3);
        const slope = Math.cos(phi);
        const shade = slope < -0.58 ? 0.57 : slope > 0.75 ? 1.27 : 1;
        color.push(shade, shade, shade < 1 ? 0.8 : shade);
        if (j && k) {
          const a = offset + j * (cols + 1) + k;
          idx.push(a - 1, a, a - cols - 2, a, a - cols - 1, a - cols - 2);
        }
      }
  }
  g.setIndex(idx);
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return g;
}

function gondola() {
  const b = new Batch();
  const box = b.box.bind(b);
  box(navy, 0, -5.35, 0, 10.54, 7.41, 6.31);
  box(vermilion, 0, -5.16, 0, 10.11, 6.51, 6.68);
  box(navy, 0, -5.22, 0, 10.41, 3.32, 7.21);
  for (let j = -2; j <= 2; j++) {
    box(paper, j * 1.94, -5.26, 0, 1.7, 2.81, 7.33, true);
    box(marigold, j * 1.94, -6.2, 0, 1.71, 0.84, 7.38, true);
  }
  for (const s of [-1, 1]) {
    box(paper, 5.25 * s, -5.14, 0, 0.17, 2.89, 5.68, true);
    box(marigold, 4.18 * s, -7.84, 0, 0.38, 1.11, 6.88, true);
    b.cable(new T.Vector3(0, 0, 0), new T.Vector3(s * 3.21, -2.26, 0), 0.48, navy);
    b.cable(new T.Vector3(s * 4.21, -2.42, 0), new T.Vector3(s * 6.23, -1.96, 0), 0.55, navy);
  }
  box(navy, 0, -2.55, 0, 11.44, 0.83, 7.88);
  box(marigold, 0, -3.03, 0, 11.71, 0.24, 7.92, true);
  box(navy, 0, -1.95, 0, 9, 0.75, 7);
  box(marigold, 0, -7.19, 0, 10.83, 0.32, 6.78, true);
  box(navy, 0, -8.47, 0, 10.13, 0.56, 6.77);
  box(0xcd3127, 0, 0, 0, 2.53, 1.32, 1.72);
  const disk = new T.CylinderGeometry(1, 1, 1, 16).rotateX(pi / 2);
  for (const s of [-1, 1])
    b.append(disk, pose(0.83 * s, 0.14, 0.83).scale(new T.Vector3(0.49, 0.49, 0.36)), new T.Color(navy));
  // Small silhouettes give the ferry its own passengers.
  for (const j of [-2, 0, 1]) {
    const center = j * 1.94;
    b.append(disk, pose(center, -5.61, 3.74).scale(new T.Vector3(0.63, 0.67, 0.15)), new T.Color(navy));
    box(navy, center, -6.34, 3.79, 1.14, 0.52, 0.08);
    for (const s of [-1, 1]) {
      const from = new T.Vector3(center + s * 0.21, -5.32, 3.83);
      b.cable(from, new T.Vector3(center + s * 0.55, -4.53, 3.83), 0.136, navy);
    }
  }
  b.append(disk, pose(0, -7.64, 3.85).scale(new T.Vector3(0.86, 0.86, 0.23)), new T.Color(marigold));
  b.append(disk, pose(0, -7.64, 4.04).scale(new T.Vector3(0.51, 0.51, 0.2)), new T.Color(vermilion));
  for (const [x, y, z] of [
    [17, 8, 2],
    [10, 3, 3],
    [19, 2.3, 2],
  ]) {
    b.cable(new T.Vector3(0.4, 0, 0), new T.Vector3(x, y, z), 0.21, navy);
  }
  return b.finish();
}

export function cableFleet(scene: T.Scene, frames: T.Matrix4[], mat: T.Material) {
  const car = movingFleet(scene, mat, gondola(), "Lantern car", frames.length);
  const guide = { value: 0 };
  const cloth = new T.MeshBasicMaterial({
    map: silk(),
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
  });
  cloth.onBeforeCompile = (p) => {
    p.uniforms.windTime = guide;
    p.vertexShader =
      "uniform float windTime;\n" +
      p.vertexShader.replace(
        "#include <begin_vertex>",
        `
     #include <begin_vertex>
     float wobble=(1.-uv.x)*1.41;
     float wave=windTime*4.7+3.1*uv.y-8.*uv.x;
     transformed.z+=sin(wave)*wobble;
     transformed.y+=cos(wave*.72)*wobble*.5;`,
      );
  };
  const fish = movingFleet(scene, cloth, koi(), "Three brocade carp", frames.length);
  const swing = new T.Matrix4();
  return (t: number) => {
    guide.value = t;
    for (let i = 0; i < frames.length; i++) {
      const run = 12 * Math.sin(t * 0.35 + 1.19 * i - 0.87);
      swing.makeTranslation(run, 0, 0);
      car.poses[i].multiplyMatrices(frames[i], swing);
      fish.poses[i].copy(car.poses[i]);
    }
  };
}
