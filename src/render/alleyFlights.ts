import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Batch, pose, ink, model } from "./alleyGeometry";
import { trackId, flight, water, laneHeight, routeLength, curve, width, shortcutPoint } from "./course";
import { Signs } from "./alleySigns";
import { mulberry32 } from "../game/random";

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const length = routeLength(),
  roof = trackId === "roof",
  metro = trackId === "metro";
function frame(d: number, lane: number, y: number, yaw = 0) {
  const t = d / length,
    forward = curve.getTangentAt(t),
    p = curve.getPointAt(t);
  return pose(p.x - forward.z * lane, y, p.z + forward.x * lane, Math.atan2(-forward.x, -forward.z) + yaw);
}

// Vents create strings of air bubbles. The rim is a hard, moving cel highlight.
function bubbles(scene: T.Scene) {
  const xyz: number[] = [],
    rand = mulberry32(67);
  for (let d = water.start + 32; d < water.end - 24; d += 14)
    for (const side of [-1, 1]) {
      const f = frame(d, side * (width * 0.5 + 0.94), water.surface - 12);
      for (let j = 0; j < 32; j++) {
        const p = v((rand() - 0.5) * 1.7, rand() * 12, (rand() - 0.5) * 2).applyMatrix4(f);
        xyz.push(p.x, p.y, p.z);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, ceiling: { value: water.surface } },
    vertexShader: `
   uniform float clock;uniform float ceiling;
   varying float alpha;
   void main(){
    vec3 p=position; p.y=ceiling-12.+mod(p.y+clock*3.54,12.);
    p.x+=.42*sin(clock*2.+p.y);p.z+=.36*cos(clock*2.1+p.y);
    vec4 q=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*q;gl_PointSize=clamp((65.+148.*fract(position.z))/max(-q.z,1.),1.,32.);
    alpha=smoothstep(0.,.93,ceiling-p.y)*(1.-smoothstep(43.,84.,-q.z));
   }`,
    fragmentShader: `
  varying float alpha;
  void main(){vec2 p=gl_PointCoord-.5;float r=length(p);if(r>.48)discard;
   float shine=max(step(.352,r)*.63,1.-step(.107,length(p+vec2(.148,.226))));
   gl_FragColor=vec4(.47,.96,1.,alpha*(.07+shine));
  }`,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  scene.add(new T.Points(geo, mat));
  return (time: number) => {
    mat.uniforms.clock.value = time;
  };
}

export async function installRouteScenery(scene: T.Scene) {
  const kit = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/assets/props/alley.glb"))
    .scene;
  kit.updateMatrixWorld(true);
  const signs = new Signs(),
    material = ink(),
    batch = new Batch(),
    unit = new T.BoxGeometry();
  const place = (
    m: T.Matrix4,
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    lit = false,
  ) =>
    batch.append(
      unit,
      new T.Matrix4().makeScale(w, h, l).setPosition(x, y, z).premultiply(m),
      new T.Color(col),
      lit,
    );
  function parts(name: string, locations: T.Matrix4[]) {
    const mesh = new T.InstancedMesh(model(kit.getObjectByName(name)!), material, locations.length);
    locations.forEach((m, i) => mesh.setMatrixAt(i, m));
    scene.add(mesh);
    return mesh;
  }
  const rand = mulberry32(2243),
    vending: T.Matrix4[] = [],
    crates: T.Matrix4[] = [];
  let animate = (time: number) => {};
  if (trackId === "tokyo") {
    // Rusted fire escape up to the original paper canopies of the night market.
    for (let d = 223; d < flight.ramp; d += 11)
      for (const side of [-1, 1]) {
        const x = side * (width * 0.5 + 3.77),
          y = laneHeight(d / length, side * width * 0.5);
        const f = frame(d, x, y);
        place(f, 0x6a3942, 0, -0.49, 0, 7, 0.54, 5.21);
        for (const off of [-2.4, 2.4]) {
          place(f, 0x8d4249, 0.51 * side, -4, off, 0.28, 11, 0.36);
          place(f, 0xff7142, 0.51 * side, 1.76, off, 0.34, 0.41, 0.36, true);
        }
        for (let k = 0; k < Math.floor((y + 2) / 3.49); k++)
          crates.push(f.clone().multiply(pose(0, -3.49 * (k + 1), 0)));
        if (side < 0) {
          for (let j = 0; j < 9; j++) place(f, 0x8c5965, -1.5, 0.19 * j, 0.56 * j, 2.56, 0.19, 0.58);
          place(f, 0x342335, -3.04, 4.75, 0, 0.47, 11, 0.42);
          for (let j = 0; j < 6; j++) place(f, 0xbb4631, -2.76, j * 1.02, 0, 2.39, 0.11, 0.23);
        }
      }
    const head = new T.IcosahedronGeometry(1, 0);
    const lantern = new T.CylinderGeometry(0.53, 0.48, 1.42, 8);
    // The flight passes directly over lines of vendors, awnings and paper lanterns.
    for (let d = flight.start + 7; d < flight.end - 9; d += 12)
      for (const side of [-1, 1]) {
        const f = frame(d, side * 6.61, 0);
        place(f, 0x28203a, 0, -10, 0, 11.51, 20, 11.94);
        place(f, 0x563445, 0, 2.11, 0, 8.7, 4.33, 8.32);
        place(f, 0x63373c, 0, 1.31, 5.35, 8.73, 2.77, 2.21);
        place(f, 0xffbb5c, 0, 3.65, 4.2, 8.32, 0.91, 0.17, true);
        const store = Math.floor((d - flight.start) / 12 + side + 1) % 6;
        signs.add(signs.signs[store], f, 0, 7.35, 2.97, 6.31, 1.57);
        place(f, 0x2f1834, 0, 7.36, 2.75, 6.54, 1.83, 0.34);
        for (const x of [-2.73, 2.73]) place(f, 0x763e42, x, 6.15, 2.76, 0.18, 2.42, 0.18);
        for (let j = -2; j <= 2; j++) {
          const spectator = f.clone().multiply(pose(j * 1.67 + rand() * 0.3, 3.1, 5.59, rand() - 0.5));
          const star = [0xff2973, 0x59e6f2, 0xf3992c, 0xe4ff68][Math.floor(rand() * 4)];
          batch.append(
            head,
            spectator
              .clone()
              .multiply(pose(0, 0.28, 0))
              .scale(v(0.57, 0.65, 0.52)),
            new T.Color(star),
          );
          batch.append(
            head,
            spectator
              .clone()
              .multiply(pose(0, 1.03, 0))
              .scale(v(0.62, 0.57, 0.61)),
            new T.Color(0x261831),
          );
          for (const a of [-1, 1]) {
            batch.cable(
              v(0.21 * a, 1.35, 0).applyMatrix4(spectator),
              v(0.46 * a, 1.91, 0.12).applyMatrix4(spectator),
              0.09,
              0x161328,
            );
            place(spectator, star, 0.46 * a, 1.91, 0.12, 0.18, 0.16, 0.16, true);
            place(spectator, 0xffefc9, 0.23 * a, 1.15, 0.48, 0.2, 0.32, 0.07, true);
          }
          if (rand() < 0.55) place(spectator, star, 0.66, 1.08, 0.17, 0.17, 1.63, 0.21, true);
        }
        // Festoon lights cross the aisle underneath the gliding lane.
        if (side > 0) {
          const f2 = frame(d, 0, 0);
          for (const s of [-1, 1]) {
            place(f2, 0x5a3649, 5.9 * s, 4.7, 0, 0.17, 11.91, 0.15);
            batch.cable(v(0, 9.32, 0).applyMatrix4(f2), v(5.9 * s, 10.63, 0).applyMatrix4(f2), 0.09);
          }
          for (let j = -3; j <= 3; j++) {
            const x = j * 1.62,
              y = 8.77 + Math.abs(x) * 0.22,
              col = j % 2 === 0 ? 0xff412c : 0xffb833;
            batch.append(lantern, f2.clone().multiply(pose(x, y, 0)), new T.Color(col), true);
            for (const a of [-1, 1]) place(f2, 0x462131, x, y + a * 0.69, 0, 0.84, 0.16, 0.84);
            signs.add(signs.halo, f2, x, y, 0.62, 5.9, 5.9, 0, col);
          }
        }
        for (let i = -3; i <= 3; i++) {
          const roofPanel = f
            .clone()
            .multiply(pose(1.43 * i, 5.8, 0))
            .multiply(new T.Matrix4().makeRotationX(-0.25));
          const color = [0xef3951, 0xaa2756, 0x383b7a, 0x127889][
            Math.floor((d - flight.start) / 12 + (side > 0 ? 2 : 0)) % 4
          ];
          place(roofPanel, i % 2 === 0 ? color : 0xffdd9a, 0, 0, 0, 1.47, 0.27, 9, true);
          if (i % 2 === 0) {
            batch.append(
              lantern,
              f.clone().multiply(pose(i * 1.33, 5.51, 4.91)),
              new T.Color(0xff6827),
              true,
            );
            place(f, 0x482234, i * 1.33, 6.31, 4.91, 0.95, 0.23, 0.95);
            signs.add(signs.halo, f, i * 1.33, 5.51, 5.37, 5.1, 5.43, 0, 0xff9531);
          }
        }
      }
    parts("MilkCrate", crates);
  }
  if (roof) {
    // Close mechanical penthouses sit within the shorter underwater fog range.
    // Place them beyond the glass but clear of the return road and service lane.
    const checks = [
      ...Array.from({ length: 512 }, (_, i) => curve.getPointAt(i / 512)),
      ...Array.from({ length: 96 }, (_, i) => shortcutPoint(i / 96).setY(0)),
    ];
    const clear = (p: T.Vector3, r: number) => checks.every((q) => p.distanceToSquared(q) > r * r);
    const footprints: T.Vector3[] = [];
    for (let d = water.start - 8; d < water.end + 47; d += 13)
      for (const side of [-1, 1]) {
        const f = frame(d, side * (28 + rand() * 4), 0, -side * Math.PI * 0.5);
        const p = v(0, 0, 0).applyMatrix4(f);
        if (footprints.some((q) => q.distanceTo(p) < 13) || !clear(p, 23)) continue;
        footprints.push(p);
        const color = [0xffb755, 0x47def4, 0xf65193][Math.floor(rand() * 3)];
        const height = 9 + rand() * 26;
        place(f, 0x28254b, 0, (height - 70) * 0.5, 0, 13.4, height + 70, 12);
        place(f, 0x5f4b71, 0, height + 0.04, 0, 13.7, 0.7, 12.3);
        place(f, 0x23254a, 0, height + 1.1, 0, 9, 2.5, 7);
        place(f, 0xfd3575, 0, height + 2.73, 0, 0.65, 0.6, 0.72, true);
        for (const x of [-6.55, 6.55]) {
          place(f, 0x46335e, x, 0, 6.1, 0.44, 2 * height, 0.52);
          place(f, color, x, height * 0.3, 6.34, 0.24, height, 0.23, true);
        }
        for (let y = -16; y < height - 1.6; y += 3.1) {
          place(f, 0x100f25, 0, y, 6.06, 12.64, 2.47, 0.23);
          for (let i = -2; i <= 2; i++)
            if (rand() > 0.31)
              place(f, rand() < 0.37 ? color : 0x838fff, i * 2.46, y, 6.25, 2.1, 1.31, 0.15, true);
          for (const x of [-6.78, 6.78])
            for (let z = -3; z <= 4; z += 3.4)
              if (rand() > 0.42) place(f, rand() < 0.41 ? color : 0x68badf, x, y, z, 0.21, 1.37, 3.01, true);
        }
        if (rand() > 0.49) signs.add(signs.signs[Math.floor(rand() * 6) + 6], f, 4.1, 1.5, 6.53, 3.2, 13);
      }
    // Dense towers cut away below launch. A pair of trussed service skybridges cross below.
    for (let d = flight.start + 22; d < flight.end; d += 46) {
      const f = frame(d, 0, -13 - (d - flight.start) * 0.24);
      place(f, 0x2b2847, 0, 0, 0, 137, 1.2, 8);
      for (const s of [-1, 1]) {
        place(f, 0x16d9f9, 0, 0.68, 3.97 * s, 137, 0.21, 0.37, true);
        for (let k = -5; k < 5; k++) {
          batch.cable(
            v(k * 11, 0, s * 4).applyMatrix4(f),
            v((k + 1) * 11, -5, s * 4).applyMatrix4(f),
            0.62,
            0x4d4477,
          );
          batch.cable(
            v(k * 11, -5, s * 4).applyMatrix4(f),
            v((k + 1) * 11, 0, s * 4).applyMatrix4(f),
            0.62,
            0x4d4477,
          );
        }
        place(f, 0x615787, 0, -5, 4 * s, 137, 0.52, 0.34);
      }
    }
  }
  if (metro) {
    // Buckled fan casing opens above a second fast, non-collidable train.
    const g = frame(flight.start - 4, 0, laneHeight((flight.start - 4) / length) + 1.26).scale(
      v(1.13, 1.11, 1),
    );
    for (let i = 0; i < 17; i++) {
      const a = (i * Math.PI) / 16,
        b = ((i + 1) * Math.PI) / 16;
      const local = (a: number, r: number) =>
        v(r * Math.cos(a), r * Math.sin(a) * 0.74, 0.17).applyMatrix4(g);
      batch.cable(local(a, 16), local(b, 16), 1.56, 0x6c6680);
      batch.cable(local(a, 15.17), local(b, 15.17), 0.29, 0xff7346);
      const tip = v((13.4 - rand()) * Math.cos(a), (10 - rand() * 1.62) * Math.sin(a), -2.4).applyMatrix4(g);
      if (i > 2 && i < 14) batch.cable(local(a, 15.5), tip, 0.47, 0x918797);
    }
    // The lower express travels across the sight line. The game also has a
    // separate, collidable train on the main deck after the drainage section.
    const crossing = T.MathUtils.lerp(flight.start, flight.end, 0.705);
    const railway = frame(crossing, 0, 0.1);
    const stationSign = document.createElement("canvas");
    stationSign.width = 1536;
    stationSign.height = 256;
    const c = stationSign.getContext("2d")!;
    c.fillStyle = "#131126";
    c.fillRect(0, 0, 1536, 256);
    c.fillStyle = "#ff652c";
    c.fillRect(0, 0, 1536, 22);
    c.fillRect(0, 234, 1536, 22);
    c.fillStyle = "#ffcf94";
    c.font = "italic 900 166px 'Barlow Condensed',sans-serif";
    c.fillText("03    急行    EXPRESS", 48, 184, 1440);
    const print = new T.CanvasTexture(stationSign);
    print.colorSpace = T.SRGBColorSpace;
    // A stepped utility hall recedes behind the overpass. Its machinery
    // and amber rails extend all the way below the airborne route.
    for (let i = 0; i < 12; i++) {
      const f = frame(flight.start - 18 + i * 14, 0, 0);
      place(f, 0x35324e, 0, -32, 0, 154, 3, 56);
      for (const s of [-1, 1]) {
        const x = 36 * s;
        place(f, 0x343454, x, 1, 0, 5, 68, 4);
        place(f, 0x151529, x, 2, 2, 5.21, 66, 0.56);
        place(f, 0xff7b31, x, 4, 2.44, 0.62, 32, 0.41, true);
        place(f, 0x504967, x, 32, 0, 11, 1.5, 11);
        place(f, 0x81819c, x, 27, 0, 4.57, 1.4, 6.8);
        for (let j = 0; j < 3; j++) {
          const y = -13 + j * 13;
          place(f, 0x564657, x, y, 0, 9, 1.45, 19);
          place(f, 0xffce82, x - s * 4.37, y + 0.68, 0.12, 0.22, 0.24, 18.94, true);
          for (let k = -2; k <= 2; k++) place(f, 0x514657, x - s * 4.4, y + 1.38, k * 4, 0.19, 1.9, 0.19);
          place(f, 0xc77036, x - s * 4.4, y + 2.31, 0, 0.22, 0.22, 18.95);
        }
      }
      place(f, 0x2b2943, 0, 36, 0, 111, 6, 26);
      place(f, 0x79758e, 0, 32.7, 0, 100, 2, 1.75);
      for (const x of [-18, 18]) place(f, 0xffd7ad, x, 31.53, 0, 27, 0.35, 0.82, true);
      if (i % 3 === 2)
        for (const x of [-26, 26]) {
          place(f, 0x373250, x, 24, 0, 1, 19, 0.76);
          signs.add(print, f, x, 15.3, 1.14, 15.3, 2.55);
          place(f, 0x141127, x, 15.3, 0.77, 15.55, 2.8, 0.68);
        }
    }
    // Behind the landing, a wall of service lifts curves with the elevated deck.
    // Brackets and fluorescent fins stay outside the glider span.
    for (let d = flight.end - 9; d < flight.end + 90; d += 7) {
      const f = frame(d, -26, 0, Math.PI * 0.5);
      place(f, 0x38334f, 0, -3, 0, 12, 68, 3.5);
      place(f, 0x211e32, 0, 14, 2, 6.3, 34, 0.91);
      place(f, 0x746884, 0, 11, 2.6, 0.82, 44, 0.7);
      place(f, 0x716686, -2.9, 13, 2.9, 0.35, 36, 1.2);
      for (const y of [-11, -3, 5, 13, 21, 29]) {
        place(f, 0x544b5c, 0, y, 3, 11.4, 1.8, 3.93);
        place(f, 0x37344b, 0, y, 5, 9.4, 1.4, 0.65);
        place(f, y === 13 ? 0xff8642 : 0xbeb5af, 0, y + 0.43, 5.36, 6.29, 0.34, 0.27, true);
        place(f, 0x594e5e, 0, y + 4.5, 3, 4.84, 4.36, 0.33);
        for (let j = -2; j <= 2; j++) place(f, 0x17152a, 0, y + 4.5 + j * 0.6, 3.24, 4.27, 0.22, 0.24);
      }
      if (d > flight.end + 4) {
        place(f, 0x292638, 0, 32, 24, 10, 3, 45);
        place(f, 0xfbce91, 0, 30.3, 24, 0.61, 0.25, 38, true);
      }
    }
    for (let i = 0; i < 15; i++) {
      const f = pose(-164, 0, 49 + i * 5, Math.PI * -0.5);
      place(f, 0x282540, 0, -4, 0, 5, 66, 2.2);
      place(f, 0x4a455c, 0, -4, 1.24, 0.78, 66, 1.67);
      for (const y of [-15, -5, 5, 15, 25]) {
        place(f, 0x544d59, 0, y, 1, 5, 1.9, 3);
        place(f, i % 4 === 0 ? 0xed443b : 0xffbe7d, 0, y + 0.6, 2.6, 4.65, 0.29, 0.38, true);
        place(f, 0x868292, 0, y + 4, 1.82, 3.2, 3.2, 0.76);
      }
    }
    for (const [z, level] of [
      [0, 0],
      [33, -6],
    ]) {
      place(railway, 0x373450, 0, level - 1.18, z, 131, 2.3, 11);
      for (const s of [-1, 1]) {
        place(railway, 0xe4bc7a, 0, level + 0.08, z + 1.43 * s, 131, 0.18, 0.21);
        place(railway, 0xff8337, 0, level - 0.66, z + 5.56 * s, 131, 0.37, 0.24, true);
        place(railway, 0x343550, s * 56, level + 5, z, 18, 14, 20);
        place(railway, 0x19142c, s * 46.9, level + 3.7, z, 0.21, 8.6, 8.4);
        place(railway, 0xff9053, s * 46.73, level + 8.12, z, 0.34, 0.29, 10, true);
      }
      for (let x = -44; x <= 44; x += 4) {
        place(railway, 0x594757, x, level - 0.1, z, 0.6, 0.32, 5.9);
        place(railway, 0xffb74a, x, level + 0.06, z + 4.3, 2, 0.13, 0.47, true);
      }
    }
    const train = parts(
      "Express",
      Array.from({ length: 8 }, () => new T.Matrix4()),
    );
    train.frustumCulled = false;
    animate = (time) => {
      for (let i = 0; i < 8; i++) {
        const near = i < 4,
          x = (((time * 53.3 + i * 24.8) % 99.2) - 49.6) * (near ? 1 : -1);
        train.setMatrixAt(i, pose(x, near ? 0.14 : -5.86, near ? 0 : 33).premultiply(railway));
      }
      train.instanceMatrix.needsUpdate = true;
    };
  }
  for (let d = water.start + 14; d < water.end - 14; d += 14)
    for (const side of [-1, 1]) {
      const lane = side * (width * 0.5 + 2.56),
        y = laneHeight(d / length),
        f = frame(d, lane, y, -side * 1.6);
      place(f, 0x2c3952, 0, -2.6, 0.1, 10, 5.2, 5.6);
      place(f, 0x06c4d2, 0, 0.31, 1.99, 9.6, 0.27, 0.27, true);
      if (trackId === "tokyo") {
        vending.push(f.clone().multiply(pose(0, 0.24, -0.93, 0.17)));
        for (const x of [-4, 4]) place(f, 0x353b56, x, 5, -0.31, 0.51, 20, 0.6);
      }
      if (metro) {
        place(f, 0x41435b, 0, 6, 0, 3.6, 24, 2.6);
        for (let i = 0; i < 4; i++)
          place(f, i === 0 ? 0xffb752 : 0x67fff3, 0, 3.4 + 2 * i, 1.39, 3.17, 0.23, 0.25, true);
        for (let j = 0; j < 6; j++) {
          const rubble = f
            .clone()
            .multiply(pose(rand() * 8 - 4, 0.4 + rand(), 1.4))
            .multiply(new T.Matrix4().makeRotationZ(rand() * 2.6));
          place(rubble, j % 3 === 0 ? 0xff8654 : 0x756d72, 0, 0, 0, 1.8, 0.55, 0.6, j % 3 === 0);
        }
      }
      if (roof) {
        place(f, 0x312f55, 0, 2.11, 0, 1.44, 4.3, 1.19);
        place(f, 0x16f0fc, 0, 2.48, 0.65, 0.68, 3.24, 0.22, true);
      }
    }
  signs.install(scene);
  if (vending.length) parts("Vendor", vending);
  scene.add(new T.Mesh(batch.finish(), material));
  const bubble = bubbles(scene);
  let elapsed = 0;
  return (dt: number, seconds?: number) => {
    elapsed += dt;
    animate(seconds ?? elapsed);
    bubble(elapsed);
  };
}
