import * as T from "three";
import { mergeItem } from "./racerBatch";
import { createMechanic, animateMechanic } from "./karts";

// The shop is fitted inside a split drink can. Paint the label upside-down,
// leaving the metal, pull tab and folded lips as physical pieces.
function print() {
  const canvas = document.createElement("canvas");
  const mobile=matchMedia("(pointer:coarse)").matches
  canvas.width=mobile?1023:1536
  canvas.height=mobile?341:512
  const c = canvas.getContext("2d")!;
  c.scale(canvas.width/3072,canvas.height/1024);
  c.fillStyle = "#ff4863";
  c.fillRect(0, 0, 3072, 1024);
  c.fillStyle = "#b00d40";
  for (let i = 0; i < 3072; i += 16)
    for (let j = 0; j < 1024; j += 16) {
      c.beginPath();
      c.arc(i + (j % 32 ? 8 : 0), j, Math.min(7, j * 0.01), 0, Math.PI * 2);
      c.fill();
    }
  c.translate(3072, 1024);
  c.rotate(Math.PI);
  c.fillStyle = "#e72450";
  for (let i = 0; i < 20; i++) {
    const a = i * 0.314;
    c.beginPath();
    c.moveTo(1540, 610);
    c.lineTo(1540 + 1800 * Math.cos(a), 610 + 1800 * Math.sin(a));
    c.lineTo(1540 + 1800 * Math.cos(a + 0.135), 610 + 1800 * Math.sin(a + 0.135));
    c.fill();
  }
  c.save();
  c.translate(1540, 620);
  c.rotate(-0.13);
  c.fillStyle = "#ff8391";
  c.font = 'italic 900 395px "Barlow Condensed",sans-serif';
  c.textAlign = "center";
  c.fillText("CICADA", 0, 90);
  c.font = 'italic 900 100px "Barlow Condensed",sans-serif';
  c.fillText("S O D A    ★    3 5 5  m L", 0, 214);
  c.restore();
  for (const x of [380, 2260]) {
    c.save();
    c.translate(x, 336);
    c.rotate(-0.04);
    c.fillStyle = "#9f1943";
    c.fillRect(0, 0, 368, 385);
    c.fillStyle = "#ff8092";
    c.fillRect(12, 12, 344, 361);
    c.fillStyle = "#af1944";
    c.font = 'italic 900 58px "Barlow Condensed",sans-serif';
    c.fillText("CANE SUGAR", 26, 68);
    c.fillRect(22, 82, 320, 9);
    for (let i = 0; i < 60; i++) c.fillRect(25 + i * 5, 108, 1 + ((i * 13) % 4), 176);
    c.font = 'bold 30px "Barlow"';
    c.fillText("0 1337 35   04 13 7", 31, 344);
    c.restore();
  }
  c.setTransform(canvas.width / 3072, 0, 0, canvas.height / 1024, 0, 0);
  for (const y of [40, 900]) {
    c.fillStyle = "#930c36";
    c.fillRect(0, y, 3072, 25);
    c.fillStyle = "#ffad9d";
    c.fillRect(0, y + 26, 3072, 8);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function basic(color: number) {
  return new T.MeshBasicMaterial({ color, side: T.DoubleSide });
}
function ring(parent: T.Object3D, r: number, w: number, h: number, y: number, color: number) {
  const mesh = new T.Mesh(new T.CylinderGeometry(r, r, h, 80, 1, true), basic(color));
  mesh.position.y = y;
  parent.add(mesh);
  const top = new T.Mesh(new T.RingGeometry(r - w, r, 80), basic(color));
  top.rotation.x = -Math.PI / 2;
  top.position.y = y + h * 0.5;
  parent.add(top);
}
function hardware(group: T.Group) {
  const geo = mergeItem(group);
  geo.deleteAttribute("normal");
  geo.deleteAttribute("styleMask");
  return new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
}
function tab() {
  const s = new T.Shape();
  s.moveTo(-0.69, -0.59);
  s.bezierCurveTo(-0.8, -1.59, 0.8, -1.59, 0.69, -0.59);
  s.lineTo(0.53, 0.79);
  s.bezierCurveTo(0.49, 1.52, -0.49, 1.52, -0.53, 0.79);
  s.closePath();
  const hole = new T.Path();
  hole.absellipse(0, -0.55, 0.48, 0.47, 0, 2 * Math.PI);
  s.holes.push(hole);
  const key = new T.Path();
  key.absellipse(0, 0.68, 0.36, 0.29, 0, 2 * Math.PI);
  s.holes.push(key);
  const m = new T.Mesh(
    new T.ExtrudeGeometry(s, { depth: 0.036, bevelThickness: 0.01, bevelSize: 0.014, bevelSegments: 1 }),
    [basic(0xf4c9ac), basic(0x553e55)],
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
function legs() {
  const body = new T.Group();
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const leg = new T.Group();
      const segments = [
        new T.Vector3(1.52, 0, 0),
        new T.Vector3(2.1, 0.62, 0),
        new T.Vector3(2.42, -0.63, 0),
      ];
      for (let j = 0; j < 2; j++) {
        const a = segments[j],
          b = segments[j + 1],
          t = new T.Mesh(
            new T.CylinderGeometry(j ? 0.022 : 0.092, 0.105, a.distanceTo(b), 6),
            basic(j ? 0x110823 : 0xffd92c),
          );
        t.position.lerpVectors(a, b, 0.5);
        t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        leg.add(t);
      }
      leg.rotation.y = i * 0.62 - 0.62 + (side === 1 ? Math.PI : 0);
      body.add(leg);
    }
  return body;
}
export function tab13(stage: T.Scene, kit: T.Group, stand: T.Group, reward: () => void) {
  const wall = new T.CylinderGeometry(4.25, 4.25, 4.46, 100, 1, true, -Math.PI / 2, Math.PI);
  // The inside of a cylinder sees the label from the reverse side.
  const uv = wall.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const shell = new T.Mesh(wall, new T.MeshBasicMaterial({ map: print(), side: T.BackSide }));
  shell.position.y = 1.98;
  stage.add(shell);
  const can = new T.Group(), platform = new T.Group();
  for (const [y, h, color] of [
    [-0.31, 0.35, 0x1d122c],
    [-0.07, 0.13, 0x87516c],
    [0.03, 0.06, 0xffbda0],
    [0.1, 0.08, 0x381329],
    [0.17, 0.05, 0xff8790],
    [3.45, 0.18, 0x3e1c39],
    [3.39, 0.03, 0xffb293],
  ]) {
    ring(can, 4.24, 0.06, h, y, color);
  }
  const floor = new T.Mesh(new T.CircleGeometry(7, 96), basic(0x25142e));
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.y = -0.31;
  can.add(floor);
  for (const radius of [2.68, 2.8, 3.92]) ring(can, radius, 0.045, 0.05, -0.286, 0x7d4763);
  stage.add(hardware(can));
  ring(platform, 2.19, 0.14, 0.26, -0.15, 0x0c0719);
  ring(platform, 2.18, 0.09, 0.05, -0.065, 0xfc335c);
  const pin = tab();
  pin.position.set(1.49, 0.014, 0.24);
  pin.rotation.z = -1.18;
  pin.scale.setScalar(0.67);
  stand.add(pin);
  const rivet = new T.Mesh(new T.CylinderGeometry(0.114, 0.114, 0.15, 20), basic(0x895676));
  rivet.position.set(1.48, 0.052, 0.24);
  platform.add(rivet);
  stand.add(hardware(platform));
  const mech = createMechanic(kit);
  mech.position.set(-2.24, -0.27, 0.28);
  mech.rotation.y = -0.56;
  stage.add(mech);
  const tip = mech.getObjectByName("TorchTip")!;
  const sparks = new T.InstancedMesh(new T.ConeGeometry(0.027, 0.32, 3), basic(0xffffff), 18);
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sparks.frustumCulled = false;
  stage.add(sparks);
  const spark = new T.Object3D();
  for (let i = 0; i < sparks.count; i++) {
    sparks.setColorAt(i, new T.Color(i % 2 === 0 ? 0xffdd2f : 0xffffff));
  }
  const walker = legs();
  stand.add(walker);
  let clacks = 0,
    flip = 0,
    travel = 0,
    walk = 0,
    time = 0;
  function tap() {
    clacks++;
    if (clacks % 3 === 0) {
      flip = 5;
      reward();
    } else flip = 0.31;
  }
  function turn(dx: number) {
    travel += dx;
    if (Math.abs(travel) > Math.PI * 2 && walk <= 0) {
      travel = 0;
      walk = 7;
      reward();
    }
  }
  const ray = new T.Raycaster();
  function touch(x: number, y: number, cam: T.Camera) {
    ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
    if (ray.intersectObject(mech, true).length) tap();
  }
  function tick(dt: number) {
    time += dt;
    walk = Math.max(0, walk - dt);
    flip = Math.max(0, flip - dt);
    animateMechanic(mech, dt);
    const a = Math.min(1, Math.max(0, flip - 0.34) * 5, Math.max(0, 5 - flip) * 4);
    mech.rotation.z = a * Math.PI;
    mech.position.y = -0.27 + a * 2.75 + (flip > 0 ? 0.12 * Math.sin(flip * 20) : 0);
    tip.getWorldPosition(sparks.position);
    sparks.visible = flip > 0 || Math.sin(time * 3.1) > 0.55;
    if (sparks.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const d = (time * 2.9 + i * 0.16) % 1;
        spark.rotation.z = i * 2.4;
        spark.position.set(-Math.sin(i * 2.4) * d * 0.61, Math.cos(i * 2.4) * d * 0.56 - d * d * 0.55, 0);
        spark.scale.setScalar((1 - d) * (flip > 0 ? 1.9 : 1));
        spark.updateMatrix();
        sparks.setMatrixAt(i, spark.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
    walker.visible = walk > 0;
    const height = Math.min(1, walk * 4, (7 - walk) * 5);
    stand.position.y = height * (0.42 + 0.07 * Math.sin(10 * time));
    if (walker.visible) {
      for (let i = 0; i < walker.children.length; i++) {
        walker.children[i].rotation.z = 0.09 * Math.sin(time * 10 + i * 3.14);
      }
    }
    return walk > 0
      ? "I kept the legs. Just in case."
      : flip > 0.34
        ? "Ceiling rates are double."
        : flip > 0
          ? "Oi!"
          : "";
  }
  return { turn, touch, tick, tap };
}
