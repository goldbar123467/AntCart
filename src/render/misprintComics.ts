import * as T from "three";
import { bakeStatic } from "./alleyBatches";
import { mulberry32 } from "../game/random";

type C = CanvasRenderingContext2D;
const ink = "#241244",
  cream = "#fff2c6",
  gold = "#ffd71a",
  magenta = "#ff1c74",
  blue = "#05cddb";
const tau = Math.PI * 2;
function paper(w: number, h: number, paint: (c: C) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  paint(el.getContext("2d")!);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function disk(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function word(c: C, x: number, y: number, size: number, label: string, width: number, col: string) {
  c.fillStyle = col;
  c.strokeStyle = ink;
  c.lineJoin = "round";
  c.lineWidth = size * 0.131;
  c.font = "italic 1000 " + size + 'px "Barlow Condensed", Impact, sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.strokeText(label, x, y, width);
  c.fillText(label, x, y, width);
}
function fill(c: C, path: string, color: string, edge = 0) {
  const p = new Path2D(path);
  c.fillStyle = color;
  c.fill(p);
  if (edge) {
    c.lineWidth = edge;
    c.strokeStyle = ink;
    c.stroke(p);
  }
}

/** Two ink plates share the same drawing. One print has deliberately
 * slipped a few pixels out of register on the yellow and cyan channels. */
function hero(c: C, warm: boolean) {
  const bright = warm ? magenta : blue,
    fillInk = warm ? "#ff5550" : "#2670ef";
  c.save();
  c.translate(298, 388);
  c.scale(1.28, 1.28);
  c.rotate(warm ? -0.24 : 0.14);
  c.lineJoin = "round";
  c.lineCap = "round";
  // Stretched scarf and speed streaks.
  fill(
    c,
    "M-54 55 L-227 -39 L-190 10 L-280 4 L-90 75 L-240 91 L-171 118 L-268 141 Q-119 196 -15 138 Z",
    bright,
    11,
  );
  fill(c, "M-220 134 Q-130 130 -57 89 L-109 135 Z", gold);
  fill(c, "M-132 199 Q-122 88 15 76 Q88 67 148 230 L-114 256Z", ink, 12);
  fill(c, "M-122 108 L8 141 L87 101 L57 169 L-29 199 Z", bright, 11);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    c.strokeStyle = ink;
    c.lineWidth = 15;
    c.beginPath();
    c.moveTo(47, -75);
    c.quadraticCurveTo(53, -170, 128, -196);
    c.stroke();
    disk(c, 130, -199, 24, ink);
    disk(c, 130, -203, 15, bright);
    disk(c, 137, -208, 6, cream);
    c.restore();
  }
  const head =
    "M-148 -35 C-136 -130 -70 -142 2 -123 C74 -142 142 -97 155 -30 Q176 61 85 100 Q15 143 -75 103 Q-171 77 -148 -35Z";
  c.save();
  c.translate(12, 9);
  fill(c, head, bright, 18);
  c.restore();
  fill(c, head, ink, 9);
  fill(c, "M-146 -29 Q-110 -158 6 -114 Q94 -141 145 -44 Q19 -77 -146 -29 Z", fillInk);
  fill(c, "M-110 -84 Q-64 -126 -31 -110 L-70 -89 Z", cream);
  // Headband and two angular eyes. Whites are cut out of the ink plate.
  fill(c, "M-151 -30 Q-9 -86 145 -42 L149 -14 Q-7 -45 -152 3 Z", bright, 6);
  for (let i = 0; i < 3; i++) fill(c, "M" + (i * 18 - 14) + " -60 l12 0 l-14 29 l-12 0Z", cream);
  c.save();
  c.translate(8, 0);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    fill(
      c,
      warm
        ? "M18 38 L116 -5 Q121 68 62 72 Q31 68 18 38 Z"
        : "M19 14 Q61 -16 108 12 Q101 82 47 77 Q10 76 19 14Z",
      cream,
    );
    disk(c, 58, 43, 22, ink);
    disk(c, 54, 41, 13, warm ? gold : blue);
    disk(c, 61, 36, 7, "#fff");
    c.restore();
  }
  fill(c, "M-27 85 Q8 93 43 77 Q22 106 -12 100Z", cream);
  c.restore();
  for (let j = 0; j < 3; j++) {
    c.rotate(0.031);
    fill(c, "M-159 -9 L-262 27 L-140 8Z", j === 0 ? cream : bright);
  }
  c.restore();
}

function coverArt(c: C, id: number) {
  c.save();
  c.translate(289, 357);
  c.rotate(-0.29);
  c.lineCap = "round";
  c.lineJoin = "round";
  if (id === 2) {
    // A giant carp swallows the rising sun.
    disk(c, -78, -91, 159, ink);
    disk(c, -78, -91, 146, gold);
    fill(c, "M127 49 Q159 2 217 8 L330 -78 L301 36 L325 112 L139 103Z", blue, 15);
    fill(
      c,
      "M-232 -42 Q-35 -211 200 52 Q114 134 17 131 L-32 197 L-72 151 Q-141 185 -227 101 L-201 40Z",
      cream,
      17,
    );
    fill(c, "M-212 -20 Q-71 -121 153 32 Q104 55 50 29 Q27 63 -9 38 Q-54 91 -113 68 L-217 37Z", "#ff5532");
    fill(
      c,
      "M-48 -59 Q-2 57 -60 140 M0 -33 Q36 36 1 62 M36 -15 Q70 29 35 66 M83 -9 Q123 44 75 58",
      cream,
      10,
    );
    disk(c, -133, 8, 46, ink);
    disk(c, -133, 8, 29, blue);
    disk(c, -142, 0, 14, cream);
    fill(c, "M-314 4 Q-176 116 -51 92 Q-156 141 -314 42 Z", gold, 8);
  } else if (id === 3) {
    // The escaped bottle of squid ink.
    for (let j = -2; j <= 2; j++) {
      c.save();
      c.translate(j * 72, 18);
      c.rotate(-j * 0.38);
      fill(c, "M-31 -16 Q-75 66 -117 85 Q-191 60 -150 40 Q-191 29 -198 60 C-198 180 -32 173 43 -18Z", ink, 8);
      disk(c, -77, 103, 14, magenta);
      disk(c, -44, 81, 11, magenta);
      c.restore();
    }
    fill(c, "M-176 92 Q-155 -175 0 -253 Q169 -131 182 63 L23 119Z", ink, 13);
    fill(c, "M-122 -55 Q-97 -119 -31 -164 L-74 -74Z", blue);
    for (const a of [-1, 1]) {
      c.save();
      c.scale(a, 1);
      fill(c, "M2 7 L143 -79 Q147 66 61 63Q12 57 2 7Z", cream, 11);
      disk(c, 56, 16, 26, ink);
      disk(c, 50, 12, 13, gold);
      c.restore();
    }
  } else {
    // A rear tire breaking out of its panel.
    fill(c, "M322 -239 L240 -34 L282 -62 L161 69 L37 52 L-78 -71 L352 -328 L245 -131Z", magenta, 21);
    fill(c, "M298 -191 L143 -43 L217 -62 L85 49 L6 -59 Z", gold);
    disk(c, -51, 7, 190, ink);
    disk(c, -51, 7, 139, cream);
    disk(c, -51, 7, 126, ink);
    c.translate(-51, 7);
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      fill(c, "M11 -13 L113 -34 L87 11 L23 16Z M139 8 L178 -12 L171 8 L139 29Z", gold);
    }
    disk(c, 0, 0, 48, ink);
    disk(c, 0, 0, 32, magenta);
  }
  c.restore();
}
function issue(id: number) {
  const warm = id === 0;
  const label = ["ZAP!", "INK!", "KOI", "SQUID", "BURN!"][id];
  return paper(432, 576, (c) => {
    c.scale(0.75, 0.75);
    const random = mulberry32(350);
    const base = [gold, blue, magenta, "#614bcc", blue][id];
    c.fillStyle = cream;
    c.fillRect(0, 0, 576, 768);
    c.fillStyle = ink;
    c.fillRect(11, 12, 554, 744);
    c.save();
    c.beginPath();
    c.rect(22, 22, 532, 647);
    c.clip();
    c.fillStyle = base;
    c.fillRect(0, 0, 576, 768);
    for (let k = 0; k < 40; k++)
      for (let j = 0; j < 48; j++) {
        disk(c, k * 15 + (j % 2) * 7, j * 15, Math.min(6, j * 0.18), warm ? "#eb673c" : "#166cd1");
      }
    for (let j = 0; j < 82; j++) {
      c.save();
      c.translate(336, 400);
      c.rotate((j * tau) / 82);
      c.fillStyle = j % 5 ? cream : ink;
      c.beginPath();
      c.moveTo(94 + random() * 201, 0);
      c.lineTo(617, 0);
      c.lineTo(620, random() * 24);
      c.fill();
      c.restore();
    }
    if (id < 2) hero(c, warm);
    else coverArt(c, id);
    c.save();
    c.translate(297, 566);
    c.rotate(-0.17);
    word(c, 6, 14, 187, label, 461, magenta);
    word(c, 0, 0, 187, label, 461, warm ? cream : gold);
    c.restore();
    c.fillStyle = ink;
    c.fillRect(24, 23, 197, 57);
    c.fillStyle = cream;
    c.font = '900 41px "Barlow Condensed",sans-serif';
    c.fillText("VOL. 0" + (id + 1), 38, 66);
    c.restore();
    c.fillStyle = cream;
    c.font = 'italic 1000 53px "Barlow Condensed",sans-serif';
    c.fillText("PULP ANT", 29, 731, 272);
    for (let j = 0; j < 27; j++) c.fillRect(319 + j * 8, 687, j % 2 ? 6 : 3, 48);
  });
}
function strip() {
  return paper(768, 274, (c) => {
    c.fillStyle = cream;
    c.fillRect(0, 0, 768, 274);
    for (let j = 0; j < 3; j++) {
      c.fillStyle = ink;
      c.fillRect(252 * j + 7, 7, 248, 260);
      c.save();
      c.translate(252 * j + 14, 14);
      c.beginPath();
      c.rect(0, 0, 234, 246);
      c.clip();
      c.fillStyle = j === 1 ? gold : magenta;
      c.fillRect(0, 0, 240, 254);
      if (j === 1) {
        c.translate(105, 124);
        c.rotate(-0.21);
        for (let i = 0; i < 10; i++) {
          c.rotate(tau * 0.1);
          fill(c, "M14 0 L202 -44 L160 13 Z", cream);
        }
        word(c, 0, 0, 166, "!!", 135, magenta);
      } else {
        if (j === 0) {
          c.translate(-190, -186);
          c.scale(1.11, 1.11);
        } else {
          c.translate(-12, -42);
          c.scale(0.48, 0.48);
        }
        hero(c, j === 0);
      }
      c.restore();
    }
  });
}
function scrap() {
  return paper(256, 312, (c) => {
    const clip = new Path2D("M0 0 L256 0 256 258 206 247 158 296 123 275 55 312 21 282 0 284 Z");
    c.clip(clip);
    c.fillStyle = cream;
    c.fillRect(0, 0, 256, 312);
    c.fillStyle = ink;
    c.fillRect(12, 12, 232, 126);
    c.fillRect(11, 148, 147, 154);
    c.fillStyle = magenta;
    c.fillRect(19, 19, 217, 112);
    c.fillStyle = gold;
    c.fillRect(19, 156, 129, 148);
    c.save();
    c.beginPath();
    c.rect(19, 19, 217, 112);
    c.clip();
    c.translate(-52, -118);
    c.scale(0.59, 0.59);
    hero(c, true);
    c.restore();
    word(c, 81, 226, 98, "!!", 116, cream);
    c.fillStyle = ink;
    for (let j = 0; j < 11; j++) c.fillRect(167, 151 + j * 11, 65 - (j % 3) * 8, 6);
  });
}

export class Comics {
  readonly issues = [0, 1, 2, 3, 4].map(issue);
  readonly strip = strip();
  readonly scrap = scrap();
  private panels: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = [];
  private quad = new T.PlaneGeometry();
  private mats = new Map<T.Texture, T.MeshBasicMaterial>();
  add(m: T.Matrix4, map: T.Texture, x: number, y: number, z: number, w: number, h: number) {
    let mat = this.mats.get(map);
    if (!mat) {
      mat = new T.MeshBasicMaterial({ map, alphaTest: 0.49, toneMapped: false });
      this.mats.set(map, mat);
    }
    const face = new T.Mesh(this.quad, mat);
    face.applyMatrix4(new T.Matrix4().makeScale(w, h, 1).setPosition(x, y, z).premultiply(m));
    face.updateMatrixWorld();
    this.panels.push(face);
  }
  install(scene: T.Scene) {
    bakeStatic(scene, this.panels, "Pulp Ant issues");
  }
}
