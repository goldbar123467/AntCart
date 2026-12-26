import type { PrintRun } from "../game/simulation/printRun";
import type { ShaveRun } from "../game/simulation/shaveRun";
import type { SailRun } from "../game/simulation/sailRun";
import { silkBanner, silkRoad } from "./silkPrint";
import { installWhiskers } from "./sailSnatch";
import { installCabinet } from "./sharkBall";
import { enamel, poolBanner } from "./poolPrint";
import type { BankShot } from "../game/simulation/bankShot";
import { iceBanner, iceRoad } from "./icePrint";
import { installShavings } from "./iceBurst";
import { installPress, pressRoad, pressBanner } from "./pressInk";
import { flightHoops } from "./flightHoops";
import { springRoad, springsBanner } from "./onsenPrint";
import { installSprings } from "./onsenWorks";
import type { KoiCurrent } from "../game/simulation/koiCurrent";
import { dockAsphalt, installYuzuWorks, yuzuTape } from "./yuzuWorks";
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
  water,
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
function tarmac(narrow: boolean, glazed = false) {
  const rand = mulberry32(507);
  const res = narrow ? 512 : 1024;
  const texture = canvas(res, res * 2, (c) => {
    c.scale(res / 1536, res / 1536);
    if (trackId === "tilt") return enamel(c, narrow, rand);
    if (trackId === "loom") return silkRoad(c, narrow, rand);
    if (trackId === "ice") return iceRoad(c, narrow, rand, glazed);
    if (trackId === "press") return pressRoad(c, narrow, rand);
    if (trackId === "onsen") return springRoad(c, narrow, rand);
    if (trackId === "yuzu") return dockAsphalt(c, narrow, rand);
    const metro = trackId === "metro",
      roof = trackId === "roof";
    c.fillStyle = metro ? "#48465a" : roof ? "#181735" : narrow ? "#393344" : "#302e47";
    c.fillRect(0, 0, 1536, 3072);
    for (let i = 0; i < 34; i++) {
      c.fillStyle = i % 3 ? "#27293d" : "#38364c";
      c.globalAlpha = 0.39;
      const x = rand() * 1600 - 130,
        y = rand() * 3072;
      c.fillRect(x, y, rand() * 440 + 30, rand() * 190);
      c.fillStyle = "#11172a";
      c.fillRect(x, y, 110, 3);
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 73000; i++) {
      c.fillStyle = rand() < 0.5 ? "#10102440" : "#ece4ff25";
      c.fillRect(rand() * 1536, rand() * 3072, 1 + rand() * 4, rand() * 2.7);
    }
    for (let s = 0; s < 2; s++) {
      c.save();
      if (s) {
        c.translate(1536, 0);
        c.scale(-1, 1);
      }
      c.fillStyle = "#131530";
      c.fillRect(0, 0, 78, 3072);
      c.fillStyle = "#6b6a7c";
      c.fillRect(12, 0, 45, 3072);
      for (let y = 0; y < 3072; y += 12) {
        c.fillStyle = y % 768 < 124 ? "#14152e" : "#53526b";
        c.fillRect(15, y, 40, y % 768 < 124 ? 7 : 1);
      }
      const neon = metro ? (s ? "#ff9b21" : "#00d8ac") : s ? "#ff357f" : "#17dbed";
      const wet = c.createLinearGradient(69, 0, 488, 0);
      wet.addColorStop(0, neon + "5a");
      wet.addColorStop(1, neon + "00");
      c.fillStyle = wet;
      c.fillRect(69, 0, 430, 3072);
      for (let i = 0; i < 860; i++) {
        c.fillStyle = rand() < 0.55 ? neon + "22" : "#16132a47";
        c.fillRect(65 + rand() ** 3 * 302, rand() * 3072, rand() * 135 + 12, rand() * 5 + 1);
      }
      c.fillStyle = "#e7dce4";
      c.fillRect(103, 0, 7, 3072);
      for (let y = 0; y < 3072; y += 256) {
        c.fillStyle = y % 512 === 0 ? "#c9c7c4" : "#b6b9cb";
        if (!narrow) c.fillRect(407, y, 9, 117);
        c.fillStyle = neon;
        c.fillRect(74, y, 16, 224);
      }
      for (let i = 0; i < 6; i++) {
        const x = 270 + rand() * 465,
          y = rand() * 3072;
        c.beginPath();
        c.moveTo(x, y);
        for (let k = 0; k < 10; k++) c.lineTo(x + rand() * 43 - 20 + k * 7, y + k * 14);
        c.lineWidth = 2;
        c.strokeStyle = "#111327";
        c.stroke();
      }
      c.restore();
    }
    if (roof) {
      for (let i = 0; i < 36; i++) {
        const x = rand() * 1460,
          y = rand() * 3072,
          tint = ["#3afaff", "#fe399f", "#877eff", "#a9cbdf"][i % 4];
        const w = 45 + rand() * 150;
        for (let k = 0; k < 85; k++) {
          c.fillStyle = tint + (k < 15 ? "34" : "17");
          c.fillRect(x + rand() * w * 0.4, y + k * 3.9, w * (1 - k / 95) * rand(), 1 + rand() * 3.5);
        }
      }
      if (narrow) {
        c.fillStyle = "#38384b";
        c.fillRect(224, 0, 1090, 3072);
        for (let y = 0; y < 3072; y += 23) {
          c.fillStyle = "#15152d";
          c.fillRect(226, y, 1084, 8);
        }
      }
    }
    if (metro) {
      for (let y = 0; y < 3072; y += 192) {
        c.fillStyle = "#14172c60";
        c.fillRect(0, y, 1536, 4);
        c.fillStyle = "#9e93a550";
        c.fillRect(0, y + 4, 1536, 3);
      }
    }
    c.fillStyle = "#cf9b54";
    if (!narrow) for (const x of [754, 775]) c.fillRect(x, 0, 6, 3072);
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = "#22213555";
      c.fillRect(rand() * 1536, rand() * 3072, rand() * 16, rand() * 5);
    }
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

export async function installRoad(
  scene: T.Scene, road: T.Group, koi?: KoiCurrent, print?: PrintRun, shave?: ShaveRun, sails?: SailRun,
  balls?: BankShot,
) {
  await document.fonts.load('italic 900 48px "Barlow Condensed"');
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
  };
  if (trackId === "metro")
    Object.assign(palette, {
      Fluoro: 0xdcfffd,
      Tunnel: 0x19162a,
      Platform: 0x726875,
      Rose: 0xff9715,
      Cyan: 0x1be6aa,
      Concrete: 0x413c4f,
      Edge: 0x696075,
      Girders: 0x0e0e1f,
    });
  if (trackId === "tilt")
    Object.assign(palette, {
      TiltOrange: 0xff6223, TiltBlue: 0x1937a7, TiltIvory: 0xfff4cb, TiltChrome: 0xbce8f2,
      Gold: 0xffd21e, Rose: 0xff5324, Cyan: 0x48ffdb, Concrete: 0x546bba,
      Edge: 0xfff6c2, Apron: 0x255ac0, Girders: 0x150934,
    });
  if (trackId === "loom")
    Object.assign(palette, {
      LoomRed: 0xff3c24,
      LoomBlue: 0x343ab1,
      LoomSilk: 0xfff4c2,
      Gold: 0xffc51e,
      Rose: 0xff4727,
      Cyan: 0x38ecfa,
      Concrete: 0x6259a3,
      Edge: 0xffcf40,
      Apron: 0x622b57,
      Girders: 0x160e3d,
    });
  if (trackId === "ice")
    Object.assign(palette, {
      IceBlue: 0x28d6ff,
      IceJam: 0xf2256b,
      IceMilk: 0xfff5c9,
      Rose: 0xff326b,
      Cyan: 0x17d3fe,
      Concrete: 0x648dd5,
      Edge: 0xe8ffff,
      Apron: 0x554798,
      Girders: 0x22194c,
    });
  if (trackId === "press")
    Object.assign(palette, {
      PressPink: 0xff0980,
      PressBlue: 0x009ee8,
      Stock: 0xfff1b9,
      Rose: 0xff227a,
      Cyan: 0x0bf0fe,
      Concrete: 0x8d83af,
      Edge: 0xfff6da,
      Apron: 0x43377e,
      Girders: 0x191031,
    });
  if (trackId === "yuzu")
    Object.assign(palette, {
      Rind: 0xff670f,
      Juice: 0xffc11a,
      Pith: 0xfffacf,
      Rose: 0xff5a24,
      Cyan: 0x1cdcf9,
      Concrete: 0x6999aa,
      Edge: 0xffefca,
      Apron: 0x366074,
      Girders: 0x172741,
    });
  if (trackId === "onsen")
    Object.assign(palette, {
      KoiRed: 0xff4b32,
      KoiBlue: 0x067792,
      Pith: 0xfff9d9,
      Bamboo: 0x98b93e,
      BambooGold: 0xeeb64b,
      Rose: 0xff573b,
      Cyan: 0xffdc77,
      Concrete: 0x7b5064,
      Edge: 0xffefd4,
      Girders: 0x311938,
      Apron: 0x512f48,
    });
  road.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const id = o.userData.channel ?? o.name;
    if (id === "Collision") {
      o.visible = false;
      return;
    }
    const custom = specialMaterial(id, o);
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
      mat.map = tarmac(id === "Service", id === "Glaze");
      o.material = mat;
      o.receiveShadow = true;
    } else {
      o.material = new T.MeshBasicMaterial({ color: palette[id], side: T.DoubleSide, toneMapped: false });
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
  sign(
    0,
    0,
    9.2,
    width + 2.6,
    balls ? canvas(1536, 256, poolBanner) :
    sails ? canvas(1536, 256, silkBanner) : trackId === "ice" ? canvas(1536, 256, iceBanner) : trackId === "press"
      ? canvas(1536, 256, pressBanner)
      : trackId === "onsen"
        ? canvas(1536, 256, springsBanner)
        : trackId === "yuzu"
          ? canvas(1536, 256, yuzuTape)
          : plate(
              trackId === "roof"
                ? "SKYLINE  //  02"
                : trackId === "metro"
                  ? "METRO  //  03"
                  : "ANTCARTS  //  07",
              "#ceff11",
              true,
            ),
  );
  sign(
    cutIn - 0.019,
    0,
    8.1,
    width + 2.8,
    balls ? canvas(1536, 256, (c) => poolBanner(c, true)) :
    sails ? canvas(1536, 256, (c) => silkBanner(c, true)) :
    trackId === "ice" ? canvas(1536, 256, (c) => iceBanner(c, true)) : trackId === "press"
      ? canvas(1536, 256, (c) => pressBanner(c, true))
      : trackId === "onsen"
        ? canvas(1536, 256, (c) => springsBanner(c, true))
        : trackId === "yuzu"
          ? plate("↖  FIZZ CUT      /      MAIN  ↗", "#ff8217")
          : plate("↖  EXPRESS      /      MAIN  ↗", "#ff357e"),
  );
  if (trackId === "roof")
    for (const j of jumps) sign((j - 17) / 512, 0, 8.4, 28.6, plate("↑    SKY JUMP    ↑", "#18eeff"));

  sign((flight.ramp - 3) / routeLength(), 0, 10.1, width + 2.8, sail());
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
  for (const bend of balls ? [0.297, 0.422, 0.474, 0.557, 0.646, 0.852, 0.923] :
    sails ? [0.065, 0.332, 0.493, 0.593, 0.698, 0.764, 0.837, 0.906] :
    trackId === "ice" ? [0.309, 0.44, 0.7, 0.868, 0.939] : trackId === "press"
    ? [0.244, 0.345, 0.441, 0.747, 0.816, 0.877]
    : trackId === "onsen"
      ? [0.247, 0.299, 0.415, 0.445, 0.568, 0.621, 0.912]
      : trackId === "yuzu"
        ? [0.19, 0.22, 0.5, 0.78, 0.81, 0.94]
        : trackId === "roof"
          ? [0.19, 0.255, 0.794]
          : trackId === "metro"
            ? [0.23, 0.295, 0.749]
            : [0.226, 0.252, 0.402, 0.625, 0.853]) {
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
  for (const [t, dir, n] of balls ? [
    [0.264,-1,12], [0.400,1,5], [0.448,-1,4], [0.512,-1,12],
    [0.632,1,5], [0.840,-1,3], [0.872,1,3], [0.896,-1,9],
  ] : sails ? [
    [0.038, 1, 6], [0.297, -1, 8], [0.475, 1, 4], [0.546, -1, 9],
    [0.675, 1, 3], [0.733, -1, 7], [0.820, 1, 4], [0.864, -1, 11],
  ] : trackId === "ice"
    ? [
        [0.028, -1, 3], [0.071, 1, 5], [0.134, -1, 5], [0.21, 1, 4],
        [0.289, -1, 10], [0.405, 1, 8], [0.501, -1, 3], [0.686, -1, 7],
        [0.85, 1, 6], [0.908, -1, 6],
      ]
    : trackId === "press"
    ? [
        [0.211, -1, 8],
        [0.319, 1, 8],
        [0.42, -1, 8],
        [0.716, -1, 8],
        [0.793, 1, 7],
        [0.853, -1, 8],
      ]
    : trackId === "onsen"
      ? [
          [0.105, 1, 3],
          [0.238, 1, 13],
          [0.384, -1, 14],
          [0.525, 1, 15],
          [0.685, 1, 6],
          [0.881, 1, 9],
        ]
      : trackId === "yuzu"
        ? [
            [0.069, 1, 7],
            [0.145, -1, 16],
            [0.445, -1, 13],
            [0.615, 1, 8],
            [0.714, -1, 18],
            [0.879, 1, 6],
            [0.937, -1, 6],
          ]
        : trackId === "roof"
          ? [
              [0.16, -1, 14],
              [0.387, 1, 5],
              [0.713, -1, 14],
            ]
          : trackId === "metro"
            ? [
                [0.153, 1, 21],
                [0.665, 1, 12],
                [0.84, -1, 9],
              ]
            : [
                [0.176, 1, 15],
                [0.377, 1, 7],
                [0.566, -1, 11],
                [0.804, -1, 14],
              ]) {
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
  if (print) {
    const post = new T.MeshBasicMaterial({ color: 0x191031, toneMapped: false });
    const platen = new T.MeshBasicMaterial({ color: 0xffc91d, toneMapped: false });
    for (const side of [-1, 1]) {
      for (const [bar, x, h] of [
        [post, 13.45, 18],
        [platen, 13.45, 7],
      ] as const) {
        const trim = bar === platen;
        const mesh = new T.Mesh(new T.BoxGeometry(trim ? 0.67 : 1.72, h, trim ? 1.9 : 1.6), bar);
        mesh.applyMatrix4(frame(236 / length, side * x, trim ? 4.6 : 5.2));
        mesh.translateZ(trim ? -0.91 : -1.1);
        furniture.add(mesh);
      }
    }
  }
  furniture.updateMatrixWorld(true);
  bakeRoad(road, furniture);
  const updateHoops = flightHoops(road);
  const feature = balls ? installCabinet(scene, balls) :
    sails ? installWhiskers(scene, sails) : shave ? installShavings(scene, shave) : print
    ? installPress(scene, print)
    : koi
      ? installSprings(scene, koi)
      : trackId === "yuzu"
        ? installYuzuWorks(scene)
        : undefined;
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
