import * as T from "three";
import { mulberry32 } from "../../game/random";
import { curve, edges, routeLength } from "../course";
import { districts, type DistrictName } from "./district";

// The floor of every district, eight by eight metres each, stacked as layers of
// one texture. The road finds out in the shader which one it is, so all floors
// together are a single draw. They are rich close by and calm from the seat:
// two or three near tones of one colour, never lighter than the karts.

type Pen = CanvasRenderingContext2D;
const SIZE = 512,
  /** Metres one layer covers. */
  METRES = 8,
  LUT = 2048;

const grain = (c: Pen, random: () => number, n = 900, dark = "#1a153018", light = "#ffffff12") => {
  for (let i = 0; i < n; i++) {
    c.fillStyle = random() < 0.5 ? dark : light;
    c.fillRect(random() * SIZE, random() * SIZE, 1 + random() * 4, 1 + random() * 3);
  }
};
/** Draws a shape again across the seams, so that the tile repeats. */
const wrap = (c: Pen, draw: () => void) => {
  for (const x of [-SIZE, 0, SIZE])
    for (const y of [-SIZE, 0, SIZE]) {
      c.save();
      c.translate(x, y);
      draw();
      c.restore();
    }
};
const fill = (c: Pen, color: string) => {
  c.fillStyle = color;
  c.fillRect(0, 0, SIZE, SIZE);
};
const stone = (c: Pen, color: string, x: number, y: number, w: number, h: number, r: number) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};

const layers: ((c: Pen, random: () => number) => void)[] = [
  // Ramen street: old paving stones, worn round, wet between them.
  (c, random) => {
    fill(c, "#4f424f");
    const tones = ["#74626a", "#6c5b65", "#7b6869", "#695a67"];
    for (let j = 0; j < 8; j++) {
      const cuts = [0];
      while (cuts[cuts.length - 1] < SIZE - 90) cuts.push(cuts[cuts.length - 1] + 62 + Math.floor(random() * 46));
      cuts.push(SIZE);
      const shift = random() * 60;
      for (let i = 0; i + 1 < cuts.length; i++) {
        const tone = tones[Math.floor(random() * 4)],
          w = cuts[i + 1] - cuts[i];
        wrap(c, () => {
          stone(c, tone, cuts[i] + shift + 3, j * 64 + 3, w - 6, 58, 13);
          stone(c, "#ffffff10", cuts[i] + shift + 9, j * 64 + 7, w * 0.5, 7, 4);
        });
      }
    }
    grain(c, random, 500);
  },
  // Karaoke street: wet asphalt, and every sign in it once more, upside down
  // and cut into flat pieces.
  (c, random) => {
    fill(c, "#544e7c");
    grain(c, random);
    for (let i = 0; i < 15; i++) {
      const [x, y, w, h] = [random() * SIZE, random() * SIZE, 16 + random() * 40, 60 + random() * 150],
        dye = ["#ff4fa8", "#3fd8ee", "#ffb84a", "#b46bff", "#ff4fa8"][i % 5];
      wrap(c, () => {
        c.fillStyle = dye;
        c.globalAlpha = 0.2;
        c.beginPath();
        // Broken by ripples: three pieces, each a little off.
        for (let k = 0; k < 3; k++) {
          const [a, b, o] = [y + (h * k) / 3, y + (h * (k + 1)) / 3 - 9, ((i * 7 + k * 5) % 11) - 5];
          c.moveTo(x + o, a);
          c.lineTo(x + w + o, a + 5);
          c.lineTo(x + w + o * 0.4, b + 5);
          c.lineTo(x + o * 0.4, b);
        }
        c.fill();
      });
    }
    for (let i = 0; i < 9; i++) {
      const [x, y, r] = [random() * SIZE, random() * SIZE, 18 + random() * 34];
      wrap(c, () => {
        c.fillStyle = "#a9b4ff1f";
        c.beginPath();
        c.ellipse(x, y, r * 1.7, r * 0.7, 0.2, 0, 7);
        c.fill();
      });
    }
  },
  // The pharmacy's corner: glazed tiles with the old wave pattern.
  (c, random) => {
    fill(c, "#4b6a72");
    const r = 64;
    for (let j = 17; j >= -1; j--)
      for (let i = -1; i < 5; i++) {
        const [x, y] = [i * r * 2 + (j % 2 ? r : 0), j * 32];
        for (const [k, tone] of [[1, "#41606a"], [0.9, "#557780"], [0.68, "#41606a"], [0.6, "#557780"], [0.36, "#41606a"], [0.28, "#5f838a"]] as const) {
          c.fillStyle = tone;
          c.beginPath();
          c.arc(x, y, r * k, 0, 7);
          c.fill();
        }
      }
    grain(c, random, 260);
  },
  // The cats' corner: warm boards, and somebody walked over them.
  (c, random) => {
    fill(c, "#4f3b3f");
    const tones = ["#73594b", "#6b5347", "#7a5f4e", "#675046"];
    for (let i = 0; i < 8; i++) {
      const cut = Math.floor(random() * SIZE),
        [a, b] = [tones[Math.floor(random() * 4)], tones[Math.floor(random() * 4)]];
      for (const [y, h, tone] of [[0, cut - 3, a], [cut, SIZE - cut, b]] as const) {
        stone(c, tone, i * 64 + 2, y, 60, h, 2);
        c.fillStyle = "#4a35381c";
        for (let k = 0; k < 7; k++) c.fillRect(i * 64 + 6 + random() * 48, y + random() * h * 0.7, 2.5, h * 0.3);
      }
      for (const y of [cut - 14, cut + 10]) for (const x of [14, 48]) stone(c, "#4a3538", i * 64 + x, y, 5, 5, 3);
    }
    for (const [x, y, a] of [[120, 90, 0.2], [200, 210, -0.1], [130, 330, 0.25], [215, 450, 0]]) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.fillStyle = "#94755a";
      c.beginPath();
      c.ellipse(0, 12, 17, 14, 0, 0, 7);
      for (const [px, py] of [[-20, -6], [-8, -18], [8, -18], [20, -6]]) {
        c.moveTo(px + 6, py);
        c.ellipse(px, py, 6, 9, 0, 0, 7);
      }
      c.fill();
      c.restore();
    }
  },
  // Sake corner: bricks laid like a fishbone.
  (c, random) => {
    fill(c, "#53384a");
    const tones = ["#7c545c", "#734d58", "#845b5f", "#6d4a57"],
      [w, h] = [64, 32];
    for (let j = -2; j < 18; j++)
      for (let i = -2; i < 6; i++) {
        const [x, y] = [i * w * 2 + ((j % 4) * h + 4 * h) % (w * 2), j * h],
          pick = (((i + 8) % 4) * 7 + ((j + 16) % 16) * 3) % 4;
        stone(c, tones[pick], x + 2, y + 2, w - 4, h - 4, 3);
        stone(c, tones[(pick + 1) % 4], x + w + 2, y + 2, h - 4, w - 4, 3);
      }
    grain(c, random, 420);
  },
  // The capsule hotel's corner: steel plates, bolted down.
  (c, random) => {
    fill(c, "#434e74");
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const [x, y] = [i * 256, j * 256];
        stone(c, (i + j) % 2 ? "#616f94" : "#5a688d", x + 4, y + 4, 248, 248, 6);
        c.strokeStyle = (i + j) % 2 ? "#6d7ba0" : "#66749a";
        c.lineWidth = 6;
        c.lineCap = "round";
        for (let a = 0; a < 7; a++)
          for (let b = 0; b < 7; b++) {
            const [px, py, s] = [x + 38 + a * 30, y + 38 + b * 30, (a + b) % 2 ? 1 : -1];
            c.beginPath();
            c.moveTo(px - 7 * s, py - 7);
            c.lineTo(px + 7 * s, py + 7);
            c.stroke();
          }
        for (const [px, py] of [[16, 16], [240, 16], [16, 240], [240, 240]]) stone(c, "#8a98bc", x + px - 5, y + py - 5, 10, 10, 5);
      }
    grain(c, random, 240);
  },
  // Pachinko corner: large lozenges, like the carpet inside.
  (c, random) => {
    fill(c, "#5d4a84");
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const [x, y] = [i * 128 + 64, j * 128 + 64];
        for (const [k, tone] of [[64, "#6b5794"], [46, "#5d4a84"], [38, "#74609d"]] as const) {
          c.fillStyle = (i + j) % 2 && k === 38 ? "#7d5f92" : tone;
          c.beginPath();
          c.moveTo(x, y - k);
          c.lineTo(x + k, y);
          c.lineTo(x, y + k);
          c.lineTo(x - k, y);
          c.fill();
        }
        stone(c, "#a98a5c", x - 70, y - 70, 12, 12, 6);
      }
    grain(c, random, 300);
  },
  // The big crossing: good dark asphalt, mended here and there.
  (c, random) => {
    fill(c, "#5e5a80");
    for (let i = 0; i < 7; i++) {
      const [x, y, w, h] = [random() * SIZE, random() * SIZE, 60 + random() * 160, 40 + random() * 90];
      wrap(c, () => {
        c.fillStyle = i % 2 ? "#57537a" : "#66628a";
        c.fillRect(x, y, w, h);
      });
    }
    grain(c, random, 1500, "#1a153022", "#ffffff18");
  },
  // Inside the car park: painted concrete, polished by tyres.
  (c, random) => {
    fill(c, "#656280");
    for (let i = 0; i < 6; i++) {
      const [x, y, r] = [random() * SIZE, random() * SIZE, 60 + random() * 80];
      wrap(c, () => {
        c.fillStyle = i % 2 ? "#6d6a8a70" : "#5e5b7870";
        c.beginPath();
        c.ellipse(x, y, r, r * 0.6, i, 0, 7);
        c.fill();
      });
    }
    c.fillStyle = "#54516e";
    c.fillRect(0, 0, SIZE, 5);
    c.fillRect(0, 0, 5, SIZE);
    grain(c, random, 300);
  },
];

/** Replaces the print of the road by the floors of the town. The road's own
 * texture runs along the lap, `prints` times from start to start. */
export function layFloors(roads: T.Mesh[], paint: T.Material, at: (d: number) => DistrictName) {
  const lap = routeLength(),
    prints = Math.max(1, Math.round(lap / 85)),
    v = new T.Vector3();
  for (const road of roads) {
    road.updateWorldMatrix(true, false);
    road.material = paint;
    const { position, uv } = road.geometry.attributes,
      ground = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      // The file format counts texture rows from above.
      const t = (1 - uv.getY(i)) / prints,
        s = ((t % 1) + 1) % 1,
        p = curve.getPointAt(s),
        f = curve.getTangentAt(s),
        e = edges(s);
      v.fromBufferAttribute(position, i).applyMatrix4(road.matrixWorld);
      const lane = (v.x - p.x) * -f.z + (v.z - p.z) * f.x;
      ground.set([lane, t * lap, Math.min(lane + e.left, e.right - lane)], i * 3);
    }
    road.geometry.setAttribute("ground", new T.BufferAttribute(ground, 3));
  }

  const el = document.createElement("canvas");
  el.width = el.height = SIZE;
  const c = el.getContext("2d", { willReadFrequently: true })!,
    data = new Uint8Array(SIZE * SIZE * 4 * layers.length);
  layers.forEach((draw, i) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    draw(c, mulberry32(700 + i));
    data.set(c.getImageData(0, 0, SIZE, SIZE).data, i * SIZE * SIZE * 4);
  });
  const floors = new T.DataArrayTexture(data, SIZE, SIZE, layers.length);
  floors.colorSpace = T.SRGBColorSpace;
  floors.wrapS = floors.wrapT = T.RepeatWrapping;
  floors.minFilter = T.LinearMipmapLinearFilter;
  floors.magFilter = T.LinearFilter;
  floors.generateMipmaps = true;
  floors.anisotropy = 8;
  floors.needsUpdate = true;

  // Which floor lies where: one pixel is about a metre. Below it the light of
  // the rail on the left and on the right.
  const map = new Uint8Array(LUT * 3 * 4);
  for (let i = 0; i < LUT; i++) {
    const { floor, dashes, rail } = districts[at(((i + 0.5) * lap) / LUT)];
    map.set([floor, dashes ? 255 : 0, 0, 255], i * 4);
    rail.forEach((hex, k) => map.set([...new T.Color(hex).toArray().map((x) => Math.round(x * 255)), 255], (LUT * (k + 1) + i) * 4));
  }
  const where = new T.DataTexture(map, LUT, 3);
  where.needsUpdate = true;

  const ink = paint.onBeforeCompile,
    key = paint.customProgramCacheKey();
  paint.onBeforeCompile = (prog, renderer) => {
    ink.call(paint, prog, renderer);
    Object.assign(prog.uniforms, { floors: { value: floors }, townMap: { value: where }, lapLength: { value: lap } });
    prog.vertexShader = "attribute vec3 ground;\nvarying highp vec3 vGround;\n" + prog.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vGround = ground;");
    prog.fragmentShader =
      `varying highp vec3 vGround;
uniform mediump sampler2DArray floors;
uniform mediump sampler2D townMap;
uniform highp float lapLength;
` +
      prog.fragmentShader.replace(
        "#include <map_fragment>",
        `highp float along = fract(vGround.y / lapLength) * ${LUT}.;
    int spot = int(along);
    vec4 here = texelFetch(townMap, ivec2(spot, 0), 0);
    vec3 pavement = texture(floors, vec3(vGround.xy / ${METRES}., floor(here.r * 255. + .5))).rgb * .9;
    // The tubes on the rail shine on the ground, in two flat steps.
    vec3 tube = texelFetch(townMap, ivec2(spot, vGround.x < 0. ? 1 : 2), 0).rgb;
    highp float side = vGround.z,
      torn = side + .2 * sin(vGround.y * 1.7) + .11 * sin(vGround.y * 4.3);
    float soft = max(fwidth(side), .001);
    pavement = mix(pavement, pavement * .55 + tube * .3, .24 * (1. - smoothstep(1.8 - soft, 1.8 + soft, torn)) + .26 * (1. - smoothstep(1. - soft, 1. + soft, torn)));
    // A line at the edge, dashes down the middle where the street has some.
    float edge = smoothstep(.62 - soft, .62 + soft, side) * (1. - smoothstep(.78 - soft, .78 + soft, side));
    float wide = max(fwidth(vGround.x), .001);
    float dash = here.g * (1. - smoothstep(.09 - wide, .09 + wide, abs(vGround.x))) * step(fract(vGround.y / 6.), .45);
    pavement = mix(pavement, vec3(.62, .57, .5), max(edge * .8, dash * .62));
    // The gutter, with its drains.
    float gutter = 1. - smoothstep(.34 - soft, .34 + soft, side);
    pavement = mix(pavement, mix(vec3(.011, .009, .03), tube * .8, step(fract(vGround.y / 2.4), .5) * step(side, .22)), gutter);
    // A brass threshold where one part of town ends and the next begins.
    float next = texelFetch(townMap, ivec2((spot + 1) % ${LUT}, 0), 0).r;
    if (abs(next - here.r) > .001) pavement = mix(pavement, vec3(.72, .4, .1), step(.32, fract(along)) * step(fract(along), .74));
    diffuseColor.rgb *= pavement;`,
      );
  };
  paint.customProgramCacheKey = () => key + " town floors";
}
