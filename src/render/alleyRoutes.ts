import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import {
  curve,
  routeLength,
  trackId,
  width,
  laneHeight,
  shortcutPoint,
  tunnel,
  trainNose,
  trainAt,
  cutIn,
  cutOut,
  jumps,
  flight,
  water,
  highLanding,
} from "./course";
import { Batch, ink, model, pose, highRise } from "./alleyGeometry";
import { Signs, neon } from "./alleySigns";
import { mulberry32 } from "../game/random";

const roof = trackId === "roof";
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const length = routeLength();

function rain(scene: T.Scene) {
  const pos: number[] = [],
    seed: number[] = [];
  const rand = mulberry32(781);
  for (let i = 0; i < 4900; i++) {
    const x = rand() * 74,
      y = rand() * 32,
      z = rand() * 74;
    for (let k = 0; k <= 1; k++) {
      pos.push(x, y, z);
      seed.push(k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("tip", new T.Float32BufferAttribute(seed, 1));
  const m = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
    uniform float time;
    attribute float tip;
    varying float glow;
    void main(){
     vec3 span=vec3(74.,32.,74.);
     vec3 p=position+vec3(time*4.,-time*26.,time*1.2);
     p=mod(p-cameraPosition+.5*span,span)-.5*span;
     glow=(.19-.145*tip)*smoothstep(.9,6.,length(p))*(1.-smoothstep(21.,36.,length(p)));
     p+=cameraPosition+vec3(-.19,1.11,-.04)*tip;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying float glow;void main(){gl_FragColor=vec4(.38,.73,1.,glow);}`,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const field = new T.LineSegments(g, m);
  field.frustumCulled = false;
  scene.add(field);
  return (t: number) => {
    m.uniforms.time.value = t;
  };
}

function stationSign(name: string, id: string, color: string) {
  const el = document.createElement("canvas");
  el.width = 768;
  el.height = 256;
  const ctx = el.getContext("2d")!;
  ctx.fillStyle = "#0c0d18";
  ctx.fillRect(0, 0, 768, 256);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 768, 14);
  ctx.fillRect(0, 241, 768, 15);
  ctx.beginPath();
  ctx.arc(128, 126, 93, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#111222";
  ctx.font = "900 106px Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(id, 128, 166, 138);
  ctx.textAlign = "start";
  ctx.fillStyle = "#eafaff";
  ctx.font = "900 82px 'Yu Gothic', sans-serif";
  ctx.fillText(name.split("/")[0], 256, 125, 451);
  ctx.fillStyle = color;
  ctx.font = "bold 56px sans-serif";
  ctx.fillText(name.split("/")[1], 259, 199, 460);
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function fanGeometry() {
  const b = new Batch();
  const blade = new T.BoxGeometry(1.34, 3.1, 0.32);
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * Math.PI) / 9;
    b.append(
      blade,
      new T.Matrix4().makeRotationZ(a - 0.31).setPosition(-Math.sin(a) * 2.21, Math.cos(a) * 2.21, 0),
      new T.Color(0x787d9f),
    );
  }
  b.append(
    new T.CylinderGeometry(0.96, 0.9, 0.8, 12),
    new T.Matrix4().makeRotationX(Math.PI / 2),
    new T.Color(0x2f344c),
  );
  return b.finish();
}

function chiller() {
  const b = new Batch();
  b.box(0x424962, 0, 5.9, 0, 14, 11.8, 8);
  b.box(0x1a192e, 0, 6.15, 4.18, 13, 10.5, 0.6);
  b.box(0x78819a, 0, 11.83, 0, 14.4, 0.48, 8.3);
  b.box(0x252147, 0, 0.55, 0, 14.6, 1.1, 8.6);
  for (let j = 0; j < 20; j++) {
    b.box(0x585977, 4.58, 1.6 + j * 0.47, 4.61, 2.7, 0.28, 0.32);
    b.box(0x242341, -7, 1.6 + j * 0.47, 0, 0.27, 0.19, 7.2);
    b.box(0x3f3557, 7, 1.6 + j * 0.47, 0, 0.27, 0.19, 7.2);
  }
  const ring = new T.TorusGeometry(4.08, 0.3, 6, 32);
  b.append(ring, pose(-1.68, 6.16, 4.68), new T.Color(0x5b728c));
  for (const r of [2.32, 3.15, 4.1])
    b.append(new T.TorusGeometry(r, 0.052, 4, 26), pose(-1.68, 6.16, 5.4), new T.Color(0x8e9fb9));
  for (let i = 0; i < 4; i++)
    b.append(
      new T.BoxGeometry(0.09, 8.1, 0.12),
      new T.Matrix4().makeRotationZ((i * Math.PI) / 4).setPosition(-1.68, 6.16, 5.38),
      new T.Color(0xb2afbe),
    );
  b.box(0x18dbf8, 4.48, 10.92, 4.77, 3.1, 0.19, 0.18, true);
  return b.finish();
}

export async function buildRoute(
  scene: T.Scene,
  points: T.Vector3[],
  plumes: (scene: T.Scene, vents: T.Vector3[]) => (time: number) => void,
) {
  const rand = mulberry32(398);
  const signs = new Signs(),
    b = new Batch(),
    mat = ink();
  const vents: T.Vector3[] = [];
  const tint = roof ? 0x252850 : 0x16132a;
  scene.fog = new T.Fog(tint, roof ? 22 : 15, roof ? 266 : 158);
  scene.background = new T.Color(tint);
  const center = [...points, ...Array.from({ length: 97 }, (_, i) => shortcutPoint(i / 96))];
  const empty = (p: T.Vector3, r: number) =>
    !center.some(
      (q, i) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < (r + 1 + (i < points.length ? width / 2 : 4.15)) ** 2,
    );
  const frame = (t: number, side: number, d: number, offset = 0) => {
    const f = curve.getTangentAt(t),
      p = curve.getPointAt(t).add(v(-f.z, 0, f.x).multiplyScalar(d * side));
    p.y = laneHeight(t, width * 0.5 * side) + offset;
    return pose(p.x, p.y, p.z, Math.atan2(f.z * side, -f.x * side));
  };
  const box = (
    m: T.Matrix4,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    lit = false,
  ) => {
    const block = new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m);
    b.append(cube, block, new T.Color(color), lit);
  };
  const cube = new T.BoxGeometry();
  const instances = (g: T.BufferGeometry, places: T.Matrix4[]) => {
    const mesh = new T.InstancedMesh(g, mat, places.length);
    places.forEach((m, i) => mesh.setMatrixAt(i, m));
    scene.add(mesh);
    return mesh;
  };
  let animate = (time: number, _race: number, _lap: number) => {};
  if (roof) {
    b.box(0x12112c, 0, -123, 0, 1180, 2, 1080);
    const city = Array.from({ length: 5 }, () => [] as T.Matrix4[]);
    for (let x = -450; x <= 395; x += 37)
      for (let z = -445; z < 200; z += 36) {
        const p = v(x + rand() * 5, 0, z + rand() * 4);
        const type = Math.floor(rand() * 5);
        const top = empty(p, 35) ? rand() * 116 - 26 : -53 - rand() * 25;
        city[type].push(pose(p.x, top - 56 - type * 11, p.z));
      }
    const towers = city.map((places, i) => {
      const g = highRise(i);
      g.computeBoundingSphere();
      const mesh = instances(g, places);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      return { mesh, places, bounds: g.boundingSphere! };
    });
    const before = scene.onBeforeRender,
      frustum = new T.Frustum(),
      clip = new T.Matrix4(),
      s = new T.Sphere();
    scene.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      before.call(this, renderer, scene, camera, geometry, material, group);
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      for (const { mesh, bounds, places } of towers) {
        mesh.count = 0;
        for (const m of places) {
          s.copy(bounds).applyMatrix4(m);
          if (
            s.center.distanceToSquared(camera.position) < (300 + s.radius) ** 2 &&
            frustum.intersectsSphere(s)
          )
            mesh.setMatrixAt(mesh.count++, m);
        }
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    };
    const coolers: T.Matrix4[] = [],
      fans: T.Matrix4[] = [];
    const used: T.Vector3[] = [];
    for (const s of [1, -1])
      for (let i = 0; i < 512; i += 8) {
        const t = i / 512;
        if (
          Math.abs(t * length - 75) < 15 ||
          (t * length > flight.start - 3 && t * length < flight.end + 6) ||
          (t * length > water.start - 5 && t * length < water.end + 4)
        )
          continue;
        const f = frame(t, s, 24.6, -1.02);
        const p = v(0, 0, 0).applyMatrix4(f);
        if (
          !empty(p, 9.14) ||
          used.some((q) => q.distanceTo(p) < 17.6) ||
          jumps.some((j) => i >= j - 5 && i <= j + 14)
        )
          continue;
        used.push(p);
        box(f, 0x212039, 0, -37, 0, 17.6, 74, 17.6);
        box(f, 0x383a58, 0, -0.3, 0, 18.45, 0.6, 18.4);
        for (let u = 1; u <= 12; u++) {
          box(f, 0x282442, 0, -u * 5, 8.9, 16.86, 2.8, 0.4);
          for (let w = 0; w < 4; w++)
            if (rand() < 0.5)
              box(
                f,
                rand() < 0.31 ? 0xff926c : 0x466aad,
                3.84 * (w - 1.5),
                -u * 5,
                9.12,
                3.46,
                2,
                0.12,
                true,
              );
        }
        if (i % 24 === 0) {
          coolers.push(f);
          fans.push(f.clone().multiply(pose(-1.68, 6.16, 4.96)));
          signs.add(signs.logo, f, 4.48, 2.8, 4.85, 2.95, 1.17);
          continue;
        }
        const id = (Math.floor(i / 8) + (s === 1 ? 2 : 4)) % 6;
        const ad = f.clone().multiply(new T.Matrix4().makeRotationY(s * 0.9));
        const tall = i % 16 === 0;
        const w = tall ? 7.35 : 16.86,
          h = tall ? 25 : 6;
        box(ad, 0x1a132b, 0, h / 2 + 2, 0, w + 0.85, h + 0.85, 1.55);
        signs.add(signs.signs[id + (tall ? 6 : 0)], ad, 0, h / 2 + 2, 0.8, w, h);
        signs.add(signs.halo, ad, 0, h / 2 + 2, 0.85, w * 1.9, h * 1.68, 0, neon[id]);
        for (const side of [-1, 1]) {
          box(ad, 0x242139, w * 0.39 * side, 1.42, 0, 0.69, 3, 0.84);
          box(ad, neon[id], side * (w * 0.5 + 0.3), h / 2 + 2, 0.81, 0.16, h, 0.21, true);
          box(ad, 0xff1259, w * 0.46 * side, h + 2.62, 0, 0.34, 0.62, 0.34, true);
        }
      }
    instances(chiller(), coolers);
    const rotors = instances(fanGeometry(), fans),
      spin = new T.Matrix4();
    const fall = rain(scene);
    animate = (time) => {
      fall(time);
      fans.forEach((m, i) => rotors.setMatrixAt(i, spin.makeRotationZ(time * 3.85 + i).premultiply(m)));
      rotors.instanceMatrix.needsUpdate = true;
    };
  } else {
    b.box(0x0c0d1d, 0, -31, 0, 1100, 1, 1050);
    const tiles = [
      stationSign("霞町 / KASUMI ▶", "01", "#39f3ce"),
      stationSign("南口 / SOUTH ▶", "02", "#ffc643"),
      stationSign("空港 / SKYPORT ▶", "03", "#ff725c"),
    ];
    for (let i = 0; i < 512; i += 4) {
      const t = i / 512;
      const flume = (t > 0.108 && t < 0.365) || (t > 0.677 && t < 0.865);
      const entry = Math.abs(t - cutIn) < 0.035 || Math.abs(t - cutOut) < 0.03;
      if (
        entry ||
        (t * length > flight.ramp - 12 && t * length < highLanding.end) ||
        (t * length > water.start - 3 && t * length < water.end + 2)
      )
        continue;
      for (const s of [-1, 1]) {
        const f = frame(t, s, flume ? 18.4 : 16.15);
        const h = flume ? 16 : 11.7;
        box(f, 0x0c0d1c, 0, h * 0.5, 0, 2.6, h + 1, 2.12);
        box(f, 0x4b4c69, 0, h * 0.46, 1.08, 2.23, h * 0.79, 0.28);
        box(f, 0x70728b, 0, 1.1, 0, 3.13, 2.2, 2.69);
        box(f, s === -1 ? 0x2ae0c6 : 0xff7b2a, 0, 2.46, 1.35, 2.55, 0.36, 0.2, true);
        for (const x of [-1, 1]) box(f, s === 1 ? 0xffaf38 : 0x4de6ff, x, 5.73, 1.31, 0.085, 5.6, 0.13, true);
        const which = (Math.floor(i / 8) + (s === 1 ? 0 : 1)) % 2;
        if (i % 8 === 0) {
          signs.add(signs.tags[which], f, 0, 5, 1.35, 2.37, 2.86);
          const board = f.clone().multiply(pose(0, 0, 1.85, s * 0.77));
          box(board, 0x121328, 0, 8.3, 0.25, 5.56, 2.28, 0.74);
          signs.add(tiles[t < 0.35 ? 0 : t < 0.84 ? 1 : 2], board, 0, 8.3, 0.65, 5.44, 2.1);
        }
        if (i % 12 === 0) vents.push(v(2.05, 0.46, 1.04).applyMatrix4(f));
        if (flume) {
          box(f, 0x333553, 0, 10, -1, 3.21, 4, 3.15);
          box(f, 0xff9824, 0, 10, 0.66, 2.79, 0.47, 0.4, true);
          signs.add(signs.halo, f, 0, 10, 1.45, 15, 10, 0, 0xff8524);
          if (i % 8 === 0) {
            const a = v(0, 14, 0).applyMatrix4(f);
            const c = v(0, 14, 0).applyMatrix4(frame(t, -s, 18.4));
            if (s === 1) {
              b.cable(a, c, 0.78);
              b.cable(a.clone().add(v(0, -0.63, 0)), c.clone().add(v(0, -0.63, 0)), 0.19, 0xdec5a1);
            }
          }
          if (i % 8 === 4) {
            const decal = frame(t, s, 17.34);
            signs.add(signs.tags[which], decal, 0, 6.2, 0.23, 10.52, 6);
          }
        } else {
          box(f, 0x292442, 0, 9.95, 1.28, 2.46, 1.15, 0.7);
          box(f, 0xffb034, 0, 9.94, 1.72, 2.25, 0.64, 0.23, true);
          signs.add(signs.halo, f, 0, 9.91, 1.88, 9.8, 9.2, 0, 0xff8726);
          if (i % 8 === 0) {
            const at = frame(t, s, 18.14);
            signs.add(signs.tags[which], at, 0, 4.2, 0.15, 13, 7.1);
          }
        }
      }
    }
    // Service portals and inspection lights mark the train-free tunnel.
    for (const [u, sign] of [
      [0.13, 1],
      [0.85, -1],
    ]) {
      const p = shortcutPoint(u),
        tan = shortcutPoint(u + 0.001)
          .sub(p)
          .setY(0)
          .normalize();
      const port = pose(p.x, p.y, p.z, Math.atan2(-tan.x, -tan.z));
      box(port, 0x44425f, 0, 13.9, 0, 39, 9.8, 4.1);
      box(port, 0x18cba1, 0, 9.15, 2.1, 14.6, 0.32, 0.34, true);
      signs.add(tiles[0], port, 0, 12, 2.15, 12.4, 4);
      for (const s of [-1, 1]) {
        box(port, 0x343550, s * 13, 2, 0, 12.6, 15, 3.57);
        box(port, 0x14e6bc, s * 6.84, 4.68, 1.99, 0.33, 9.1, 0.41, true);
        box(port, 0x655573, s * 11.33, 4.3, 1.75, 5, 9, 0.83);
        signs.add(signs.tags[sign === s ? 1 : 0], port, s * 11, 4.6, 2.24, 5, 3.54);
      }
    }
    for (let j = 7; j < 40; j++) {
      const u = j / 48,
        p = shortcutPoint(u),
        tan = shortcutPoint(u + 0.001).sub(p);
      const f = pose(p.x, p.y, p.z, Math.atan2(-tan.x, -tan.z));
      for (const s of [-1, 1]) {
        box(f, 0x464058, s * 6.15, 3.5, 0, 0.62, 7, 1.22);
        box(f, 0xff9824, s * 5.78, 4.4, 0, 0.17, 2.6, 0.45, true);
        signs.add(signs.halo, f, s * 5.65, 4.74, 0, 9.32, 7.25, -s * Math.PI * 0.5, 0xff821e);
        if (j % 2 === 1)
          signs.add(signs.tags[j % 4 === 1 ? 1 : 0], f, s * 6.45, 3.5, 3.67, 5, 3.5, -s * Math.PI * 0.5);
      }
    }
    // The two tracks split in a large underground utility hall.
    for (const [x, z] of [
      [144, 172],
      [-170, 166],
    ]) {
      b.box(0x29273c, x, 38, z, 121, 4, 103);
      for (let j = -4; j <= 4; j++) {
        b.box(0x0a0a1c, x + j * 13, 35.56, z, 1.26, 1, 96);
        b.box(0xffce88, x + j * 13, 34.81, z, 0.55, 0.22, 82, true);
      }
      for (let j = -4; j <= 4; j++) {
        const p = v(x + j * 10, 0, z + 49);
        if (!empty(p, 6)) continue;
        b.box(0x353554, p.x, 3, p.z, 9.75, 66, 5.5);
        for (const y of [2, 7, 12, 17]) {
          b.box(0x17142e, p.x, y, p.z - 3, 8.64, 4.25, 0.7);
          b.box(0xfd8540, p.x, y + 0.6, p.z - 3.43, 7.62, 0.24, 0.21, true);
        }
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 146; i++) {
        const t = tunnel[0] + ((tunnel[1] - tunnel[0]) * i) / 146;
        const f = frame(t, side, 1.4);
        box(f, 0xb69a9c, 0, 0.105, 0, 2.1, 0.094, 0.17);
        if (i % 4 === 0) box(f, 0xfab631, 0, 0.086, -1.68, 4, 0.071, 0.21, true);
      }
    }
    const root = (
      await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/assets/props/alley.glb")
    ).scene;
    root.updateMatrixWorld(true);
    const cars = new T.InstancedMesh(model(root.getObjectByName("Express")!), mat, 3);
    cars.frustumCulled = false;
    scene.add(cars);
    const cabin = new T.Group();
    const fascia = new T.Mesh(
      new T.PlaneGeometry(3.48, 0.92),
      new T.MeshBasicMaterial({ map: stationSign("急行 / EXPRESS", "03", "#ffaa15"), toneMapped: false }),
    );
    fascia.position.y = 4.64;
    cabin.add(fascia);
    const lampMat = new T.SpriteMaterial({
      map: signs.halo,
      color: 0xffe7ba,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    for (const s of [-1, 1]) {
      const light = new T.Sprite(lampMat);
      light.position.set(1.38 * s, 2.38, 0.24);
      light.scale.set(7.6, 7.6, 1);
      cabin.add(light);
    }
    const stripe = new T.Mesh(
      new T.PlaneGeometry(4.16, 0.31),
      new T.MeshBasicMaterial({ color: 0xff503d, toneMapped: false }),
    );
    stripe.position.y = 1.89;
    cabin.add(stripe);
    scene.add(cabin);
    const steam = plumes(scene, vents);
    animate = (time, race, lap) => {
      steam(time);
      const nose = trainNose(race);
      cars.count = 0;
      cabin.visible = false;
      const train = trainAt(race, lap);
      if (train)
        for (let i = 0; i < 3; i++) {
          const a = Math.max(nose + i * 24.55, tunnel[0] * length),
            z = Math.min(nose + i * 24.55 + 24.42, tunnel[1] * length);
          if (z - a <= 0.1) continue;
          const t = ((a + z) * 0.5) / length,
            p = curve.getPointAt(t),
            f = curve.getTangentAt(t);
          const m = pose(
            p.x - train.lane * f.z,
            laneHeight(t, train.lane) + 0.16,
            p.z + train.lane * f.x,
            Math.atan2(-f.z, f.x),
          );
          m.scale(v((z - a) / 24.5, 1, 1));
          if (i === 0 && z - a > 2) {
            cabin.visible = true;
            cabin.position.copy(v(-12.32, 0, 0).applyMatrix4(m));
            cabin.rotation.y = Math.atan2(-f.x, -f.z);
          }
          cars.setMatrixAt(cars.count++, m);
        }
      cars.instanceMatrix.needsUpdate = true;
    };
  }
  scene.add(new T.Mesh(b.finish(), mat));
  signs.install(scene);
  let elapsed = 0;
  const tick = (dt: number, _player: T.Vector3, raceTime?: number, lap = 1) => {
    elapsed += dt;
    animate(elapsed, raceTime ?? elapsed, lap);
    for (const m of signs.flicker) m.color.setScalar(Math.sin(elapsed * 8.38) > 0.86 ? 0.33 : 1);
  };
  tick(0, points[0]);
  return tick;
}
