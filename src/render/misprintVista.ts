import * as T from "three";
import { mulberry32 } from "../game/random";

function halftoneSky() {
  const el = document.createElement("canvas");
  el.width = 2048;
  el.height = 1024;
  const c = el.getContext("2d")!;
  const bg = c.createLinearGradient(0, 285, 0, 532);
  bg.addColorStop(0, "#0167be");
  bg.addColorStop(0.49, "#0ecbd7");
  bg.addColorStop(0.9, "#88f2d7");
  bg.addColorStop(1, "#ffefa5");
  c.fillStyle = bg;
  c.fillRect(0, 0, 2048, 1024);
  const rand = mulberry32(108);
  function dot(x: number, y: number, r: number, col: string) {
    c.beginPath();
    c.fillStyle = col;
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  // Side-by-side bands of halftone dots and diagonal cut paper.
  for (let j = 0; j < 18; j++)
    for (let i = 0; i < 256; i++) dot(8 * i + (j % 2) * 4, 325 + 7 * j, 3.2 - j * 0.18, "#1c6dba70");
  for (let i = 0; i < 95; i++) {
    const x = rand() * 2048,
      y = rand() * 170 + 330;
    for (const dx of [-2048, 0, 2048]) {
      const a = x + dx;
      c.fillStyle = "#fff5b873";
      c.beginPath();
      c.moveTo(a, y);
      c.lineTo(a + 83, y - 27);
      c.lineTo(a + 34, y - 9);
      c.fill();
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = i * 128 + rand() * 67,
      y = 430 + rand() * 73,
      r = 18 + rand() * 31;
    const lobes = Array.from({ length: 9 }, (_, j) => ({
      x: (j - 4) * 0.33 * r,
      y: rand() * 0.22 * r,
      r: (1 - Math.abs(j - 4) * 0.13) * r * (0.48 + rand() * 0.52),
    }));
    for (const dx of [-2048, 0, 2048])
      for (const [shift, col] of [
        [9, "#705cae"],
        [6, "#ff8b60"],
        [0, "#fff6cf"],
      ] as const) {
        for (const a of lobes) dot(x + a.x + dx, y + shift + a.y, a.r, col);
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x + dx - r * 2.25, y + shift + 0.26 * r);
        c.lineTo(x + dx + r * 2.52, y + shift - 0.18 * r);
        c.lineTo(x + dx + r * 0.37, y + 0.63 * r + shift);
        c.fill();
      }
  }
  const texture = new T.CanvasTexture(el);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.RepeatWrapping;
  return texture;
}
function registrationPaper() {
  const el = document.createElement("canvas");
  el.width = el.height = 768;
  const c = el.getContext("2d")!;
  c.fillStyle = "#fff3be";
  c.fillRect(0, 0, 768, 768);
  c.strokeStyle = "#9576bd";
  c.lineWidth = 4;
  c.strokeRect(2, 2, 764, 764);
  const inks = ["#f73383", "#07c1d9", "#ffce13", "#342351"];
  for (let j = 0; j < 4; j++) {
    c.fillStyle = inks[j];
    c.fillRect(533 + j * 49, 17, 45, 45);
    c.fillRect(17, 533 + j * 49, 45, 45);
  }
  for (const x of [43, 725])
    for (const y of [43, 725]) {
      c.beginPath();
      c.arc(x, y, 20, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "#382348";
      c.fillRect(x - 26, y - 2, 52, 4);
      c.fillRect(x - 2, y - 26, 4, 52);
    }
  c.fillStyle = "#ffc788";
  for (let j = 0; j < 28; j++)
    for (let k = 0; k < 28; k++) {
      const d = Math.hypot(j - 14, k - 14);
      if (d > 13) continue;
      c.beginPath();
      c.arc(116 + 19 * j, 116 + 19 * k, 2 + d * 0.49, 0, 2 * Math.PI);
      c.fill();
    }
  const texture = new T.CanvasTexture(el);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  texture.repeat.set(32, 32);
  return texture;
}

export function misprintVista(scene: T.Scene) {
  scene.background = new T.Color(0xffe7be);
  scene.fog = new T.Fog(0xffdfbf, 77, 377);
  const sky = new T.Mesh(
    new T.SphereGeometry(370, 60, 28),
    new T.MeshBasicMaterial({
      map: halftoneSky(),
      side: T.BackSide,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  sky.material.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <project_vertex>",
      "gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;",
    );
  };
  // A finite range keeps the camera-relative sky out of world-space sector culling.
  sky.geometry.setDrawRange(0, sky.geometry.index!.count);
  sky.frustumCulled = false;
  sky.renderOrder = -8;
  sky.name = "Screen tone sky";
  scene.add(sky);
  const floor = new T.Mesh(
    new T.PlaneGeometry(1638, 1638).rotateX(-Math.PI / 2).translate(0, -16, -140),
    new T.MeshBasicMaterial({
      map: registrationPaper(),
      toneMapped: false,
    }),
  );
  floor.name = "Proof sheet";
  scene.add(floor);
}
