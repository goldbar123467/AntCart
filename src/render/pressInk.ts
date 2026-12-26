import * as T from "three";
import { curve, laneHeight, routeLength } from "./course";
import {
  inkHalfWidth,
  inkStripLength,
  pressLane,
  stripStarts,
  type PrintRun,
} from "../game/simulation/printRun";

type Brush = CanvasRenderingContext2D;
const key = "#17122f",
  stock = "#fff4c9";
const colors = ["#05e3ff", "#ff237d", "#ffda18"];

function crosshair(c: Brush, x: number, y: number, radius: number) {
  c.save();
  c.translate(x, y);
  c.scale(radius, radius);
  c.fillStyle = stock;
  c.beginPath();
  c.arc(0, 0, 0.8, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = key;
  c.lineWidth = 0.105;
  c.beginPath();
  c.arc(0, 0, 0.69, 0, Math.PI * 2);
  c.moveTo(-1, 0);
  c.lineTo(1, 0);
  c.moveTo(0, -1);
  c.lineTo(0, 1);
  c.stroke();
  c.restore();
}

// Screen-printed guide rails and perforations from a continuous paper roll.
export function pressRoad(c: Brush, narrow: boolean, rand: () => number) {
  c.fillStyle = narrow ? "#796696" : "#464067";
  c.fillRect(0, 0, 1536, 3072);
  c.fillStyle = "#26204555";
  for (let i = 0; i < 540; i++) {
    c.fillRect(rand() * 1536, rand() * 3072, 0.8 + rand() * 3, 26 + rand() * 228);
  }
  for (let i = 0; i < 22; i++) {
    c.fillStyle = i % 3 === 2 ? "#f4e4ff08" : "#2d134711";
    c.fillRect(rand() * 1470, rand() * 3072, 38 + rand() * 205, 330 + rand() * 1102);
  }
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(1536, 0);
      c.scale(-1, 1);
    }
    c.fillStyle = key;
    c.fillRect(0, 0, 127, 3072);
    c.fillStyle = stock;
    c.fillRect(0, 0, 80, 3072);
    for (let y = 0; y < 3072; y += 96) {
      c.fillStyle = key;
      c.fillRect(18, y + 23, 43, 47);
      c.fillStyle = colors[(Math.floor(y / 384) + side) % 3];
      c.fillRect(88, y, 28, 90);
    }
    for (let y = 0; y < 3072; y += 768) {
      crosshair(c, 69, y + 96, 52);
      c.fillStyle = "#29223c55";
      for (let j = 0; j < 9; j++) {
        for (let i = 0; i < 32; i++) {
          c.beginPath();
          c.arc(139 + j * 22, y + i * 24 + 12 * (j % 2), 9 - j, 0, Math.PI * 2);
          c.fill();
        }
      }
      if (!narrow) {
        c.fillStyle = "#f8ecff9e";
        c.fillRect(487, y + 8, 7, 222);
        c.fillRect(487, y + 240, 7, 29);
        c.fillRect(487, y + 279, 7, 16);
      }
    }
    c.restore();
  }
  c.strokeStyle = "#efe1ce55";
  c.lineWidth = 6;
  c.setLineDash([20, 12]);
  c.beginPath();
  c.moveTo(0, 1536);
  c.lineTo(1536, 1536);
  if (narrow) {
    c.moveTo(768, 0);
    c.lineTo(768, 3072);
  }
  c.stroke();
}

export function pressBanner(c: Brush, cut = false) {
  c.fillStyle = key;
  c.fillRect(0, 0, 1536, 256);
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(1536, 256);
      c.scale(-1, -1);
    }
    for (let j = 0; j < 3; j++) {
      c.fillStyle = colors[j];
      c.fillRect(j * 512, 0, 510, 14);
    }
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 5; i++) {
        c.fillStyle = (i + j) % 2 === 0 ? stock : colors[Math.floor(j / 2)];
        c.fillRect(8 + 45 * i, 16 + 45 * j, 45, 45);
      }
    }
    crosshair(c, 120, 128, 78);
    c.restore();
  }
  c.font = 'italic 900 175px "Barlow Condensed", sans-serif';
  c.textAlign = "center";
  const words = cut ? "↖ FOLD   /   MAIN ↗" : "MISPRINT MILE";
  for (const [i, color] of [colors[1], colors[0], stock].entries()) {
    c.fillStyle = color;
    c.fillText(words, i === 0 ? 758 : i === 1 ? 778 : 768, i === 2 ? 187 : 194, 963);
  }
}

// Each strip has its own silhouette, crop marks, plate initial and count of
// white cuts. The letters preserve the reading order for color-blind players.
function swatches() {
  const el = document.createElement("canvas");
  el.width = 768;
  el.height = 1024;
  const c = el.getContext("2d")!;
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(i * 256, 0);
    c.fillStyle = key;
    c.beginPath();
    c.moveTo(5, 48);
    c.lineTo(129, 0);
    c.lineTo(251, 48);
    c.lineTo(251, 977);
    c.lineTo(130, 1024);
    c.lineTo(5, 978);
    c.fill();
    c.fillStyle = colors[i];
    c.fillRect(12, 51, 232, 920);
    for (let k = 0; k < 17; k++) {
      c.fillRect(12 + 14 * k, 12 + Math.abs(k - 8) * 5, 11, 48);
      c.fillRect(12 + 14 * k, 963, 11, 10 + ((k * 39) % 41));
    }
    c.fillStyle = key;
    for (const edge of [16, 220]) {
      for (let j = 0; j < 38; j++) c.fillRect(edge, 62 + j * 24, 19, 12);
    }
    for (let j = 0; j < 3; j++) {
      const y = 131 + j * 293;
      c.save();
      c.translate(128, y + 42);
      c.scale(1, 1.65);
      c.beginPath();
      c.arc(0, 0, 79, 0, Math.PI * 2);
      c.fillStyle = key;
      c.fill();
      c.font = 'italic 900 132px "Barlow Condensed", sans-serif';
      c.textAlign = "center";
      c.fillStyle = stock;
      c.fillText("CMY"[i], -5, 45);
      c.restore();
      c.fillStyle = stock;
      for (let k = 0; k <= i; k++) c.fillRect(48, y + 185 + 14 * k, 160, 9);
    }
    c.restore();
  }
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function stripMesh(lap: number) {
  const geo = new T.BufferGeometry(),
    xyz: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const steps = 24;
  for (let i = 0; i < 3; i++) {
    const lane = pressLane(lap, i);
    for (let k = 0; k <= steps; k++) {
      const f = k / steps,
        t = (stripStarts[i] + f * inkStripLength) / routeLength();
      const p = curve.getPointAt(t),
        tangent = curve.getTangentAt(t);
      const n = xyz.length / 3;
      for (const s of [-1, 1]) {
        const x = lane + s * inkHalfWidth;
        xyz.push(p.x - tangent.z * x, laneHeight(t, x) + 0.093, p.z + tangent.x * x);
        uv.push((i + (s < 0 ? 0.005 : 0.995)) / 3, f);
      }
      if (k < steps) index.push(n, n + 1, n + 3, n, n + 3, n + 2);
    }
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
}

// The press above the last strip prints the cover as the player collects
// each plate. Select one of eight pre-inked rows without a new GPU upload.
function proofSheet() {
  const el = document.createElement("canvas");
  el.width = el.height = 1024;
  const c = el.getContext("2d")!;
  for (let mask = 0; mask < 8; mask++) {
    c.save();
    c.translate(0, mask * 128);
    const blue = mask & 1 ? colors[0] : "#66658a";
    const magenta = mask & 2 ? colors[1] : "#565575";
    const yellow = mask & 4 ? colors[2] : "#8886a7";
    c.fillStyle = key;
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = blue;
    c.fillRect(4, 5, 1016, 118);
    c.fillStyle = key;
    c.fillRect(9, 9, 1006, 110);
    for (const flip of [false, true]) {
      c.save();
      if (flip) {
        c.translate(1024, 0);
        c.scale(-1, 1);
      }
      c.fillStyle = magenta;
      c.beginPath();
      c.moveTo(10, 10);
      c.lineTo(331, 10);
      c.lineTo(276, 110);
      c.lineTo(10, 110);
      c.fill();
      c.fillStyle = key;
      for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 6; j++) {
          c.beginPath();
          c.arc(24 + i * 18, 18 + j * 16, 7 - i * 0.7, 0, Math.PI * 2);
          c.fill();
        }
      }
      // A single slashed eyelid with two opposing register errors.
      for (let i = 0; i < 3; i++) {
        c.fillStyle = i === 0 ? blue : i === 1 ? key : stock;
        c.beginPath();
        c.moveTo(46 + i * 26, 11 + i * 10);
        c.lineTo(295 - i * 24, 69 + i * 5);
        c.lineTo(268 - i * 10, 107 - i * 6);
        c.lineTo(142 + i * 6, 97 - i * 8);
        c.fill();
      }
      c.fillStyle = key;
      c.beginPath();
      c.ellipse(207, 75, 35, 28, 0.23, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = yellow;
      c.beginPath();
      c.ellipse(210, 75, 22, 18, 0.23, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = key;
      c.fillRect(209, 53, 9, 41);
      c.fillStyle = stock;
      c.fillRect(197, 62, 9, 10);
      c.fillStyle = key;
      c.beginPath();
      c.moveTo(51, 9);
      c.lineTo(311, 45);
      c.lineTo(273, 78);
      c.fill();
      c.restore();
    }
    c.textAlign = "center";
    c.font = 'italic 900 76px "Barlow Condensed",sans-serif';
    const words = mask === 7 ? "FULL BLEED!!" : mask === 0 ? "INK RUN" : "KEEP ROLLING";
    c.fillStyle = magenta;
    c.fillText(words, 506, 91, 357);
    c.fillStyle = blue;
    c.fillText(words, 519, 91, 357);
    c.fillStyle = mask === 7 ? yellow : stock;
    c.fillText(words, 512, 86, 357);
    for (const [i, col] of [blue, magenta, yellow].entries()) {
      c.fillStyle = col;
      c.fillRect(345 + 113 * i, 98, 106, 10);
    }
    c.restore();
  }
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.repeat.y = 1 / 8;
  tex.offset.y = 7 / 8;
  return tex;
}

export function installPress(scene: T.Scene, run: PrintRun) {
  const proof = proofSheet();
  const sign = new T.Mesh(
    new T.PlaneGeometry(28.2, 5),
    new T.MeshBasicMaterial({ map: proof, toneMapped: false }),
  );
  sign.name = "The last pass";
  const t = 236 / routeLength();
  const p = curve.getPointAt(t),
    n = curve.getTangentAt(t);
  sign.position.set(p.x, laneHeight(t, 0) + 11.2, p.z);
  sign.rotation.y = Math.atan2(-n.x, -n.z);
  scene.add(sign);
  const material = new T.MeshBasicMaterial({
    map: swatches(),
    side: T.DoubleSide,
    toneMapped: false,
    alphaTest: 0.51,
  });
  const strips = [0, 1, 2].map((lap) => {
    const mesh = new T.Mesh(stripMesh(lap), material);
    mesh.name = "Process ink, lap " + (lap + 1);
    mesh.visible = lap === 0;
    scene.add(mesh);
    return mesh;
  });
  return (_t: number, _lap: number, d: number) => {
    // Prepare the next sheet just before the stripe comes into sight.
    proof.offset.y = (7 - run.mask) / 8;
    const show = (run.lap + Number(run.metres > routeLength() - 90)) % 3;
    for (let i = 0; i < 3; i++) strips[i].visible = show === i && (d < 240 || d > routeLength() - 90);
  };
}
