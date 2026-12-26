import * as T from "three";
import { mulberry32 } from "../game/random";
import { bakeStatic } from "./alleyBatches";

function print(size: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = el.height = size;
  const c = el.getContext("2d")!;
  c.scale(size / 768, size / 768);
  draw(c);
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
function disk(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fill();
}
function slice() {
  const rand = mulberry32(4791);
  return print(768, (c) => {
    c.translate(384, 384);
    disk(c, 0, 0, 382, "#142742");
    disk(c, 0, 0, 373, "#f77807");
    disk(c, 0, 0, 354, "#ffbf0d");
    for (let j = 0; j < 185; j++) {
      const a = rand() * Math.PI * 2,
        r = 336 + rand() * 31;
      disk(c, Math.cos(a) * r, Math.sin(a) * r, rand() * 3 + 1, j % 2 ? "#ffdb60" : "#e55709");
    }
    disk(c, 0, 0, 336, "#fff4b4");
    for (let i = 0; i < 11; i++) {
      const a = (i * Math.PI * 2) / 11;
      c.save();
      c.rotate(a);
      c.beginPath();
      c.moveTo(47, -8);
      c.lineTo(281, -75);
      c.bezierCurveTo(332, -89, 340, 74, 294, 75);
      c.lineTo(43, 9);
      c.quadraticCurveTo(24, 0, 47, -8);
      c.closePath();
      c.fillStyle = i % 2 ? "#ff9a08" : "#ff7906";
      c.fill();
      c.save();
      c.clip();
      for (let j = 0; j < 75; j++) {
        const x = 75 + rand() * 226;
        c.fillStyle = ["#ffd533", "#ffe780", "#ffbf0c", "#f2670a", "#ffb00d"][j % 5];
        c.beginPath();
        c.ellipse(
          x,
          x * (rand() - 0.5) * 0.51,
          6 + rand() * 24,
          2 + rand() * 4,
          0.45 * (rand() - 0.5),
          0,
          2 * Math.PI,
        );
        c.fill();
      }
      c.beginPath();
      c.moveTo(54, -4);
      c.lineTo(297, -77);
      c.lineTo(196, -39);
      c.fillStyle = "#fff0a0";
      c.fill();
      c.restore();
      if (i % 3 === 0) {
        c.fillStyle = "#fff0ab";
        c.beginPath();
        c.ellipse(102, 3, 28, 9, 0.07, 0, 2 * Math.PI);
        c.fill();
        c.strokeStyle = "#d55c00";
        c.lineWidth = 3;
        c.stroke();
      }
      c.strokeStyle = "#fff9bc";
      c.lineWidth = 8;
      c.beginPath();
      c.arc(0, 0, 297, -0.13, 0.05);
      c.stroke();
      c.restore();
    }
    disk(c, 0, 0, 28, "#ffdc70");
  });
}

function logo() {
  return print(512, (c) => {
    c.translate(384, 384);
    disk(c, 0, 0, 380, "#0f2a4e");
    disk(c, 0, 0, 355, "#fff9d6");
    disk(c, 0, 0, 332, "#fa4b17");
    c.rotate(-0.125);
    for (let j = 0; j < 48; j++) {
      c.rotate(Math.PI / 24);
      c.fillStyle = j % 3 ? "#ff9650" : "#ffbe28";
      c.fillRect(297, -4, 28, 8);
    }
    c.fillStyle = "#112548";
    c.fillRect(-352, -118, 704, 242);
    c.fillStyle = "#ffe13a";
    c.fillRect(-353, -127, 706, 10);
    c.fillRect(-353, 123, 706, 10);
    c.font = 'italic 900 244px "Barlow Condensed",sans-serif';
    c.fillStyle = "#fff9d2";
    c.textAlign = "center";
    c.fillText("YUZU", -5, 80, 661);
    c.font = 'italic 900 78px "Barlow Condensed",sans-serif';
    c.fillText("CIDER", 0, 227, 383);
    c.font = '900 102px "Yu Gothic",sans-serif';
    c.fillText("柚 子", 0, -158, 343);
  });
}
export class PortPrints {
  readonly fruit = slice();
  readonly stamp = logo();
  private panels: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = [];
  private quad = new T.PlaneGeometry();
  private mats = new Map<T.Texture, T.MeshBasicMaterial>();
  add(m: T.Matrix4, x: number, y: number, z: number, diameter: number, map = this.stamp) {
    let mat = this.mats.get(map);
    if (!mat) {
      mat = new T.MeshBasicMaterial({ map, alphaTest: 0.55, toneMapped: false });
      this.mats.set(map, mat);
    }
    const face = new T.Mesh(this.quad, mat);
    face.applyMatrix4(new T.Matrix4().makeScale(diameter, diameter, 1).setPosition(x, y, z).premultiply(m));
    face.updateMatrixWorld();
    this.panels.push(face);
  }
  install(scene: T.Scene) {
    bakeStatic(scene, this.panels, "Yuzu crate stamps");
  }
}
