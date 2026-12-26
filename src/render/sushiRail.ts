import * as T from "three";
import { plates, target, offset, radius, type Express } from "../game/simulation/sushiRun";
import { curve, laneHeight, routeLength } from "./course";

// The painted belt moves in the direction of travel. The white rails
// bracket the exact pickup width at the arrowhead.
function belt() {
  const bitmap = document.createElement("canvas");
  bitmap.width = 256;
  bitmap.height = 512;
  const c = bitmap.getContext("2d")!;
  c.fillStyle = "#140f38";
  c.fillRect(0, 0, 256, 512);
  for (const x of [7, 240]) {
    c.fillStyle = "#fff7db";
    c.fillRect(x, 0, 9, 512);
    c.fillStyle = "#ff4f39";
    for (let i = 0; i < 8; i++) c.fillRect(x, i * 64, 9, 32);
  }
  for (let y = 0; y < 512; y += 128) {
    c.beginPath();
    c.moveTo(28, y + 60);
    c.lineTo(128, y + 4);
    c.lineTo(228, y + 60);
    c.lineTo(228, y + 112);
    c.lineTo(128, y + 56);
    c.lineTo(28, y + 112);
    c.fillStyle = "#c1fd32";
    c.fill();
    c.fillStyle = "#fff7ee";
    c.fillRect(115, y + 69, 26, 26);
  }
  const texture = new T.CanvasTexture(bitmap);
  texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

// The low camera foreshortens the belts at 50 m. Hang a punched salmon
// ticket over each active lane and pull it up as the front axle arrives.
function ticket() {
  const bitmap = document.createElement("canvas");
  bitmap.width = bitmap.height = 256;
  const c = bitmap.getContext("2d")!;
  const poly = (color: string, ...xy: number[]) => {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.closePath();
    c.fill();
  };
  const soy = "#120e31", rice = "#fff6dd", wasabi = "#caff19";
  poly(soy, 3,23, 253,2, 238,167, 128,248, 16,169);
  poly(wasabi, 13,32, 243,13, 228,161, 128,231, 25,163);
  poly(soy, 25,42, 232,26, 218,155, 128,204, 36,155);
  poly(rice, 60,113, 194,99, 179,142, 72,151);
  poly("#ff513a", 42,116, 68,68, 178,54, 212,96);
  for (const x of [62,101,157]) {
    const y = 111 - (x-62)*0.114;
    poly(rice, x,y, x+14,y-42, x+25,y-43, x+10,y-1);
  }
  poly(soy, 106,59, 140,55, 144,150, 113,154);
  poly(wasabi, 96,159, 161,154, 128,184);
  const texture = new T.CanvasTexture(bitmap);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function expressRail(scene: T.Scene, run: Express) {
  const map = belt();
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(2 * radius, 12),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide, toneMapped: false }), 6);
  mesh.name = "Maki • Prawn Express";
  const matrices = plates.flatMap(d => [-offset, offset].map(lane => {
    const t = (d - 5.6) / routeLength();
    const axis = curve.getTangentAt(t);
    const p = curve.getPointAt(t);
    const matrix = new T.Matrix4().makeRotationY(Math.atan2(-axis.x, -axis.z));
    matrix.multiply(new T.Matrix4().makeRotationX(-Math.PI / 2));
    return matrix.setPosition(p.x - lane * axis.z, laneHeight(t, lane) + 0.115, p.z + lane * axis.x);
  }));
  const flags = new T.InstancedMesh(new T.PlaneGeometry(2.2, 2.2),
    new T.MeshBasicMaterial({ map: ticket(), alphaTest: 0.4, toneMapped: false }), 6);
  flags.name = "Maki • lane tickets";
  const placards = matrices.map(mat => mat.clone().multiply(new T.Matrix4().makeRotationX(Math.PI/2))
    .multiply(new T.Matrix4().makeTranslation(0, 2.1, -5.6)));
  scene.add(mesh, flags);
  let last = -1;
  return (time: number) => {
    map.offset.y = -time * 0.72;
    const lap = Math.max(0, run.local.lap);
    const next = run.d > 1000 ? 0 : run.local.next;
    const visibleLap = run.d > 1000 ? Math.min(2, lap + 1) : lap;
    const pattern = visibleLap * 4 + next;
    if (pattern === last) return;
    last = pattern;
    mesh.count = 0;
    flags.count = 0;
    for (let i = 0; i < plates.length; i++) {
      const lane = target(i, visibleLap);
      for (let j = 0; j < 2; ++j) {
        if (lane && (lane < 0) !== (j === 0)) continue;
        const slot = 2 * i + j;
        mesh.setMatrixAt(mesh.count++, matrices[slot]);
        if (i >= next) flags.setMatrixAt(flags.count++, placards[slot]);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    flags.visible = flags.count > 0;
    flags.instanceMatrix.needsUpdate = true;
    flags.computeBoundingSphere();
  };
}
