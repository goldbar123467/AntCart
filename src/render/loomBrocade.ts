import * as T from "three";
import { bakeStatic } from "./alleyBatches";
import { at, roll, sides, tau, type Frame } from "./iceCarvers";
import { Rig, ink, lapis, red, rose, gold, white, sea, butter, poppy, violet, privateer } from "./loomDragon";

const palettes = [
  ["#d41238", "#ffbd14", "#fded98", "#ff6519"],
  ["#171755", "#18d7c5", "#ffe896", "#125de4"],
  ["#ffba14", "#e6004c", "#fffcac", "#ff7114"],
  ["#142ecc", "#ff6334", "#fffdc9", "#0fbfaa"],
];
function woodcut(i: number) {
  const [ground, dye, light, accent] = palettes[i],
    ink = "#201037";
  const el = document.createElement("canvas");
  el.width = 464;
  el.height = 736;
  const c = el.getContext("2d")!;
  function path(col: string, p: string) {
    c.fillStyle = col;
    c.fill(new Path2D(p));
  }
  function rect(col: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function disc(col: string, x: number, y: number, r: number, ry = r) {
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, tau);
    c.fillStyle = col;
    c.fill();
  }
  rect(ink, 0, 0, 464, 736);
  rect(ground, 11, 12, 442, 712);
  rect(accent, 27, 17, 409, 704);
  rect(ground, 37, 18, 389, 703);
  rect(ink, 11, 618, 442, 48);
  rect(dye, 11, 665, 442, 15);
  rect(ink, 11, 18, 442, 19);
  for (let j = 0; j < 11; j++) {
    c.save();
    c.translate(34 + j * 40, 642);
    path(i % 2 ? accent : light, "M-15 15 L5 -15 H15 L-5 15Z");
    c.restore();
  }
  for (let j = 0; j < 18; j++) {
    c.save();
    c.translate(232, 281);
    c.rotate((tau * j) / 18);
    path(accent, "M0 0 L-6 -197 L34 -167Z");
    c.restore();
  }
  disc(ink, 232, 281, 168);
  disc(dye, 232, 281, 161);
  disc(light, 232, 281, 150);
  if (i === 0) {
    // Skull mark. The crossbones are weave shuttles and six legs.
    for (const side of sides) {
      c.save();
      c.translate(232, 0);
      c.scale(side, 1);
      path(
        ink,
        "M40 271 L161 162 L213 155 L184 203 L73 294Z M44 316 L162 374 L197 426 L143 405 L25 343Z M103 270 L186 270 L218 291 L186 302 L89 294Z",
      );
      path(dye, "M133 201 L191 171 L171 193Z M142 379 L152 378 L177 405Z");
      path(ink, "M25 221 L41 136 L92 97 L105 114 L60 149 L42 219Z");
      disc(ink, 88, 105, 22);
      disc(ground, 84, 100, 11);
      c.restore();
    }
    path(
      ink,
      "M92 225 L130 167 L241 159 L330 175 L372 231 L351 328 L307 354 L301 405 L163 405 L158 352 L109 329Z",
    );
    path(ground, "M104 227 L129 185 L235 169 L328 182 L353 229 L226 204Z");
    path(
      light,
      "M121 240 L213 272 Q206 321 161 312 Q136 304 121 240Z M346 239 L251 269 Q254 319 294 313 Q336 302 346 239Z",
    );
    for (let j = 0; j < 4; j++) rect(light, 174 + 31 * j, 348, 22, 41);
  } else if (i === 1) {
    path(
      ink,
      "M40 348 L87 217 L134 143 L232 128 L306 155 L370 215 L393 306 L356 367 L293 422 L178 414 L111 380Z",
    );
    disc(light, 221, 259, 102);
    disc(ink, 269, 224, 82);
    path(dye, "M292 146 L304 196 L351 202 L307 217 L286 276 L273 224 L239 212 L279 195Z");
    for (let j = 0; j < 3; j++) {
      c.save();
      c.translate(95 + j * 11, 304 + j * 26);
      path(j === 1 ? accent : dye, "M0 0 L96 14 L193 1 L246 4 L147 21 L96 26Z");
      c.restore();
    }
  } else if (i === 2) {
    path(
      ink,
      "M15 74 L205 175 L230 231 L262 174 L447 81 L390 251 L341 303 L410 361 L381 446 L274 412 L230 356 L181 418 L95 438 L64 351 L114 302 L64 222Z",
    );
    for (const k of sides) {
      c.save();
      c.translate(232, 0);
      c.scale(k, 1);
      path(dye, "M29 223 L171 123 L142 249 L36 303Z M46 330 L80 306 L144 368 L132 411 L63 388Z");
      path(light, "M65 217 L148 163 L113 249 L56 267Z M70 333 L119 387 L81 371Z");
      disc(ink, 92, 222, 24);
      disc(accent, 92, 220, 11);
      path(ink, "M-9 259 L9 133 L38 74 L29 172 L12 230 L10 365 L-8 356Z");
      c.restore();
    }
  } else {
    path(ink, "M46 279 L227 76 L419 274 L233 486Z");
    path(accent, "M73 275 L227 101 L390 275 L230 453Z");
    path(ink, "M113 273 L227 141 L350 276 L230 410Z");
    path(light, "M118 272 L262 173 L224 253 L344 278 L191 377 L226 292Z");
  }
  c.textAlign = "center";
  c.font = 'italic 900 89px Impact, "Arial Black", sans-serif';
  c.fillStyle = ink;
  c.fillText(["RIOT", "LUNA", "MOTH", "JOLT"][i], 234, 575, 348);
  c.fillStyle = light;
  c.fillText(["RIOT", "LUNA", "MOTH", "JOLT"][i], 230, 566, 348);
  rect(light, 11, 602, 443, 7);
  for (let j = 0; j < 12; j++) rect(ink, 19 + 37 * j, 684, 16, 31);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map, toneMapped: false });
}

export class Prints {
  private materials = palettes.map((_, i) => woodcut(i));
  private parts: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];
  add(m: Frame, w: number, h: number, index: number) {
    const g = new T.PlaneGeometry(w, h, 7, 12);
    const p = g.getAttribute("position");
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j) / w,
        y = 0.5 - p.getY(j) / h;
      p.setZ(j, (Math.cos(x * 9) * 0.045 + Math.sin(y * 9 + x) * 0.064) * y * w);
      p.setY(j, p.getY(j) + w * 0.56 * Math.abs(x) * y ** 11);
    }
    const part = new T.Mesh(g, this.materials[index]);
    part.applyMatrix4(m);
    part.updateMatrixWorld(true);
    this.parts.push(part);
  }
  install(scene: T.Scene) {
    bakeStatic(scene, this.parts, "Pirate standards");
  }
}

// These fine stripes wrap the thread without any hidden top or bottom caps.
const stripe = new T.CylinderGeometry(1, 1, 1, 20, 1, true);
export function spool(b: Rig, m: Frame, c: number, r: number, h: number) {
  b.drum(m, ink, 0, 0, 0, 0.97 * r, h);
  b.drum(m, c, 0, 0, 0, 0.992 * r, h * 0.96, true);
  const group = at(m, 0, 0, r * 0.967);
  for (let j = 0; j < 9; j++) {
    const y = (j - 4) * h * 0.094;
    b.shape(m, stripe, j % 3 === 0 ? ink : j % 3 === 1 ? butter : rose, 0, y, 0, r, h * 0.021, r, true);
  }
  b.bar(group, white, -r * 0.16, 0, 0.05 * r, r * 0.085, h * 0.73, 0.16 * r);
  for (const k of sides) {
    b.drum(m, ink, 0, k * h * 0.49, 0, r * 1.25, h * 0.134);
    b.drum(m, gold, 0, k * h * 0.49, 0, r * 1.26, h * 0.067, true);
    b.drum(m, ink, 0, k * h * 0.58, 0, r * 0.37, h * 0.18);
    b.drum(m, butter, 0, k * h * 0.64, 0, r * 0.38, h * 0.04, true);
  }
}
export function shuttle() {
  const b = new Rig(),
    m = new T.Matrix4();
  b.cut(m, ink, 0.17, [-8, 0, -4, 2, 4, 2, 8, 0, 4, -2, -4, -2]);
  b.cut(m, gold, 0.29, [-7, 0, -4, 1.58, 4, 1.58, 7, 0, 4, -1.54, -4, -1.54]);
  b.cut(m, butter, 0.34, [-6, 0.21, -3.82, 1.29, 3.82, 1.29, 6, 0.21]);
  b.bar(m, ink, 0, 0.41, 0, 9, 1.49, 4.23);
  b.bar(m, red, 0, 0.51, 0.58, 8.81, 1.11, 3.55);
  privateer(b, at(m, 0, 1.36, 2.46), red);
  b.bar(m, ink, 0, 1.41, 3.07, 8.12, 0.72, 0.74);
  b.bar(m, butter, 0, 1.49, 3.52, 7.99, 0.41, 0.17);
  return b.finish();
}
export function loom(b: Rig, prints: Prints, m: Frame, style: number) {
  const dye = [red, lapis, sea, poppy][style];
  for (const side of sides) {
    const leg = roll(at(m, side * 13.6, 14, 0), side * 0.075);
    b.bar(leg, ink, 0, 0, 0, 4.21, 35.1, 9.8);
    b.bar(leg, dye, 0, 0, 0.51, 3.54, 34.67, 9.81);
    b.bar(leg, gold, -0.81, 0, 5.51, 0.31, 32.31, 0.23);
    for (let k = 0; k < 6; k++) b.bar(leg, ink, 0, -12.46 + k * 4.41, 5.52, 1.55, 0.62, 0.26);
    b.pin(leg, 0, 12, 5.62, 2.11);
    b.pin(leg, 0, -10.41, 5.62, 1.23);
    const rolls = at(m, side * 18.7, 4, 2);
    spool(b, roll(rolls, side * 0.16), side === 1 ? red : lapis, 2.97, 12.28);
    b.beam(m, butter, [side * 18, 10, 3], [side * 11, 24.77, 2], 0.36);
  }
  b.bar(m, ink, 0, 11, 0, 25, 31, 1.09);
  b.bar(m, violet, 0, 11, 0.66, 24.51, 30.61, 0.71);
  for (let j = 0; j < 32; j++) {
    const x = (j - 15.5) * 0.77;
    b.bar(m, [rose, dye, gold, white, dye, red][j % 6], x, 12, 1.46, 0.49, 27.66, 0.41);
  }
  for (const y of [0, 26]) {
    b.bar(m, ink, 0, y, 2.3, 35.32, 4.23, 8.03);
    b.bar(m, dye, 0, y, 2.87, 34.64, 3.47, 8.11);
    b.bar(m, butter, 0, y + 0.81, 6.96, 34.48, 0.47, 0.29);
    for (const k of sides) b.pin(m, k * 13.64, y, 7.04, 1.37);
  }
  prints.add(at(m, 0, 4, 3.61), 17.35, 16.61, style);
  b.bar(m, ink, 0, 12, 4.12, 26.41, 1.31, 5.41);
  b.bar(m, gold, 0, 12.07, 7, 26.36, 0.71, 0.72);
  for (let j = 0; j < 20; j++) b.bar(m, ink, (j - 9.5) * 1.25, 11.44, 7, 0.43, 1.08, 0.36);
  return at(m, 0, 13.31, 6.42);
}
