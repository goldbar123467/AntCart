import * as T from "three";
import { bakeStatic } from "./alleyBatches";
import { mulberry32 } from "../game/random";

export const neon = [0xff2865, 0x38efff, 0xff9343, 0xbc60ff, 0x5caaff, 0xff3862];

function print(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  draw(el.getContext("2d")!);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function marquee(i: number, vertical: boolean) {
  const characters = ["居酒屋", "ゲーム", "焼き鳥", "カラオケ", "深夜食堂", "ラーメン"][i];
  const names = ["SAKE  /  24H", "ARCADE", "YAKITORI", "KARAOKE", "DINER", "RAMEN"][i];
  const ink = "#" + new T.Color(neon[i]).getHexString();
  const w = vertical ? 256 : 1024,
    h = vertical ? 1024 : 256;
  return print(w, h, (c) => {
    c.fillStyle = "#120e24";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = ink;
    c.lineWidth = 7;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.shadowColor = ink;
    c.shadowBlur = 24;
    c.strokeRect(17, 17, w - 34, h - 34);
    c.fillStyle = ink;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = '900 176px "Yu Gothic","MS Gothic",sans-serif';
    const glyphs = () => {
      if (vertical)
        for (let j = 0; j < characters.length; j++)
          c.fillText(characters[j], w / 2, 54 + ((j + 0.5) * 855) / characters.length);
      else c.fillText(characters, 384, 135, 636);
    };
    glyphs();
    glyphs();
    c.shadowBlur = 0;
    c.translate(-1, -3);
    c.fillStyle = "#fff5df";
    glyphs();
    c.font = "900 52px Impact, sans-serif";
    c.fillStyle = ink;
    c.fillText(names, vertical ? w / 2 : 852, vertical ? 940 : 122, vertical ? 190 : 241);
    if (!vertical) {
      for (let j = 0; j < 9; j++) c.fillRect(743 + j * 25, 166, 17, 10);
      c.fillRect(743, 67, 217, 8);
    }
  });
}

function graffiti(i: number) {
  const rand = mulberry32(121 + i);
  return print(1024, 512, (c) => {
    const ink = i ? "#fb2f65" : "#07cde7";
    c.translate(480, 282);
    c.transform(1, -0.19, -0.25, 1, 0, 0);
    for (let k = 0; k < 290; k++) {
      c.fillStyle = k % 4 ? ink : "#f7de58";
      const x = (rand() - 0.5) * 842,
        y = (rand() - 0.5) * 281;
      c.fillRect(x, y, 1 + rand() * 9, rand() ** 8 * 95 + 4);
    }
    const tag = i ? "夜行" : "閃光";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = '1000 264px "Yu Gothic","MS Gothic",sans-serif';
    c.lineJoin = "bevel";
    c.strokeStyle = "#10112d";
    c.lineWidth = 48;
    c.strokeText(tag, 0, 18);
    c.strokeStyle = ink;
    c.lineWidth = 24;
    c.strokeText(tag, 0, 8);
    c.strokeStyle = "#130e23";
    c.lineWidth = 10;
    c.strokeText(tag, 0, 0);
    c.fillStyle = i ? "#ffe189" : "#cafff5";
    c.fillText(tag, 0, 0);
    c.beginPath();
    c.moveTo(-429, 132);
    c.lineTo(419, 68);
    c.lineTo(153, 184);
    c.strokeStyle = "#f5de38";
    c.lineWidth = 13;
    c.stroke();
    c.font = "italic 900 65px Impact, sans-serif";
    c.fillStyle = "#14152c";
    c.fillText(i ? "夜 // RUN" : "FLASH!", 273, 133);
    for (let y = -340; y < 370; y += 17) {
      c.fillStyle = "#100a213d";
      c.fillRect(-600, y, 1200, 3);
    }
  });
}

const square = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 0],
  [1, 1],
  [0, 1],
];
// A halo ends at the rim of its circle. The corners of a square blend nothing,
// at full price, and they are a fifth of it. A dozen sides leave out all but 2%.
const disc = Array.from({ length: 10 }, (_, i) => [0, i + 1, i + 2])
  .flat()
  .map((i) => {
    const a = (Math.PI / 6) * i,
      r = 0.5 / Math.cos(Math.PI / 12);
    return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)];
  });

/** Compile texture layers into a static atlas, a blinking atlas and a glow pass. */
export class Signs {
  readonly signs: T.Texture[];
  readonly tags: T.Texture[];
  constructor(city = true) {
    // The harbor only needs the shared junction and water symbols. Skip
    // the twelve storefront marquees and two graffiti canvases there.
    this.signs = city ? Array.from({ length: 12 }, (_, i) => marquee(i % 6, i >= 6)) : [];
    this.tags = city ? [graffiti(0), graffiti(1)] : [];
  }
  readonly logo = print(512, 192, (c) => {
    c.fillStyle = "#e0213e";
    c.fillRect(0, 0, 512, 192);
    c.fillStyle = "#fff6d6";
    c.font = "italic 900 110px Impact, sans-serif";
    c.fillText("VOLT  //  7", 18, 123, 470);
    c.fillStyle = "#fecd16";
    c.fillRect(13, 146, 476, 15);
  });
  readonly fence = print(1024, 384, (c) => {
    for (let i = -384; i <= 1408; i += 64) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 384, 384);
      c.moveTo(i, 0);
      c.lineTo(i - 384, 384);
      c.lineWidth = 7;
      c.strokeStyle = "#15142b";
      c.stroke();
      c.lineWidth = 3;
      c.strokeStyle = i % 5 ? "#686179" : "#985751";
      c.stroke();
    }
  });
  readonly halo = print(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 63);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.24, "#ffffff70");
    g.addColorStop(0.6, "#ffffff18");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  readonly layers = new Map<T.Texture, { p: number[]; uv: number[]; rgb: number[] }>();
  readonly flicker: T.MeshBasicMaterial[] = [];
  add(
    print: T.Texture,
    transform: T.Matrix4,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    turn = 0,
    tint = 0xffffff,
    flat = false,
  ) {
    const layer = this.layers.get(print) ?? { p: [], uv: [], rgb: [] };
    this.layers.set(print, layer);
    const c = new T.Color(tint);
    for (const [u, v] of print === this.halo ? disc : square) {
      const vx = (u - 0.5) * w,
        vy = (v - 0.5) * h;
      const p = new T.Vector3(vx, flat ? 0 : vy, flat ? -vy : 0).applyAxisAngle(new T.Vector3(0, 1, 0), turn);
      p.add(new T.Vector3(x, y, z)).applyMatrix4(transform);
      layer.p.push(p.x, p.y, p.z);
      layer.uv.push(u, v);
      layer.rgb.push(c.r, c.g, c.b);
    }
  }
  install(scene: T.Scene) {
    const steady: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = [],
      blink: typeof steady = [];

    for (const [map, layer] of this.layers) {
      const glow = map === this.halo;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(layer.p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(layer.rgb, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(layer.uv, 2));
      const m = new T.MeshBasicMaterial({
        map,
        vertexColors: true,
        toneMapped: false,
        side: map === this.fence ? T.DoubleSide : T.FrontSide,
        transparent: glow,
        alphaTest: glow ? 0 : 0.42,
        blending: glow ? T.AdditiveBlending : T.NormalBlending,
        opacity: glow ? 0.55 : 1,
        depthWrite: !glow,
      });
      if (glow)
        m.onBeforeCompile = (prog) => {
          prog.fragmentShader = prog.fragmentShader.replace(
            "#include <fog_fragment>",
            "gl_FragColor.a *= 1. - smoothstep(30., 165., vFogDepth);",
          );
        };
      const panel = new T.Mesh(g, m);
      if (glow) scene.add(panel);
      else if (map === this.signs[7] || map === this.signs[3]) blink.push(panel);
      else steady.push(panel);
    }
    bakeStatic(scene, steady, "Neon signs");
    const pulsing = bakeStatic(scene, blink, "Blinking signs");
    if (pulsing) this.flicker.push(pulsing.material);
    this.layers.clear();
    // Source canvases have been copied; the render loop only uses the atlas.
    this.signs.length = this.tags.length = 0;
  }
}
