import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { curve, routeLength, laneHeight, trackId, tunnel, flight } from "./course";
import { model, ink, Batch } from "./alleyGeometry";
import { bakeStatic } from "./alleyBatches";
import { mulberry32 } from "../game/random";

function label(word: string, bg: string, fg: string, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const c = canvas.getContext("2d")!;
  c.fillStyle = bg;
  c.fillRect(0, 0, 1024, 192);
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.fillStyle = fg;
  c.font = "italic 900 158px Impact, 'Barlow Condensed', sans-serif";
  c.fillText(word, 512, 93, 991);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map, toneMapped: false }));
}

function flood(size: number) {
  const points: number[] = [],
    rand = mulberry32(777);
  for (let i = 0; i < 650; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    points.push(side * (size + rand() * 2.71), rand() * 23, rand() * 7 - 3.5);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
 uniform float time;
 varying float bright;
 void main(){
   vec3 p=position;
   p.y=mod(p.y-time*19.,23.);
   p.x+=.33*sin(p.y*.4+position.z);
   vec4 q=modelViewMatrix*vec4(p,1.);
   bright=.36+fract(position.y*4.)*.58;
   gl_PointSize=clamp((110.+bright*340.)/max(-q.z,.01),1.,86.);
   gl_Position=projectionMatrix*q;
 }`,
    fragmentShader: `
 varying float bright;
 void main(){
   vec2 q=gl_PointCoord-.5;
   if(length(q*vec2(3.4,1.))>.49)discard;
   gl_FragColor=vec4(.29*bright,.83,1.,bright);
 }`,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  return new T.Points(geo, mat);
}

/** Household salvage refitted as working colony infrastructure. Mesh pivots
 * in the source kit are local to each mechanism, including moving parts. */
export async function installLandmark(scene: T.Scene) {
  const kit = (
    await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/assets/props/salvage.glb")
  ).scene;
  kit.updateMatrixWorld(true);
  const mats = ink();
  const cache = new Map<string, T.BufferGeometry>();
  const anchor = new T.Group(),
    length = routeLength();
  const dist = trackId === "tokyo" ? 164 : trackId === "roof" ? 75 : 564;
  const t = dist / length,
    p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  anchor.position.copy(p).setY(laneHeight(t));
  anchor.rotation.y = Math.atan2(-f.x, -f.z);
  scene.add(anchor);
  function part(name: string, x: number, y: number, z: number, parent: T.Object3D = anchor) {
    const g = cache.get(name) ?? model(kit.getObjectByName(name)!);
    cache.set(name, g);
    const shape = new T.Mesh(g, mats);
    shape.position.set(x, y, z);
    parent.add(shape);
    return shape;
  }
  function instances(name: string, count: number, parent: T.Object3D = anchor) {
    const mesh = new T.InstancedMesh(model(kit.getObjectByName(name)!), mats, count);
    parent.add(mesh);
    return mesh;
  }
  const last = new T.Group(),
    early = new T.Group();
  anchor.add(last, early);
  last.visible = false;
  function caption(
    parent: T.Object3D,
    word: string,
    bg: string,
    fg: string,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
  ) {
    const obj = label(word, bg, fg, w, h);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  let motion: (dt: number, time: number, lap: number) => void;
  if (trackId === "tokyo") {
    part("Radio", 0, 0, 0);
    const reels = instances("Reel", 2),
      workers = instances("Worker", 5),
      local = new T.Matrix4();
    const staff = [-7.1, -4.42, 0.73, 4.26, 7.86];
    let angle = 0;
    const ribbons: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = [];
    caption(anchor, "FM 88.8   //   COLONY", "#ffd796", "#3c162b", 19.36, 3.15, 0, 21.86, 2.9);
    caption(early, "ON AIR", "#120e25", "#ffc557", 5.94, 2.87, 0, 16, 3.16);
    caption(last, "SIDE B", "#ff284a", "#fff7d2", 5.94, 2.87, 0, 16, 3.16);

    for (const s of [-1, 1]) {
      const curve = new T.CatmullRomCurve3(
        [
          [8, 12.4, 3.96],
          [14, 11, 7],
          [15, 6.4, 19],
          [12.1, 9, 26],
          [11.9, 13.5, 23],
          [14.6, 16.2, 16],
          [16.6, 8.1, 1],
          [15.3, 2.8, -16],
        ].map(([x, y, z]) => new T.Vector3(x * s, y, z)),
      );
      const ribbon = new T.Mesh(
        new T.TubeGeometry(curve, 74, 0.32, 6),
        new T.MeshBasicMaterial({ color: 0xff2883, toneMapped: false }),
      );
      last.add(ribbon);
      ribbons.push(ribbon);
    }
    const stripe = new T.Mesh(
      new T.PlaneGeometry(5.2, 19).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0xff116e, transparent: true, opacity: 0.58, toneMapped: false }),
    );
    stripe.position.set(-5, 0.096, -0.5);
    last.add(stripe);
    bakeStatic(last, ribbons, "Radio tape");
    const chasers = new T.Group();
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) {
        const mesh = new T.Mesh(
          new T.BoxGeometry(2.6, 0.042, 0.51),
          new T.MeshBasicMaterial({ color: 0xffebd2, toneMapped: false }),
        );
        mesh.rotation.y = -s * 0.45;
        mesh.position.set(-5 + 1.12 * s, 0.137, i * 2.85 - 8.24);
        chasers.add(mesh);
      }
    last.add(chasers);
    bakeStatic(
      chasers,
      chasers.children.slice() as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[],
      "Conveyor",
    );
    motion = (dt, time, lap) => {
      angle += dt * (lap >= 3 ? -5 : 1.24);
      reels.setMatrixAt(0, local.makeRotationZ(angle).setPosition(-8, 16.21, 3.26));
      reels.setMatrixAt(1, local.setPosition(8, 16.21, 3.26));
      reels.instanceMatrix.needsUpdate = true;
      chasers.position.z = 1.4 - ((time * 7.5) % 2.8);
      for (let i = 0; i < staff.length; i++) {
        local
          .makeRotationZ(0.19 * Math.sin(time * 5 + i))
          .setPosition(staff[i], 8.16 + 0.28 * Math.max(0, Math.sin(time * 4.33 + i)), 5.29);
        workers.setMatrixAt(i, local);
      }
      workers.instanceMatrix.needsUpdate = true;
    };
    motion(0, 0, 1);
  } else if (trackId === "roof") {
    const pivot = part("Ribs", 0, 10.84, 0);
    pivot.scale.y = 0.74;
    const cloth = new T.Group();
    pivot.add(cloth);
    const caps = instances("BottleCap", 8, pivot),
      local = new T.Matrix4();
    let capIndex = 0;
    const patches = [0xff157d, 0xfc6c38, 0xb352fc, 0x3064fb, 0xff4066, 0xd52bba];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const vertex = (r: number, h: number, b: number) => [Math.cos(b) * r, h + 0.16, Math.sin(b) * r];
      const g = new T.BufferGeometry();
      const next = a + Math.PI / 6;
      g.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [
            ...vertex(0.16, 0, a),
            ...vertex(10, 3, a),
            ...vertex(10, 3, next),
            ...vertex(23, 11, a),
            ...vertex(23, 11, next),
          ],
          3,
        ),
      );
      g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3]);
      const m = new T.MeshBasicMaterial({
        color: patches[i % 6],
        transparent: true,
        opacity: 0.81,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
      });
      cloth.add(new T.Mesh(g, m));
      if (i % 3 !== 0)
        caps.setMatrixAt(capIndex++, local.makeTranslation(23 * Math.cos(a), 11, 23 * Math.sin(a)));
    }
    const canopy = bakeStatic(
      cloth,
      cloth.children.slice() as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[],
      "Canopy",
    )!;
    Object.assign(canopy.material, {
      transparent: true,
      opacity: 0.81,
      depthWrite: false,
      forceSinglePass: true,
    });
    const frame = new Batch();
    for (const s of [-1, 1]) {
      frame.box(0x343155, 16 * s, 1, 0, 1.83, 25, 1.8);
      frame.box(0x2b254c, 16 * s, 7.33, 0, 4, 2, 2.3);
      frame.box(0x19ecff, 16 * s, 6.68, 1.18, 3.93, 0.21, 0.31, true);
      frame.cable(new T.Vector3(16 * s, 10, 0), new T.Vector3(22 * s, 18.78, 0), 0.61, 0x3b3a65);
    }
    frame.box(0x26233b, 0, 8.7, 0, 33.8, 3.16, 1.38);
    frame.box(0xff268b, 0, 7.39, 0.78, 32, 0.13, 0.14, true);
    anchor.add(new T.Mesh(frame.finish(), mats));
    const spill = flood(17);
    last.add(spill);
    caption(early, "☂  RAIN BANK  //  02", "#161339", "#a0faff", 21.5, 2.42, 0, 8.89, 0.79);
    caption(last, "↑     DELUGE JUMP     ↑", "#107095", "#d6ffff", 21.5, 2.42, 0, 8.89, 0.79);
    motion = (dt, time, lap) => {
      pivot.rotation.z = T.MathUtils.damp(pivot.rotation.z, lap >= 3 ? 0.126 : 0, 2, dt);
      pivot.rotation.y = 0.035 * Math.sin(time * 0.84);
      spill.material.uniforms.time.value = time;
    };
  } else {
    part("Machine", 0, 0, 0);
    const drum = part("Drum", 0, 4.8, 3.47);
    caption(anchor, "SPIN   /   900", "#17122d", "#fff3d9", 12.36, 2.47, -8.83, 26.49, 3.47);
    const rail = new Batch();
    for (let i = 0; i < 140; i++) {
      const t = tunnel[0] + ((tunnel[1] - tunnel[0]) * i) / 140;
      const p = curve.getPointAt(t),
        f = curve.getTangentAt(t);
      const diff = curve.getPointAt(t + (tunnel[1] - tunnel[0]) / 140).sub(p);
      for (const x of [-1.42, 1.42]) {
        const a = p.clone().add(new T.Vector3(-f.z * (6.5 + x), 0.116, f.x * (6.5 + x)));
        rail.cable(a, a.clone().add(diff), 0.134, 0xfdc333);
      }
    }
    const realign = new T.Mesh(rail.finish(), mats);
    scene.add(realign);
    const prop = new Batch(),
      foam = new Batch(),
      rnd = mulberry32(874);
    const bubble = new T.IcosahedronGeometry(1, 0);
    for (const s of [-1, 1]) {
      prop.box(0x141729, 19 * s, 4.1, 4.3, 3.79, 8.23, 5.6);
      for (let j = 0; j < 5; j++) prop.box(0x24e4cc, 19 * s, 1.4 + 1.33 * j, 7.19, 3.19, 0.27, 0.21, true);
    }
    for (let i = 0; i < 880; i++) {
      const t = (i % 2 === 0 ? 0.14 : 0.696) + rnd() * 0.157,
        side = i % 4 < 2 ? -1 : 1;
      if (t * length > flight.ramp && t * length < flight.end) continue;
      const lane = (15.41 + 1.2 * rnd()) * side;
      const p = curve.getPointAt(t),
        f = curve.getTangentAt(t),
        r = 0.39 + rnd() * 0.92;
      const col = new T.Color([0x8affea, 0x63ff9c, 0x16caba, 0xe0fcff][i % 4]);
      foam.append(
        bubble,
        new T.Matrix4()
          .makeScale(r, r, r)
          .setPosition(p.x - f.z * lane, laneHeight(t, side * 14) + rnd() * 2.2 + 0.46, p.z + f.x * lane),
        col,
        true,
      );
    }
    const suds = new T.Mesh(foam.finish(), mats);
    scene.add(suds);
    anchor.add(new T.Mesh(prop.finish(), mats));
    const gate = new T.Group();
    gate.position.z = 7;
    const led = new Batch();
    led.box(0x151228, 0, 11.4, 0, 33, 3.04, 0.72);
    for (const s of [-1, 1]) led.box(0x42405b, 16 * s, 6, 0, 0.6, 12, 0.6);
    gate.add(new T.Mesh(led.finish(), mats));
    anchor.add(gate);
    caption(early, "⚠   TRAIN   /   CENTER", "#141327", "#ffac38", 27, 2.5, 0, 11.43, 7.45);
    caption(last, "⚠   TRAIN   /   RIGHT   ▶", "#d23419", "#fff8e1", 27, 2.5, 0, 11.43, 7.45);
    motion = (dt, time, lap) => {
      realign.visible = suds.visible = lap >= 3;
      drum.rotation.z += dt * (lap >= 3 ? 2.24 : 0.48);
      suds.position.y = 0.26 * Math.sin(time * 3.72);
    };
  }
  return (dt: number, time: number, lap: number) => {
    early.visible = lap < 3;
    last.visible = lap >= 3;
    motion(dt, time, lap);
  };
}
