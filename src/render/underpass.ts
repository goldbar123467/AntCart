import { loadRoadArt, type RoadArt } from "./roadArt";
import type { PrintRun } from "../game/simulation/printRun";
import type { ShaveRun } from "../game/simulation/shaveRun";
import type { SailRun } from "../game/simulation/sailRun";
import type { BankShot } from "../game/simulation/bankShot";
import { flightHoops } from "./flightHoops";
import type { KoiCurrent } from "../game/simulation/koiCurrent";
import * as T from "three";
import { divisions, curve, flight, forks, gaps, laneHeight, laneTilt, pads, routeLength, trackId } from "./course";
import { mulberry32 } from "../game/random";
import { specialMaterial, sail } from "./alleySurfaces";
import { bakeRoad, HAZE } from "./alleyBatches";
import { dressRoad, movingRoad, roadWear, type Run } from "./kit";
import { onBranch, onRoad, paint, rail, sample, spot } from "./kit/ground";
import { Mold } from "./kit/mold";
import { INK } from "./kit/props";
import { roadside, type Pin } from "./kit/signs";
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

/** The surfaces that catch light and shadow. Each is one repeating print of
 * about 85 m, and the outer tenth on either side is the edge of the road. */
function surface(channel: string, art: RoadArt) {
  const rand = mulberry32(507),
    { floors, rough } = art.kit;
  const branch = ["Service", "ServiceB", "ServiceC"].indexOf(channel);
  if (channel === "Verge") {
    const map = canvas(512, 512, (c) => rough(c, rand));
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  }
  const paint =
    channel === "Forecourt" && floors.forecourt
      ? floors.forecourt
      : channel === "Deck"
        ? floors.deck
        : branch >= 0
          ? (floors.forks[branch] ?? floors.forks[0])
          : (c: CanvasRenderingContext2D) => art.pave(c, false, rand, channel === "Glaze");
  const res = branch >= 0 ? 512 : 1024;
  const map = canvas(res, res * 2, (c) => {
    c.scale(res / 1536, res / 1536);
    paint(c, rand);
  });
  map.wrapT = T.RepeatWrapping;
  return map;
}
const surfaces = new Set(["Asphalt", "Forecourt", "Deck", "Glaze", "Service", "ServiceB", "ServiceC", "Verge"]);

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
/** Lies on a branch, facing the way it runs. */
function branchFrame(fork: (typeof forks)[number], u: number, lane: number, y: number) {
  const d = u * fork.length,
    { ahead, at } = onBranch(fork, d);
  const pitch = Math.atan2(fork.height(u + 0.004) - fork.height(u - 0.004), 0.008 * fork.length);
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, Math.atan2(-ahead.x, -ahead.z), 0, "YXZ")).setPosition(at(lane, y));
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

const built = new Set(["Girders", "Concrete", "Edge", "Rust", "Tunnel", "Culvert", "Apron", "Island", "RodA"]);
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

/** A header across the whole road. It must clear both edges, so keep the
 * lettering below a 12 degree tilt and let the post on the lower side make up
 * for any extra bank. */
function gantry(mold: Mold, into: T.Group, d: number, h: number, map: T.Texture, dye: number) {
  const s = onRoad(d),
    edge = [rail(d, -1) - 1.3, rail(d, 1) + 1.3];
  const w = edge[1] - edge[0],
    lane = (edge[0] + edge[1]) / 2;
  const [left, right] = edge.map((x) => s.at(x).y);
  const limit = Math.tan(Math.PI / 15);
  const grade = T.MathUtils.clamp((right - left) / w, -limit, limit);
  const top = Math.max(left, right) + h - (Math.abs(grade) * w) / 2;
  const board = new T.Mesh(new T.PlaneGeometry(w, w / 6), new T.MeshBasicMaterial({ map, toneMapped: false }));
  board.geometry.applyMatrix4(new T.Matrix4().makeShear(grade, 0, 0, 0, 0, 0));
  board.applyMatrix4(new T.Matrix4().makeRotationY(Math.atan2(-s.ahead.x, -s.ahead.z)).setPosition(s.at(lane).setY(top)));
  into.add(board);
  edge.forEach((x, i) => {
    const foot = s.at(x, -0.6).addScaledVector(s.ahead, 0.4),
      head = foot.clone().setY(top + (i ? 1 : -1) * grade * w * 0.5 + w / 12 + 0.5);
    mold.stick(foot, head, 0.5, 0.36, 9, (j) => (j % 3 ? dye : 0xfff6dc));
    mold.lathe(new T.Matrix4().setPosition(head), [[0.4, -0.1, INK], [0.7, 0.1, dye], [0.62, 0.8, INK], [0, 1.1]], 9);
  });
}

/** Paint every kerb stone in the colours of its part of town. */
function kerbs(o: T.Mesh, dyes: (d: number) => readonly [number, number], which: 0 | 1) {
  o.updateWorldMatrix(true, false);
  const { position } = o.geometry.attributes,
    rgb = new Float32Array(position.count * 3),
    p = new T.Vector3(),
    c = new T.Color();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
    let [best, least] = [0, Infinity];
    for (let k = 0; k < divisions; k++) {
      const { center } = sample(k),
        away = (center.x - p.x) ** 2 + (center.z - p.z) ** 2 + 9 * (center.y - p.y) ** 2;
      if (away < least) [best, least] = [k, away];
    }
    c.set(dyes((best * routeLength()) / divisions)[which]).toArray(rgb, i * 3);
  }
  o.geometry.setAttribute("color", new T.BufferAttribute(rgb, 3));
  o.material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false });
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
  const { kit } = art;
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
    ...kit.dyes,
  };
  const runs: Run[] = JSON.parse(road.getObjectByName("Kit")?.userData.runs ?? "[]");
  const streets: T.Mesh[] = [];
  // Branches that leave together share a floor, so keep each print once.
  const prints = new Map<string, T.Material>();
  road.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const id: string = o.userData.channel ?? o.name;
    if (id === "Collision") {
      o.visible = false;
      return;
    }
    // Blender leaves the normals out, they are cheaper to work out than to send.
    if ((surfaces.has(id) || built.has(id)) && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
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
    } else if (kit.town && (id === "Asphalt" || id === "Deck" || id === "Forecourt")) {
      o.receiveShadow = true;
      streets.push(o);
    } else if (surfaces.has(id)) {
      let mat = prints.get(id);
      if (!mat) {
        const paint = inkPaint(0xffffff);
        paint.side = T.DoubleSide;
        paint.map = surface(id, art);
        prints.set(id, (mat = paint));
      }
      o.material = mat;
      o.receiveShadow = true;
      if (id === "Verge" || id.startsWith("Service")) o.userData.fade = HAZE;
    } else {
      o.material = new T.MeshBasicMaterial({ color: palette[id], side: T.DoubleSide, toneMapped: false });
      if (kit.town && (id === "KerbA" || id === "KerbB")) kerbs(o, kit.town.kerb, id === "KerbA" ? 0 : 1);
      if (built.has(id)) shadeStructure(o, id === "Tunnel");
      o.castShadow = id === "Girders";
    }
  });
  if (kit.town && streets.length) {
    const paint = inkPaint(0xffffff);
    paint.side = T.DoubleSide;
    (await import("./street/floors")).layFloors(streets, paint, kit.town.at, kit.town.tubes);
  }
  scene.add(road);
  const furniture = new T.Group(),
    mold = new Mold();
  const length = routeLength();
  // Tokyo has built its own gate, see tokyoGate.ts.
  if (trackId !== "tokyo") gantry(mold, furniture, 0, 9.2, art.banner ? canvas(1536, 256, art.banner) : plate(art.title, "#ceff11", true), kit.accent[0]);
  gantry(mold, furniture, flight.ramp - 3, 10.1, sail(art.launch), kit.accent[1]);
  for (const g of gaps) {
    const map = plate(...(art.jump ?? (["↑    JUMP    ↑", "#18eeff"] as const)));
    if (!kit.openView?.jumps) gantry(mold, furniture, g.start - 45, 8.4, map, kit.accent[1]);
    else
      for (const side of [-1, 1]) {
        const pin: Pin = (map, at, w, h) => {
          const board = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide }));
          board.applyMatrix4(at);
          furniture.add(board);
        };
        roadside(mold, pin, map, g.start - 24, side, 4.8, 0.8, "", (j) => (j % 2 ? kit.accent[1] : 0xfff6dc));
      }
  }
  // Two rows of checks on the line, as deep as a kart is long.
  const [l, r] = [paint(0, -1), paint(0, 1)],
    [odd, even] = kit.line ?? [kit.dyes.KerbA, kit.dyes.KerbB],
    checks = Math.round((r - l) / 1.6);
  for (const row of [0, 1])
    for (let i = 0; i < checks; i++) {
      const [a, b] = [l + ((r - l) * i) / checks, l + ((r - l) * (i + 1)) / checks],
        d = row * 1.7 - 1.7;
      mold.quad(spot(d, a, 0.11), spot(d, b, 0.11), spot(d + 1.7, b, 0.11), spot(d + 1.7, a, 0.11), (i + row) % 2 ? odd : even, "lit");
    }
  // Grid boxes behind the line.
  for (const dist of [5, 11, 17])
    for (const x of dist === 5 ? [-7.5, -2.5, 2.5, 7.5] : dist === 11 ? [-3.55, 0, 3.55] : [0]) {
      const d = 1.6 - dist;
      const bar = (a: number, b: number, l: number, r: number) => mold.quad(spot(a, l, 0.112), spot(a, r, 0.112), spot(b, r, 0.112), spot(b, l, 0.112), 0xfffaf0, "lit");
      bar(d, d + 0.24, x - 1.7, x + 1.7);
      for (const s of [-1, 1]) bar(d - 1.1, d, x + s * 1.58 - 0.12, x + s * 1.58 + 0.12);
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
  const arrows = new T.PlaneGeometry(5.7, 5).rotateX(-Math.PI / 2),
    glow = new T.MeshBasicMaterial({ map: pad, toneMapped: false });
  const lay = (at: T.Matrix4, laps?: number[]) => {
    const panel = new T.Mesh(arrows, glow);
    if (laps && laps.length < 3) panel.userData.laps = laps.join(",");
    panel.applyMatrix4(at);
    furniture.add(panel);
  };
  for (const p of pads) lay(frame(p.distance / length, p.lane, 0.165));
  for (const f of forks) for (const p of f.pads) lay(branchFrame(f, p.u, p.lane, 0.2), f.laps);
  furniture.add(mold.finish());
  dressRoad(kit, runs, furniture);
  art.decorate?.(furniture, frame, length);
  furniture.updateMatrixWorld(true);
  const flow = movingRoad(kit, road);
  const changing = bakeRoad(road, furniture);
  road.add(roadWear(kit, runs));
  // The streets on trial, see world.ts, have houses and a road and nothing else.
  const query = new URLSearchParams(window.location.search);
  const gate = trackId === "tokyo" && !query.has("grey") ? (await import("./tokyoGate")).nightNoodleGate(scene, runs) : undefined;
  const updateHoops = flightHoops(road);
  const feature = art.install?.(scene, { koi, print, shave, sails, balls });
  let shown = 0;
  return (time: number, lap: number, d: number) => {
    const now = Math.min(3, Math.max(1, lap));
    if (now !== shown) {
      shown = now;
      for (const { laps, group } of changing) group.visible = laps.includes(now);
    }
    updateHoops(d);
    flow(time);
    gate?.();
    feature?.(time, lap, d);
  };
}
/** Coins, painted on the road. */
export function paintPickup() {
  const size = 2.25;
  const map = canvas(256, 256, (c) => {
    const color = "#ffe83f";
    c.lineWidth = 11;
    c.fillStyle = "#0d0c22";
    c.strokeStyle = color;
    c.beginPath();
    c.arc(128, 128, 118, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = color;
    c.font = 'italic 900 203px "Barlow Condensed",sans-serif';
    c.textAlign = "center";
    c.fillText("C", 119, 198);
  });
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false, alphaTest: 0.3 });
  const geo = new T.PlaneGeometry(size, size * 1.3).rotateX(-Math.PI / 2);
  return (t: number, lane: number) => {
    const stamp = new T.Mesh(geo, mat);
    stamp.applyMatrix4(frame(t, lane, 0.156));
    return stamp;
  };
}
