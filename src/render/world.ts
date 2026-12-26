import { expressCoach } from "./metroExpress";
import { riptideClub } from "./tiltClub";
import { canyonFestival } from "./loomFestival";
import { syrupColony } from "./iceColony";
import { clockworkStation } from "./metroClock";
import { yuzuHarbor } from "./yuzuHarbor";
import { printWorks } from "./misprintWorld";
import { noodleMarket } from "./alleyNoodles";
import { skyPoster } from "./alleyMoths";
import { kilnValley } from "./onsenValley";
import { installDistrict, movingFleet } from "./alleyBatches";
import { buildRoute } from "./alleyRoutes";
import * as T from "three";
import { installLandmark } from "./alleySalvage";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { installRouteScenery } from "./alleyFlights";
import { bank, shortcutPoint, trackId, flight, water, routeLength } from "./course";
import { Batch, pose, model, ink, tenement, highRise, streetLod } from "./alleyGeometry";
import { Signs, neon } from "./alleySigns";
import { mulberry32 } from "../game/random";

const halfPi = Math.PI / 2;
const railX = -58;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

function powerLines(b: Batch, a: T.Vector3, p: T.Vector3, n: number) {
  for (let j = 0; j < n; j++) {
    const shift = v(((j % 3) - 1) * 0.5, -Math.floor(j / 3) * 1.44, 0.41 * j);
    let from = a.clone().add(shift);
    for (let k = 1; k <= 8; k++) {
      const t = k / 8;
      const to = a.clone().lerp(p, t).add(shift);
      to.y -= (1.7 + ((j * 3.47) % 2.6)) * 4 * t * (1 - t);
      b.cable(from, to, j % 3 ? 0.071 : 0.12, 0x100e22);
      from = to;
    }
  }
}

// A tapered radio mast and its switchyard frame the elevated express descent.
function relayStation(b: Batch, signs: Signs) {
  const origin = pose(-157, -7, -68);
  const at = (x: number, y: number, z: number) => v(x, y, z).applyMatrix4(origin);
  const box = (
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    lit = false,
  ) => b.box(color, x - 157, y - 7, z - 68, w, h, d, lit);
  const red = 0xff3052,
    iron = 0x942d48,
    steel = 0x4e4b70;
  box(0x252644, 0, 3, 0, 29, 6, 25);
  const radius = (y: number) => 1.21 + 11.65 * ((42 - y) / 36) ** 1.75;
  for (let y = 6; y < 42; y += 6) {
    const r = radius(y),
      r2 = radius(y + 6),
      paint = y % 12 === 0 ? 0xff7354 : 0xbd3e46;
    for (const s of [-1, 1]) {
      box(paint, s * r, y, 0, 0.48, 0.62, 2 * r + 0.4, true);
      box(paint, 0, y, s * r, 2 * r + 0.4, 0.62, 0.48, true);
      for (const t of [-1, 1]) {
        const a = at(r * s, y, r * t);
        b.cable(a, at(r2 * s, y + 6, r2 * t), 0.95, paint);
        b.cable(a, at(-r2 * s, y + 6, r2 * t), 0.29, iron);
        b.cable(a, at(r2 * s, y + 6, -r2 * t), 0.29, iron);
        box(red, r * s, y + 0.44, r * t, 1.12, 0.76, 1.12, true);
        if (s > 0) signs.add(signs.halo, origin, r * s + 0.63, y + 0.5, r * t, 10, 10, halfPi, red);
      }
    }
  }
  for (const [y, w] of [
    [23, 14],
    [40, 7.5],
  ]) {
    box(0x313255, 0, y, 0, w, 3.5, w);
    box(0xff5d34, 0, y + 1.6, 0, w + 0.48, 0.45, w + 0.48, true);
    box(0xffaf75, 0, y - 1.6, 0, w + 0.48, 0.4, w + 0.48, true);
    for (const s of [-1, 1])
      for (let j = -3; j <= 3; j++) {
        box(0xffc797, w * 0.5 * s, y, j * w * 0.13, 0.18, 1.54, w * 0.088, true);
        box(0xffc797, j * w * 0.13, y, w * 0.5 * s, w * 0.088, 1.54, 0.18, true);
      }
  }
  for (let i = 0; i < 6; i++)
    box(i % 2 ? 0xff5936 : 0xffbc94, 0, 42 + 2.6 * i, 0, 1.75 - 0.23 * i, 2.62, 1.75 - 0.23 * i, true);
  box(red, 0, 56, 0, 0.93, 0.93, 0.93, true);
  signs.add(signs.halo, origin, 1, 56, 0, 14, 14, halfPi, red);
  for (const [x, z, h] of [
    [23, 0, 13],
    [39, 5, 8],
    [55, 3, 10],
    [70, 2, 7],
  ]) {
    box(0x1c1f36, x, h / 2, z, 15.7, h, 18);
    for (const s of [-1, 1]) {
      box(steel, x, h + 0.28, z + 8 * s, 15.5, 0.57, 0.48);
      box(0xff8c39, x, h - 0.57, z + 9.02 * s, 15, 0.19, 0.17, true);
      for (let i = -3; i <= 3; i++) box(steel, x + i * 2, h * 0.5, z + s * 9.05, 0.36, h, 0.18);
    }
    for (const j of [-4, 4]) {
      box(steel, x + j, h + 1, z, 4, 2, 9);
      for (let i = -3; i <= 3; i++) box(0x151633, x + j, h + 2, z + i, 3.3, 0.18, 0.5);
    }
    box(0x494263, x + 5, h + 4, z + 6, 0.48, 8, 0.48);
    box(red, x + 5, h + 8, z + 6, 0.74, 0.6, 0.74, true);
  }
}

function ventPlumes(scene: T.Scene, vents: T.Vector3[]) {
  // Each vent has four billowing lobes and tiny sodium-lit droplets.
  const data: number[] = [],
    phase: number[] = [];
  for (const p of vents) {
    for (let k = 0; k < 16; k++) {
      data.push(p.x, p.y, p.z);
      phase.push(k);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(data, 3));
  geo.setAttribute("phase", new T.Float32BufferAttribute(phase, 1));
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `
    attribute float phase;
    uniform float clock;
    varying float alpha;
    varying float vapor;
    void main(){
      vapor=1.-step(3.5,phase);
      float t=fract(.25*phase + .043*position.z + clock*(.23 + .011*phase));
      vec3 p=position;
      p.y+=.16+6.*t;
      p.x+=t*(1.9*sin(clock*.92+phase*5.)+.93);
      p.z+=1.72*t*sin(4.*phase+clock);
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp((1.+2.8*t)*mix(33.,1250.,vapor)/max(1.,-view.z),1.,230.);
      alpha=(1.-t)*(1.-smoothstep(32.,92.,-view.z))*mix(.85,.31,vapor)*smoothstep(0.,.08,t);
    }`,
    fragmentShader: `
    varying float alpha;
    varying float vapor;
    void main(){
     float r=length(gl_PointCoord-.5);
     gl_FragColor=vec4(mix(vec3(1.,.45,.16),vec3(.54,.64,.79),vapor),alpha*(1.-smoothstep(.07,.5,r)));
    }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  scene.add(new T.Points(geo, material));
  return (time: number) => {
    material.uniforms.clock.value = time;
  };
}

export async function createWorld(
  scene: T.Scene,
  points: T.Vector3[],
  width: number,
  _seed: number,
  _sunset: boolean,
) {
  if (trackId === "tilt") return riptideClub(scene, points, width);
  if (trackId === "loom") return canyonFestival(scene, points, width);
  if (trackId === "ice") return syrupColony(scene, points, width);
  if (trackId === "yuzu") return yuzuHarbor(scene, points, width);
  if (trackId === "onsen") return kilnValley(scene, points, width);
  if (trackId === "press") return printWorks(scene, points, width);
  const [asset, landmark] = await Promise.all([
    trackId !== "tokyo"
      ? new T.Group()
      : new GLTFLoader()
          .setMeshoptDecoder(MeshoptDecoder)
          .loadAsync("/assets/props/alley.glb")
          .then((g) => g.scene),
    installLandmark(scene),
  ]);
  asset.updateMatrixWorld(true);
  const signs = new Signs(trackId !== "roof");
  if (trackId === "roof") {
    // Share the station posters with the tank's glass-side buildings.
    for (let i = 0; i < 12; i++) signs.signs.push(skyPoster(i % 6, i >= 6));
  }
  const kit = new Map<string, { geometry: T.BufferGeometry; poses: T.Matrix4[] }>();
  function register(name: string, geometry: T.BufferGeometry) {
    kit.set(name, { geometry, poses: [] });
  }
  if (trackId === "tokyo")
    for (const name of ["Vendor", "MilkCrate", "Tank", "Sodium", "Shutter"])
      register(name, model(asset.getObjectByName(name)!));
  const coach = trackId === "metro" ? expressCoach() : null;
  const animateLegs = installRouteScenery(scene, coach, signs, place);
  if (trackId !== "tokyo") {
    const station = trackId === "metro" ? clockworkStation(scene, signs) : null;
    const animate = buildRoute(scene, points, coach, signs, ventPlumes);
    return (dt: number, p: T.Vector3, seconds?: number, lap = 1) => {
      animate(dt, p, seconds, lap);
      animateLegs(dt, seconds);
      landmark(dt, seconds ?? 0, lap);
      station?.(dt, seconds);
    };
  }
  scene.background = new T.Color(0x362b61);
  scene.fog = new T.Fog(0x362b61, 31, 214);
  const rand = mulberry32(2027);
  register("office", highRise(2));
  const heights: number[] = [];
  for (let i = 0; i < 6; i++) {
    const shop = tenement(i);
    heights.push(shop.height);
    register("shop" + i, shop.geometry);
  }
  const ground = new Batch(),
    lines = ground;
  const material = ink();
  relayStation(ground, signs);
  const vents: T.Vector3[] = [];
  const kitchen = noodleMarket(ground, signs, vents);
  const alleys: T.Vector3[] = [];
  const service = Array.from({ length: 115 }, (_, i) => shortcutPoint(i / 114));
  // Signed separation from the two swept ribbons, including the hidden service lane.
  function empty(p: T.Vector3, reach: number) {
    const clear = (line: T.Vector3[], r: number) =>
      !line.some((q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < (r + reach + 0.65) ** 2);
    return clear(points, width * 0.5) && clear(service, 9.65);
  }
  function place(name: string, transform: T.Matrix4) {
    kit.get(name)!.poses.push(transform);
  }
  const local = (frame: T.Matrix4, x: number, y: number, z: number, yaw = 0) =>
    frame.clone().multiply(pose(x, y, z, yaw));
  function lamp(frame: T.Matrix4) {
    place("Sodium", frame);
    signs.add(signs.halo, frame, 0, 11.74, 5.2, 9.8, 9.8, 0, 0xff8034);
    signs.add(signs.halo, frame, 0, 11.73, 4.83, 10.6, 8.4, 0, 0xffb342, true);
  }
  function streetShop(p: T.Vector3, yaw: number, i: number, kind: number) {
    // Bounding circle includes the entire raised apron and road-facing details.
    if (
      !empty(p, 16.65) ||
      (Math.abs(p.x + 27) < 17 && Math.abs(p.z) < 40) ||
      Math.abs(p.x - railX) < 19.2 ||
      alleys.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 19.95)
    )
      return false;
    alleys.push(p);
    const base = pose(p.x, p.y, p.z, yaw);
    place("shop" + i, base);
    place("Shutter", local(base, 0, 0, 7.48));
    signs.add(signs.signs[i], base, 0, 12.28, 7.85, 15.2, 3.41);
    signs.add(signs.halo, base, 0, 12.1, 8, 26, 9, 0, neon[i]);
    for (const side of [-1, 1]) {
      signs.add(signs.signs[6 + i], base, -8.62 + 0.405 * side, 15.5, 11.78, 3.15, 11.58, side * halfPi);
      signs.add(signs.halo, base, -8.62 + 0.44 * side, 15.5, 11.78, 9, 18, side * halfPi, neon[i]);
    }
    if (kind === 1 || (kind === 2 && i % 2 === 0)) {
      signs.add(kitchen, base, 0, 4.4, 7.925, 12.68, 6);
      signs.add(signs.halo, base, 0, 4.29, 8.1, 19.41, 12.6, 0, 0xff5931);
    } else signs.add(signs.tags[i % 2], base, 0, 4.4, 7.925, 11.25, 6);
    signs.add(signs.halo, base, 0, 8.9, 8.9, 14, 6, 0, 0xffb164);
    signs.add(signs.halo, base, 0, 0.026, 11, 19, 12, 0, neon[i], true);
    if (i % 2 === 0) place("Tank", local(base, 1.6, heights[i] + 2, 1));
    if (kind === 0 || kind === 1) {
      const cabinet = local(base, 5.52, 0, 10.38, -0.055);
      place("Vendor", cabinet);
      signs.add(signs.logo, cabinet, -0.74, 3.43, 2.39, 3.79, 1.32);
      signs.add(signs.halo, cabinet, 0, 7.2, 2.99, 12, 9, 0, 0x39bfff);
      signs.add(signs.halo, cabinet, 0, 0.065, 3, 11, 9, 0, 0x37c6ff, true);
    }
    if (kind === 0 || kind === 2) {
      place("MilkCrate", local(base, -6.94, 0, 10.84, 0.13));
      place("MilkCrate", local(base, -6.91, 3.49, 10.78, -0.1));
      place("MilkCrate", local(base, -2.17, 0, 10.73, -0.07));
    }
    if (kind === 3) {
      // Rusted fence, tension posts and repeating diamond mesh.
      for (const x of [-9.2, 0, 9.2]) {
        const a = v(x, 0, 12.45).applyMatrix4(base),
          b = a.clone().add(v(0, 6.93, 0));
        lines.cable(a, b, 0.19, 0x9b5540);
      }
      for (const h of [0.33, 6.36])
        lines.cable(
          v(-9.2, h, 12.45).applyMatrix4(base),
          v(9.2, h, 12.45).applyMatrix4(base),
          0.16,
          0x935951,
        );
      signs.add(signs.fence, base, 0, 3.36, 12.44, 18.4, 6.03);
    }
    if (kind === 1 || kind === 3) {
      const pt = v(-4.1, 0.026, 11.25).applyMatrix4(base);
      for (const [y, r, color] of [
        [0, 1.43, 0x111125],
        [0.042, 1.23, 0x323552],
      ]) {
        ground.append(
          new T.CylinderGeometry(r, r, 0.065, 16),
          pose(pt.x, pt.y + y, pt.z),
          new T.Color(color),
        );
      }
      for (let j = -3; j <= 3; j++)
        ground.box(0x13162a, pt.x, pt.y + 0.091, pt.z + j * 0.28, 2.19 - j * j * 0.068, 0.034, 0.114);
      vents.push(pt);
    }
    return true;
  }
  // Deliberate grid frontage in the title camera and on both sides of the launch straight.
  for (const side of [1, -1]) {
    for (const [x, shop, kind] of [
      [-165, 1, 1],
      [-144, 0, 2],
      [-123, 2, 0],
      [-102, 1, 1],
      [-81, 5, 3],
      [82, 4, 1],
      [103, 3, 0],
    ]) {
      streetShop(v(x, -0.29, side * 29.7), side > 0 ? Math.PI : 0, (shop + (side === 1 ? 0 : 3)) % 6, kind);
    }
  }
  function station(index: number, side: number, d: number) {
    const n = points.length;
    const forward = points[(index + 1) % n]
      .clone()
      .sub(points[(index + n - 1) % n])
      .setY(0)
      .normalize();
    const inward = v(forward.z * side, 0, -forward.x * side);
    const p = points[index].clone().addScaledVector(inward, -d);
    p.y += side * 12.3 * Math.tan(bank(index / n)) - 0.24;
    return { p, yaw: Math.atan2(inward.x, inward.z) };
  }
  for (const side of [1, -1]) {
    for (let index = 0; index < points.length; index += 2) {
      const { p, yaw } = station(index, side, 30.5);
      const d = (index * routeLength()) / points.length;
      if (d > flight.ramp - 18 && d < flight.end + 10) p.y = 1;
      if (d > water.start - 8 && d < water.end + 6) p.y = 3;
      streetShop(p, yaw, Math.floor(rand() * 6), Math.floor(rand() * 4));
    }
  }
  // Distant blocks are still three dimensional and receive the same depth fog.
  for (let x = -382; x < 330; x += 37)
    for (let z = -310; z < 260; z += 36) {
      const p = v(x + rand() * 6, 0, z + rand() * 5);
      if (
        Math.abs(p.x - railX) < 20 ||
        !empty(p, 42) ||
        alleys.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 34)
      )
        continue;
      const style = Math.floor(rand() * 6);
      place("office", pose(p.x, 0, p.z, style * halfPi).scale(v(1, (56 + style * 11) / 78, 1)));
    }
  // Sidewalk skirts are below the asphalt profile including the steepest banks.
  for (const side of [-1, 1]) {
    let previous: T.Vector3 | undefined;
    for (let i = 0; i < points.length; i += 14) {
      const { p, yaw } = station(i, side, 14.65);
      const d = (i * routeLength()) / points.length;
      if (
        (d > 52 && d < 113) ||
        (d > flight.ramp - 18 && d < flight.end + 9) ||
        (d > water.start - 14 && d < water.end + 12)
      ) {
        previous = undefined;
        continue;
      }
      if (!empty(p, 0.96) || Math.abs(p.x - railX) < 5) continue;
      ground.box(0x35334b, p.x, (p.y - 7) / 2, p.z, 1.72, p.y + 7, 1.7);
      lamp(pose(p.x, p.y, p.z, yaw));
      const top = p.clone().setY(25.2 + Math.max(p.y, 0) + rand() * 3);
      lines.cable(p, top, 0.29, 0x3e354e);
      for (const y of [-0.35, -1.87]) {
        lines.cable(top.clone().add(v(-0.85, y, -0.6)), top.clone().add(v(0.85, y, 2.3)), 0.19, 0x554466);
      }
      if (previous && previous.distanceTo(top) < 56 && (top.x - railX) * (previous.x - railX) > 0)
        powerLines(lines, previous, top, 5);
      if (side === 1 && i % 42 === 0) {
        const other = station(i, -1, 15.4).p;
        if (empty(other, 1) && Math.abs(other.x - railX) > 5 && (other.x - railX) * (top.x - railX) > 0) {
          other.y = top.y;
          lines.cable(other.clone().setY(-7), other, 0.26, 0x3e354e);
          powerLines(lines, top, other, 4);
        }
      }
      previous = top;
    }
  }
  // Raised Yamanote-style commuter service. No support piers inside either ribbon.
  ground.box(0x16172e, 0, -23.5, 0, 950, 1, 920);
  ground.box(0x32304e, railX, 32, 0, 7.43, 2.15, 940);
  for (const s of [-1, 1]) {
    ground.box(0x555475, railX + s * 3.58, 32.6, 0, 0.48, 1.99, 940);
    ground.box(0x1e213e, railX + s * 2.27, 30.58, 0, 0.86, 1.27, 940);
    ground.box(0x84829e, railX + s * 1.41, 33.17, 0, 0.18, 0.19, 940);
  }
  for (let z = -365; z <= 365; z += 27) {
    if (empty(v(railX, 0, z), 3.33)) {
      ground.box(0x494564, railX, 11.48, z, 3.81, 37, 3.7);
      ground.box(0x48446f, railX, 29.47, z, 7, 1.78, 4.41);
    }
    for (const s of [-1, 1]) {
      ground.box(0x242443, railX + s * 3.54, 37.36, z, 0.19, 8, 0.19);
      ground.box(0xff3551, railX + s * 3.92, 32.6, z, 0.38, 0.26, 2.75, true);
    }
    ground.box(0x242443, railX, 41.32, z, 7.3, 0.25, 0.23);
  }
  ground.box(0x131028, railX, 40, 0, 0.09, 0.08, 815);
  scene.add(new T.Mesh(ground.finish(), material));
  const cars = movingFleet(scene, material, model(asset.getObjectByName("Express")!), "Viaduct train", 5);
  for (const car of cars.poses) car.makeRotationY(-halfPi);
  signs.install(scene);
  const plume = ventPlumes(scene, vents);
  installDistrict(
    scene,
    material,
    [...kit.entries()].map(([name, item]) => ({ name, ...item, far: streetLod(name) })),
  );
  let elapsed = 0;
  const tick = (dt: number, _player: T.Vector3, _raceTime?: number, lap = 1) => {
    elapsed += dt;
    animateLegs(dt, _raceTime);
    landmark(dt, elapsed, lap);
    const nose = ((elapsed * 35 + 421) % 872) - 436;
    for (let i = 0; i < 5; i++) cars.poses[i].setPosition(railX, 33.23, nose - i * 24.8);
    plume(elapsed);
    for (let i = 0; i < signs.flicker.length; i++)
      signs.flicker[i].color.setScalar(Math.sin(elapsed * 8.38) > 0.86 ? 0.33 : 1);
  };
  tick(0, points[0]);
  return tick;
}
