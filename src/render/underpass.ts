import { loadRoadArt, type RoadArt } from "./roadArt";
import type { PrintRun } from "../game/simulation/printRun";
import type { ShaveRun } from "../game/simulation/shaveRun";
import type { SailRun } from "../game/simulation/sailRun";
import type { BankShot } from "../game/simulation/bankShot";
import { flightHoops } from "./flightHoops";
import type { KoiCurrent } from "../game/simulation/koiCurrent";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  curve,
  laneHeight,
  laneTilt,
  trackId,
  width,
  jumps,
  flight,
  highLanding,
  cutIn,
  routeLength,
  padDistances,
  padLanes,
  hazards,
} from "./course";
import { mulberry32 } from "../game/random";
import { specialMaterial, sail } from "./alleySurfaces";
import { bakeRoad } from "./alleyBatches";
import { inkPaint } from "./toon";

export { loadRoadArt };

function canvas(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  draw(el.getContext("2d")!);
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// One 80 m print, with interrupted paint, reflected tubes and sealed joints.
function tarmac(art: RoadArt, narrow: boolean, glazed = false) {
  const rand = mulberry32(507);
  const res = narrow ? 512 : 1024;
  const texture = canvas(res, res * 2, (c) => {
    c.scale(res / 1536, res / 1536);
    art.pave(c, narrow, rand, glazed);
  });
  texture.wrapT = T.RepeatWrapping;
  return texture;
}

function base(t: number, lane: number, y: number) {
  const p = curve.getPointAt(t),
    tan = curve.getTangentAt(t);
  return new T.Vector3(p.x - tan.z * lane, laneHeight(t, lane) + y, p.z + tan.x * lane);
}
function frame(t: number, lane: number, y: number) {
  const p = base(t, lane, y),
    v = curve.getTangentAt(t);
  const pitch = Math.atan2(base(t + 0.001, lane, 0).y - base(t - 0.001, lane, 0).y, 0.002 * routeLength());
  return new T.Matrix4()
    .makeRotationFromEuler(new T.Euler(pitch, Math.atan2(-v.x, -v.z), laneTilt(t, lane), "YXZ"))
    .setPosition(p);
}

function plate(text: string, accent: string, flag = false) {
  return canvas(1536, 256, (c) => {
    c.fillStyle = "#0c0b20";
    c.fillRect(0, 0, 1536, 256);
    c.fillStyle = accent;
    c.fillRect(0, 0, 1536, 10);
    c.fillRect(0, 244, 1536, 12);
    if (flag)
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 4; j++) {
          if ((i + j) % 2 === 0) for (const x of [0, 1218]) c.fillRect(x + i * 53, 21 + j * 53, 53, 53);
        }
    c.fillStyle = "#f7f6ff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = 'italic 900 188px "Barlow Condensed",sans-serif';
    c.fillText(text, 768, 117, flag ? 833 : 1430);
  });
}

const built = new Set(["Girders", "Concrete", "Edge", "Rust", "Tunnel", "Culvert", "Apron"]);
/** Bake three flat tones into beams, barriers and tunnel linings: tops, sides
 * and undersides. Lamps and painted stripes stay as they are. The tone ignores
 * the compass, so a barrier does not change value halfway around a bend. A lining
 * is only seen from inside and its panels face either way, so its level faces
 * are always the ceiling. */
function shadeStructure(part: T.Mesh, lining: boolean) {
  const { normal } = part.geometry.attributes;
  if (!normal) return;
  const paint = (part.material as T.MeshBasicMaterial).color;
  // Screen the sky light over the paint. It opens up near-black beams, leaves
  // pale curbs alone and cannot pass 1, where the packed colors would wrap.
  const tones = [
    [1, 0.0155, 0.0125, 0.043],
    [0.74, 0.0072, 0.0057, 0.0225],
    [0.5, 0.0022, 0.0015, 0.009],
  ].map(([k, ...sky]) => paint.toArray().map((c, i) => c * k + sky[i] * (1 - c * k)));
  const rgb = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i++) {
    const up = lining ? -Math.abs(normal.getY(i)) : normal.getY(i);
    rgb.set(tones[up > 0.5 ? 0 : up > -0.5 ? 1 : 2], i * 3);
  }
  part.geometry.setAttribute("color", new T.BufferAttribute(rgb, 3));
  part.material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false });
}

export async function installRoad(
  scene: T.Scene,
  road: T.Group,
  koi?: KoiCurrent,
  print?: PrintRun,
  shave?: ShaveRun,
  sails?: SailRun,
  balls?: BankShot,
  loadedArt?: RoadArt,
) {
  const [art] = await Promise.all([
    loadedArt ?? loadRoadArt(trackId),
    document.fonts.load('italic 900 48px "Barlow Condensed"'),
  ]);
  const palette: Record<string, number> = {
    Gold: 0xffdb27,
    LitWhite: 0xe4ffff,
    Rust: 0xa74244,
    Tunnel: 0x1c223c,
    Fluoro: 0xaafffe,
    Culvert: 0x324466,
    Cyan: 0x21eeff,
    Rose: 0xff2461,
    Sodium: 0xffb649,
    Concrete: 0x555373,
    Edge: 0x8b8099,
    Girders: 0x121329,
    Apron: 0x39374d,
    ...art.palette,
  };
  road.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const id = o.userData.channel ?? o.name;
    if (id === "Collision") {
      o.visible = false;
      return;
    }
    const custom = specialMaterial(id, o, art.tiles);
    if (custom) {
      o.material = custom;
      return;
    }
    if (id === "Glass" || id === "Platform") {
      const glass = id === "Glass";
      const map = canvas(512, 512, (c) => {
        c.fillStyle = glass ? "#1976a6" : "#626173";
        c.fillRect(0, 0, 512, 512);
        c.lineWidth = glass ? 6 : 3;
        c.strokeStyle = glass ? "#82faff" : "#141422";
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) c.strokeRect(i * 64, j * 64, 64, 64);
        if (glass) {
          for (let y = 48; y < 512; y += 160) {
            c.strokeStyle = "#eaffff";
            c.lineWidth = 16;
            c.beginPath();
            c.moveTo(105, y);
            c.lineTo(256, y + 44);
            c.lineTo(407, y);
            c.stroke();
          }
        } else {
          for (const x of [12, 464]) {
            c.fillStyle = "#ffce36";
            c.fillRect(x, 0, 36, 512);
          }
        }
      });
      map.wrapT = T.RepeatWrapping;
      o.material = new T.MeshBasicMaterial({
        map,
        toneMapped: false,
        side: T.DoubleSide,
        transparent: glass,
        forceSinglePass: true,
        opacity: glass ? 0.85 : 1,
      });
    } else if (id === "Asphalt" || id === "Service" || id === "Glaze") {
      const mat = inkPaint(0xffffff);
      mat.side = T.DoubleSide;
      mat.map = tarmac(art, id === "Service", id === "Glaze");
      o.material = mat;
      o.receiveShadow = true;
    } else {
      o.material = new T.MeshBasicMaterial({ color: palette[id], side: T.DoubleSide, toneMapped: false });
      if (built.has(id)) shadeStructure(o, id === "Tunnel");
      o.castShadow = id === "Girders";
    }
  });
  scene.add(road);
  const furniture = new T.Group();
  function sign(t: number, lane: number, h: number, width: number, map: T.Texture) {
    const assembly = new T.Group();
    const board = new T.Mesh(
      new T.PlaneGeometry(width, width / 6),
      new T.MeshBasicMaterial({ map, toneMapped: false }),
    );
    const tan = curve.getTangentAt(t);
    // The header must clear both road edges. Keep the lettering below a 12°
    // tilt and span any extra bank with a taller post on the lower side.
    const half = width * 0.49;
    const left = laneHeight(t, lane - half),
      right = laneHeight(t, lane + half);
    const limit = Math.tan(Math.PI / 15);
    const grade = T.MathUtils.clamp((right - left) / (2 * half), -limit, limit);
    const top = Math.max(left, right) + h - Math.abs(grade) * half;
    const baseY = laneHeight(t, lane);
    board.geometry.applyMatrix4(new T.Matrix4().makeShear(grade, 0, 0, 0, 0, 0));
    board.position.y = top - baseY;
    assembly.add(board);
    const bar = new T.MeshBasicMaterial({ color: 0x120f27, toneMapped: false });
    const tube = new T.MeshBasicMaterial({ color: 0x27ffe5, toneMapped: false });
    for (const s of [-1, 1]) {
      const floor = s < 0 ? left : right;
      const post = top + s * grade * half - floor;
      const leg = new T.Mesh(new T.CylinderGeometry(0.22, 0.32, post + width / 6, 8), bar);
      leg.position.set(s * half, floor - baseY + post * 0.5, -0.4);
      assembly.add(leg);
      const trim = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, post * 0.54, 6), tube);
      trim.position.set(s * width * 0.492, floor - baseY + post * 0.49, -0.105);
      assembly.add(trim);
    }
    assembly.position.copy(base(t, lane, 0));
    assembly.rotation.y = Math.atan2(-tan.x, -tan.z);
    furniture.add(assembly);
  }
  const start = art.banner ? canvas(1536, 256, art.banner) : plate(art.title, "#ceff11", true);
  const fork = art.split
    ? plate(...art.split)
    : art.banner
      ? canvas(1536, 256, (c) => art.banner(c, true))
      : plate("↖  EXPRESS      /      MAIN  ↗", "#ff357e");
  sign(0, 0, 9.2, width + 2.6, start);
  sign(cutIn - 0.019, 0, 8.1, width + 2.8, fork);
  if (art.jump) for (const j of jumps) sign((j - 17) / 512, 0, 8.4, 28.6, plate(...art.jump));

  sign((flight.ramp - 3) / routeLength(), 0, 10.1, width + 2.8, sail(art.launch));
  // Batch rubber lines, the grid boxes and brake markers by paint colour.
  const buffers = new Map<number, number[]>();
  function stripe(t: number, u: number, x: number, x2: number, w: number, col: number) {
    if (t * routeLength() > flight.ramp && t * routeLength() < highLanding.end) return;
    const v = buffers.get(col) ?? [];
    buffers.set(col, v);
    const a = base(t, x - w, 0.112),
      b = base(t, x + w, 0.112),
      c = base(u, x2 + w, 0.112),
      d = base(u, x2 - w, 0.112);
    for (const p of [a, b, c, c, d, a]) v.push(p.x, p.y, p.z);
  }
  for (const bend of art.bends) {
    for (const lane of [-5.4, -3.85, 2.1, 3.75]) {
      const arc = (i: number) => lane + Math.sin(i * 0.096 + lane * 0.061) * 2.78;
      for (let i = 0; i < 36; i++) {
        const t = bend - 0.022 + i * 0.00135;
        stripe(t, t + 0.00135, arc(i), arc(i + 1), 0.105, 0x1a192c);
      }
    }
  }
  const length = routeLength();
  for (const dist of [5, 11, 17]) {
    for (const x of dist === 5 ? [-7.5, -2.5, 2.5, 7.5] : dist === 11 ? [-3.55, 0, 3.55] : [0]) {
      const t = 1 - (dist - 1.6) / length;
      stripe(t, t + 0.16 / length, x, x, 1.6, 0xc3c2d4);
      for (const s of [-1, 1]) stripe(t, t - 0.9 / length, x + s * 1.5, x + s * 1.5, 0.1, 0xc3c2d4);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const t = cutIn - 0.035 + i * 0.0058;
      stripe(t, t + 0.0021, -7.3 + side * 1.9, -7.9, 0.31, 0x13f8ff);
    }
  }
  const pad = canvas(512, 512, (c) => {
    c.fillStyle = "#07e7ff";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#192344";
    c.fillRect(12, 12, 488, 488);
    for (let y = 0; y < 3; y++) {
      c.beginPath();
      c.strokeStyle = "#a8ff00";
      c.lineWidth = 61;
      c.moveTo(43, 143 + y * 154);
      c.lineTo(256, 55 + y * 154);
      c.lineTo(469, 143 + y * 154);
      c.stroke();
    }
  });
  padDistances(length).forEach((d, i) => {
    const panel = new T.Mesh(
      new T.PlaneGeometry(5.7, 5).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ map: pad, toneMapped: false }),
    );
    panel.applyMatrix4(frame(d / length, padLanes[i], 0.165));
    furniture.add(panel);
  });
  const cone = new T.Group();
  for (const [bottom, top, y, h, color] of [
    [0.53, 0.49, 0.09, 0.18, 0x0d0d20],
    [0.33, 0.28, 0.58, 0.89, 0xff4c18],
    [0.31, 0.295, 0.7, 0.17, 0xfffcdd],
    [0.29, 0.28, 0.98, 0.14, 0x171124],
    [0.25, 0.21, 1.13, 0.18, 0xffde54],
  ]) {
    const shell = new T.Mesh(
      new T.CylinderGeometry(top, bottom, h, 12),
      new T.MeshBasicMaterial({ color, toneMapped: false }),
    );
    shell.position.y = y;
    cone.add(shell);
  }
  for (const h of hazards(length)) {
    const group = new T.Group();
    group.add(cone.clone());
    group.applyMatrix4(frame(h.distance / length, h.lane, 0.095));
    furniture.add(group);
  }
  const arrows = [-1, 1].map((s) =>
    canvas(256, 128, (c) => {
      c.fillStyle = "#0b101d";
      c.fillRect(0, 0, 256, 128);
      c.strokeStyle = "#c5ff04";
      c.lineWidth = 22;
      for (const cx of [42, 117, 192]) {
        c.beginPath();
        c.moveTo(cx - s * 20, 11);
        c.lineTo(cx + s * 23, 64);
        c.lineTo(cx - s * 20, 117);
        c.stroke();
      }
    }),
  );
  const signs: [T.BufferGeometry[], T.BufferGeometry[]] = [[], []];
  for (const [t, dir, n] of art.turns) {
    for (let i = 0; i < n; i++) {
      const angle = t + 0.008 * i;
      if (angle * length > flight.ramp && angle * length < highLanding.end) continue;
      const plane = new T.PlaneGeometry(4.4, 1.88);
      plane.rotateY(dir * 0.97);
      plane.applyMatrix4(frame(angle, -dir * (width * 0.5 - 0.07), 2.16));
      signs[dir > 0 ? 1 : 0].push(plane);
    }
  }
  signs.forEach(
    (shapes, i) =>
      shapes.length &&
      furniture.add(
        new T.Mesh(
          mergeGeometries(shapes),
          new T.MeshBasicMaterial({ map: arrows[i], toneMapped: false, side: T.DoubleSide }),
        ),
      ),
  );
  for (const [color, positions] of buffers) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    furniture.add(new T.Mesh(geo, new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false })));
  }
  art.decorate?.(furniture, frame, length);
  furniture.updateMatrixWorld(true);
  bakeRoad(road, furniture);
  const updateHoops = flightHoops(road);
  const feature = art.install?.(scene, { koi, print, shave, sails, balls });
  return (time: number, lap: number, d: number) => {
    updateHoops(d);
    feature?.(time, lap, d);
  };
}
export function paintPickup(isItem: boolean) {
  const size = isItem ? 3.3 : 2.25;
  const map = canvas(256, 256, (c) => {
    const color = isItem ? "#37f9ff" : "#ffe83f";
    c.lineWidth = 11;
    c.fillStyle = "#0d0c22";
    c.strokeStyle = color;
    c.beginPath();
    if (isItem) c.roundRect(12, 12, 232, 232, 18);
    else c.arc(128, 128, 118, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = color;
    c.font = 'italic 900 203px "Barlow Condensed",sans-serif';
    c.textAlign = "center";
    c.fillText(isItem ? "?" : "C", 119, 198);
  });
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false, alphaTest: 0.3 });
  const geo = new T.PlaneGeometry(size, size * 1.3).rotateX(-Math.PI / 2);
  return (t: number, lane: number) => {
    const stamp = new T.Mesh(geo, mat);
    stamp.applyMatrix4(frame(t, lane, 0.156));
    return stamp;
  };
}
