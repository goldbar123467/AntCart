import * as T from "three";
import { ink, Batch, pose } from "./alleyGeometry";
import { movingFleet } from "./alleyBatches";
import { curve, routeLength, laneHeight } from "./course";

const midnight = 0x100e2b,
  coral = 0xff3159,
  cobalt = 0x3437c9,
  amber = 0xffaa26,
  ice = 0xb7ffff,
  aqua = 0x1bf8ee;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const sides = [-1, 1];

function wing() {
  const b = new Batch();
  function plate(z: number, c: number, pts: number[][]) {
    const shape = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
    b.append(new T.ShapeGeometry(shape), pose(0, 0, z), new T.Color(c), true);
  }
  function spot(x: number, y: number, r: number, z: number, c: number) {
    b.append(new T.CircleGeometry(r, 22), pose(x, y, z), new T.Color(c), true);
  }
  // Folded double wing with three articulated spars and an eye spot.
  plate(0, midnight, [
    [0, 0],
    [3, 3.6],
    [8.6, 6.68],
    [13.96, 7.27],
    [12.42, 1],
    [10, -0.55],
    [9.54, -3.6],
    [7.8, -5.38],
    [4.3, -4.38],
    [1.57, -1.06],
  ]);
  plate(0.075, aqua, [
    [0.55, 0.25],
    [3.38, 3.46],
    [8.7, 6.27],
    [13.51, 6.93],
    [11.9, 1.19],
    [9.66, -0.33],
    [5, 0.22],
  ]);
  plate(0.12, cobalt, [
    [1.9, 0.46],
    [4.13, 3.57],
    [9.06, 6.12],
    [13, 6.63],
    [11.34, 1.36],
    [9.66, -0.14],
  ]);
  plate(0.18, midnight, [
    [1.28, 0.27],
    [4.78, 2.91],
    [11.81, 6.33],
    [10.23, 0.18],
  ]);
  plate(0.21, coral, [
    [3, 0.71],
    [8.8, 4.48],
    [8.26, 1.03],
  ]);
  plate(0.25, amber, [
    [4.8, 0.98],
    [9.73, 3.95],
    [7.84, 1.51],
  ]);
  plate(0.12, coral, [
    [2.08, -0.21],
    [9.34, -0.78],
    [9.09, -3.53],
    [7.66, -4.86],
    [4.64, -4.04],
  ]);
  plate(0.14, amber, [
    [2.21, -0.39],
    [8.4, -1.06],
    [7.59, -4.34],
    [4.81, -3.67],
  ]);
  plate(0.17, midnight, [
    [2.56, -0.39],
    [7.81, -1.3],
    [6.97, -2.64],
    [4.55, -2.34],
  ]);
  plate(0.3, ice, [
    [0.31, 0.21],
    [7.84, 0.92],
    [4.88, 0.46],
  ]);
  for (const [z, r, c] of [
    [0.29, 2.29, midnight],
    [0.32, 2.02, amber],
    [0.36, 1.59, midnight],
    [0.39, 1.04, ice],
    [0.42, 0.69, cobalt],
  ])
    spot(9.2, 3.35, r, z, c);
  spot(9.57, 3.69, 0.32, 0.46, ice);
  for (let i = 0; i < 4; i++) spot(5.18 + i * 0.94, -3.31 - 0.52 * Math.sin(i), 0.26, 0.31, midnight);
  for (let i = 0; i < 3; i++) {
    const j = 12.6 - i * 0.39;
    plate(0.27, ice, [
      [j, 6.1 - i * 1.17],
      [j - 1.52, 5.84 - i * 1.17],
      [j - 1.56, 5.43 - i * 1.17],
      [j - 0.22, 5.68 - i * 1.17],
    ]);
  }
  return b.finish();
}

function airTaxi() {
  const b = new Batch(),
    ball = new T.SphereGeometry(1, 14, 8);
  function ellipse(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    b.append(ball, pose(x, y, z).scale(v(w, h, d)), new T.Color(c), true);
  }
  ellipse(0, 0.5, 0.27, 2.12, 2.48, 2.65, midnight);
  ellipse(0, 0.61, 1.21, 1.91, 2.04, 2.09, amber);
  ellipse(0, 0.71, 2.22, 1.84, 1.21, 1.27, midnight);
  for (const s of sides) {
    ellipse(s * 0.84, 0.8, 3.4, 0.44, 0.69, 0.28, aqua);
    b.cable(v(s * 0.72, 2.22, 1.1), v(s * 1.65, 4.4, 1.22), 0.28, midnight);
    b.cable(v(s * 1.65, 4.4, 1.22), v(s * 2.46, 4.85, 1), 0.27, midnight);
    ellipse(s * 2.46, 4.85, 1, 0.41, 0.41, 0.41, coral);
    b.cable(v(0, -0.72, 0), v(s * 2.5, -2.48, 0), 0.52, midnight);
  }
  // Commuters in the lit gondola below the reinforced thorax.
  b.box(midnight, 0, -4.2, 0, 6.76, 4.4, 4.51);
  b.box(coral, 0, -4.7, 0, 6.85, 2.44, 4.62, true);
  b.box(ice, 0, -2.52, 0, 6.96, 0.28, 4.71, true);
  b.box(amber, 0, -5.71, 0, 6.96, 0.31, 4.71, true);
  for (let j = -1; j <= 1; j++) {
    const x = 2.08 * j;
    b.box(midnight, x, -4.03, 0, 2.09, 2.45, 4.83);
    b.box(0xffec96, x, -4.03, 0, 1.85, 2.06, 4.91, true);
    ellipse(x, -4.42, 2.49, 0.61, 0.61, 0.25, midnight);
    for (const s of sides)
      b.cable(v(x + s * 0.31, -4.42, 2.61), v(x + s * 0.52, -3.49, 2.61), 0.126, midnight);
  }
  for (const s of sides) {
    b.box(midnight, s * 3.67, -4.19, 0, 0.67, 2.59, 3.87);
    b.box(aqua, s * 3.78, -4.89, 0, 0.68, 0.67, 3.94, true);
  }
  return b.finish();
}

export function mothTransit(scene: T.Scene) {
  const mat = ink();
  const membranes = ink();
  membranes.side = T.DoubleSide;
  const length = routeLength();
  // Distant couriers cross above the mandatory jump envelope. The lower pair
  // stays to the sides of the flight, in the void between launch and landing.
  const service = [
    [179, -30, 3.5, 0.78, 1.11, 0.28],
    [213, 32, 2.9, 0.87, 1.25, -0.23],
    [316, -1, 21, 0.84, 4.51, -0.1],
    [423, 0, 19, 0.91, 5.96, 0.5],
    [570, 2, 23, 0.95, 5.64, -0.56],
    [749, -3, 20.16, 1, 5.3, 0.51],
    [810, 4, 18.14, 0.85, 5.5, -0.12],
    [1097, 1, 18.4, 1, 5.28, -0.45],
    [1199, -2, 17.48, 0.78, 6, 0.08],
  ].map(([d, lane, height, size, travel, yaw]) => {
    const t = d / length,
      p = curve.getPointAt(t),
      f = curve.getTangentAt(t);
    return {
      frame: pose(p.x - lane * f.z, laneHeight(t) + height, p.z + lane * f.x, Math.atan2(-f.x, -f.z)),
      scale: v(size, size, size),
      yaw,
      travel,
    };
  });
  const taxis = movingFleet(scene, mat, airTaxi(), "Night taxis", service.length);
  const right = wing();
  const wings = [
    movingFleet(scene, membranes, right, "Starboard sails", service.length),
    movingFleet(scene, membranes, right.clone().scale(-1, 1, 1), "Port sails", service.length),
  ];
  const angle = new T.Matrix4();
  return (time: number) => {
    for (let i = 0; i < service.length; i++) {
      const { frame, yaw, scale, travel } = service[i];
      const phase = time * 1.21 + i * 3.32;
      const body = taxis.poses[i];
      body.makeRotationY(yaw + 0.18 * Math.cos(phase * 0.48));
      body.multiply(angle.makeRotationZ(0.13 * Math.sin(phase * 0.44))).scale(scale);
      body.setPosition(
        travel * Math.sin(phase * 0.53),
        0.83 * Math.sin(phase),
        1.95 * Math.cos(phase * 0.47),
      );
      body.premultiply(frame);
      const flap = 0.24 + 0.34 * Math.sin(phase * 3.16);
      for (let j = 0; j < 2; j++) {
        const wing = wings[j].poses[i];
        wing.makeRotationZ((j ? -1 : 1) * (flap - 0.24));
        wing.setPosition(j ? -1.29 : 1.29, 0.12, 0).premultiply(body);
      }
    }
  };
}

export const flightInk = [0xff5065, 0x30fff3, 0xffbd46, 0xb880ff, 0x669fff, 0xff4066];
// Original rooftop poster family, printed onto the existing marquee atlas.
export function skyPoster(i: number, tall: boolean) {
  const el = document.createElement("canvas");
  el.width = tall ? 192 : 768;
  el.height = tall ? 768 : 220;
  const c = el.getContext("2d")!,
    w = el.width,
    h = el.height;
  const color = "#" + new T.Color(flightInk[i]).getHexString();
  const ink = "#11132e",
    paper = "#fff6d4";
  const text = ["夜行便", "空の駅", "航空便", "夜間飛行", "雲の上", "急行"][i];
  const label = ["NIGHT FLYER", "SKY TAXI", "AIR MAIL", "MIDNIGHT", "CLOUD NINE", "EXPRESS"][i];
  const rect = (x: number, y: number, w: number, h: number, c0: string) => {
    c.fillStyle = c0;
    c.fillRect(x, y, w, h);
  };
  rect(0, 0, w, h, ink);
  rect(4, 4, w - 8, h - 8, color);
  rect(10, 10, w - 20, h - 20, ink);
  rect(16, 16, 160, 160, color);
  c.save();
  c.translate(96, 95);
  for (const s of sides) {
    c.save();
    c.scale(s, 1);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(64, -48);
    c.lineTo(47, 2);
    c.lineTo(32, 35);
    c.lineTo(17, 32);
    c.fillStyle = ink;
    c.fill();
    c.beginPath();
    c.arc(34, -14, 11, 0, 2 * Math.PI);
    c.fillStyle = paper;
    c.fill();
    c.beginPath();
    c.arc(34, -14, 6, 0, 2 * Math.PI);
    c.fillStyle = ink;
    c.fill();
    c.restore();
  }
  rect(-6, -17, 12, 49, ink);
  c.restore();
  c.fillStyle = paper;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = '900 133px "Yu Gothic",sans-serif';
  c.shadowColor = color;
  c.shadowBlur = 14;
  if (tall)
    for (let j = 0; j < text.length; j++)
      c.fillText(text[j], w * 0.5, 192 + ((j + 0.5) * 466) / text.length, 156);
  else c.fillText(text, 452, 94, 506);
  c.shadowBlur = 0;
  rect(17, h - 47, w - 34, 31, color);
  c.fillStyle = ink;
  c.font = 'italic 900 31px "Barlow Condensed",sans-serif';
  c.fillText(label, w * 0.5, h - 30, w - 48);
  if (!tall) for (let j = 0; j < 5; j++) rect(707, 19 + j * 32, 31, 23, color);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
