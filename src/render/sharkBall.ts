import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ballRadius, grazeRadius, strikeRadius, type BankShot } from "../game/simulation/bankShot";
import { curve, laneHeight, routeLength } from "./course";

const ink = "#100936",
  orange = "#ff4e13",
  sun = "#ffdf23",
  cream = "#fffde5",
  ice = "#62ffed";
type Pen = CanvasRenderingContext2D;
function fill(c: Pen, color: string, path: string) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
}
function block(c: Pen, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function stamp(w: number, h: number, paint: (c: Pen) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  paint(el.getContext("2d")!);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A shark trapped behind a bank of chromed diving goggles. Highlights are
// printed, including the broken reflection of the stadium roof.
function chrome(c: Pen) {
  for (const [v, h, t] of [
    [0, 512, ink],
    [16, 405, "#3c3088"],
    [35, 225, "#79bbfe"],
    [105, 135, "#e5fdff"],
    [223, 81, "#3b3a91"],
    [248, 41, ink],
    [289, 69, "#1769c7"],
    [359, 22, ice],
    [384, 29, "#96a8e0"],
    [427, 58, "#474198"],
    [471, 21, "#87eeff"],
  ] as const)
    block(c, t, 0, v, 1024, h);
  for (let x = 0; x < 1024; x += 64) {
    block(c, ink, x, 46, 54, 22);
    block(c, cream, x, 82, 46, 19);
    block(c, orange, x, 385, 48, 22);
  }
  for (let x = 0; x < 2; ++x) {
    c.save();
    c.translate(256 + x * 512, 238);
    fill(c, ink, "M-156 20L-82 -39L0 -16L98 -44L156 5L92 120L0 156L-81 119Z");
    fill(c, orange, "M-110 38Q0 117 110 38L65 109L0 140L-77 100Z");
    fill(c, ink, "M-121 14Q0 76 121 14L60 92L0 116L-68 88Z");
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      fill(c, cream, "M8 64L38 61L27 94ZM48 58L84 44L64 80Z");
      fill(c, ink, "M8 -14L168 -89L121 -8L33 15Z");
      fill(c, sun, "M28 -13L129 -54L96 -15L36 0Z");
      fill(c, ink, "M53 -18L75 -29L58 -1Z");
      fill(c, cream, "M52 -76L104 -120L127 -111L74 -72Z");
      c.restore();
    }
    fill(c, cream, "M-129 -72L-109 -109L-48 -138L-73 -91Z");
    fill(c, ice, "M-45 -42L-8 -63L44 -55L13 -41Z");
    c.restore();
  }
}

// A cartridge of warning paint follows each captive ball. The mint strip
// spans the inner scoring interval measured in the same metres as physics.
function laneGuide(c: Pen) {
  const scale = 64,
    cx = 512;
  const outer = cx - grazeRadius * scale,
    inner = cx - strikeRadius * scale;
  block(c, ink, outer - 7, 89, inner - outer + 14, 900);
  block(c, ice, outer, 92, inner - outer, 894);
  for (let i = 0; i < 5; i++) {
    const x = (outer + inner) / 2 - 80,
      y = 982 - i * 159;
    c.save();
    c.translate(x, y);
    fill(c, ink, "M0 0V-69L81 -149L161 -69V0L81 -77Z");
    c.restore();
  }
  c.save();
  c.translate(cx, 193);
  for (const [radius, col] of [
    [199, ink],
    [186, orange],
    [165, sun],
    [157, ink],
  ] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
  }
  for (let n = 0; n < 16; n++) {
    c.rotate(Math.PI / 8);
    block(c, ink, -8, 171, 16, 23);
  }
  c.restore();
  for (let j = 0; j < 6; j++) {
    const y = 448 + j * 61;
    block(c, ink, cx - 83, y, 163, 41);
    block(c, orange, cx - 72, y + 2, 144, 28);
  }
}

// A cyan reflection can vanish against the water. Fold the reversed
// ink hull into the ball's indexed geometry to keep a single draw.
export function ballMesh() {
  const shell = new T.SphereGeometry(ballRadius, 32, 18);
  const line = shell.clone().scale(1.055, 1.055, 1.055);
  const idx = line.index!.array;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i];
    idx[i] = idx[i + 2];
    idx[i + 2] = a;
  }
  const count = 3 * shell.attributes.position.count;
  shell.setAttribute("color", new T.BufferAttribute(new Uint8Array(count).fill(255), 3, true));
  line.setAttribute("color", new T.BufferAttribute(new Uint8Array(count).fill(2), 3, true));
  const mesh = mergeGeometries([shell, line]);
  shell.dispose();
  line.dispose();
  return mesh;
}

export function installCabinet(scene: T.Scene, bank: BankShot) {
  const ball = new T.InstancedMesh(
    ballMesh(),
    new T.MeshBasicMaterial({ map: stamp(1024, 512, chrome), toneMapped: false, vertexColors: true }),
    6,
  );
  const glow = new T.InstancedMesh(
    new T.PlaneGeometry(16, 16).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: stamp(1024, 1024, laneGuide),
      toneMapped: false,
      alphaTest: 0.46,
      side: T.DoubleSide,
    }),
    6,
  );
  ball.name = "Shark balls";
  glow.name = "Carom lamps";
  for (const group of [ball, glow]) {
    group.frustumCulled = false;
    group.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.count = 0;
    scene.add(group);
  }
  const stations = bank.rows.map((row) => {
    const t = row.d / routeLength(),
      center = curve.getPointAt(t),
      axis = curve.getTangentAt(t);
    const frame = new T.Matrix4().makeRotationY(Math.atan2(-axis.x, -axis.z));
    return frame.setPosition(center.x, laneHeight(t) + 0.04, center.z);
  });
  const pad = new T.Matrix4(),
    spin = new T.Matrix4(),
    arm = new T.Matrix4();
  const flash = new T.Color(0xffd331),
    plain = new T.Color(0xffffff);
  const length = routeLength();
  // Each station sits on a flat straight for 12 m either side. The
  // shuttle rolls by exactly its lateral displacement divided by radius.
  return (time: number, lap: number, d: number) => {
    let count = 0;
    const at = d > length - 175 ? d - length : d;
    for (let i = 0; i < 3; i++) {
      const row = bank.rows[i];
      if (row.d - at > 176 || row.d - at < -18) continue;
      const n = row.twin ? 2 : 1;
      for (let j = 0; j < n; j++) {
        const lane = bank.laneAt(i, time, lap - 1) * (j ? -1 : 1);
        pad
          .makeRotationZ(lane < 0 ? Math.PI : 0)
          .setPosition(lane, 0.14, 5)
          .premultiply(stations[i]);
        glow.setMatrixAt(count, pad);
        glow.setColorAt(count, row.flash > 0 ? flash : plain);
        arm.makeTranslation(lane, ballRadius, 0).premultiply(stations[i]);
        spin.makeRotationZ(-(lane - Math.sign(lane) * 8.3) / ballRadius).premultiply(arm);
        ball.setMatrixAt(count, spin);
        ++count;
      }
    }
    ball.count = glow.count = count;
    ball.visible = glow.visible = count > 0;
    if (count > 0) {
      ball.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
      glow.instanceColor!.needsUpdate = true;
    }
  };
}
