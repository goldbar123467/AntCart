import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { toonify } from "./toon";
import { attachFlightRig } from "./flightRig";

type Paint = THREE.MeshBasicMaterial | THREE.MeshLambertMaterial;

interface RacerRig {
  wheels: THREE.Object3D[];
  feelers: THREE.Group[];
  steering: THREE.Object3D;
  torso: THREE.Object3D;
  head: THREE.Object3D;
  paints: Map<string, Paint>;
  original: Map<Paint, { color: THREE.Color; map: THREE.Texture | null }>;
  glow: THREE.Mesh;
  time: number;
  spin: number;
  rearSpin: number;
  scarf?: THREE.Group;
  frontRadius: number;
  rearRadius: number;
  lean: number;
  boost: number;
}

// Animation belongs to the renderer. None of these values affects physics.
const rigs = new WeakMap<THREE.Group, RacerRig>();
const recolors = new WeakMap<THREE.Texture, Map<number, THREE.Texture>>();
const steeringAxis = new THREE.Vector3(0, Math.cos(1.02), Math.sin(1.02));

function node(root: THREE.Object3D, name: string): THREE.Object3D {
  const part = root.getObjectByName(name);
  if (!part) throw new Error("Missing racer part " + name);
  return part;
}

// Keep the printed vents, ink and pinstripes intact while changing the paint.
function repaint(map: THREE.Texture, color: number): THREE.Texture {
  let variants = recolors.get(map);
  if (!variants) {
    variants = new Map();
    recolors.set(map, variants);
  }
  const old = variants.get(color);
  if (old) return old;
  const surface = document.createElement("canvas");
  surface.width = map.image.width;
  surface.height = map.image.height;
  const ctx = surface.getContext("2d")!;
  ctx.drawImage(map.image, 0, 0);
  const pixels = ctx.getImageData(0, 0, surface.width, surface.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 1] < 160 || data[i] < 90 || data[i + 2] > 112) continue;
    const shade = data[i + 1] / 255;
    data[i] = (color >> 16) * shade;
    data[i + 1] = ((color >> 8) & 255) * shade;
    data[i + 2] = (color & 255) * shade;
  }
  ctx.putImageData(pixels, 0, 0);
  const result = new THREE.CanvasTexture(surface);
  result.flipY = map.flipY;
  result.anisotropy = map.anisotropy;
  result.colorSpace = map.colorSpace;
  variants.set(color, result);
  return result;
}

function paintBody(rig: RacerRig, color: number): void {
  for (const [name, paint] of rig.paints) {
    if (/^(Candy|Fairing|PackLivery|Rim|Tip)(\.|$)/.test(name)) paint.color.setHex(color);
  }
  for (const name of ["Wing", "Vents", "Iris", "Axle"]) {
    const paint = rig.paints.get(name);
    if (!paint) continue;
    const source = rig.original.get(paint)?.map;
    if (source) paint.map = repaint(source, color);
  }
}

function buildGlow(): THREE.Mesh {
  const material = new THREE.MeshBasicMaterial({
    color: 0xbcff1b, toneMapped: false, opacity: 0.57, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.66, 1, 24), material);
  glow.name = "Pheromone";
  glow.rotation.x = -Math.PI / 2;
  glow.scale.set(1.02, 1.22, 1);
  glow.position.y = 0.045;
  glow.visible = false;
  return glow;
}

const frames = ["Roadster", "Coupe", "Trike", "Rail", "Muscle"] as const;
const pilots = ["Torso", "Bruiser", "Phantom", "Rebel"] as const;

export async function loadKit(): Promise<THREE.Group> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [bundle, wings] = await Promise.all([
    loader.loadAsync("/assets/karts/foundry.glb"),
    loader.loadAsync("/assets/karts/wings.glb"),
  ]);
  bundle.scene.add(wings.scene);
  return bundle.scene;
}

// Meshopt recenters leaf geometry to quantize it. Restore the original Blender
// hinge from exported object extras, keeping its local offset on the child.
function pivotFor(mesh: THREE.Object3D): THREE.Group {
  const anchor = new THREE.Group();
  anchor.name = mesh.name + "Pivot";
  anchor.position.fromArray(mesh.userData.socket);
  mesh.position.sub(anchor.position);
  mesh.parent!.add(anchor);
  anchor.add(mesh);
  return anchor;
}

export function createRacer(
  kit: THREE.Group, color?: number, driverIndex = 0, kartIndex = 0,
): THREE.Group {
  const group = new THREE.Group();
  group.name = color === undefined ? "Player" : "Rival";
  const chassis = frames[kartIndex] ?? frames[0];
  const pilot = pilots[driverIndex] ?? pilots[0];
  const car = node(kit, chassis).clone();
  const torso = node(kit, pilot).clone();
  car.add(torso);
  if (chassis !== "Roadster") car.add(node(kit, "Steering").clone());
  if (color === undefined) {
    group.add(car);
  } else {
    // Both LOD parts already include the seat offset and the authored livery.
    const distant = new THREE.Group();
    distant.add(node(kit, chassis + "Far").clone(), node(kit, pilot + "Far").clone());
    const lod = new THREE.LOD();
    lod.addLevel(car, 0);
    lod.addLevel(distant, 14, 0.1);
    group.add(lod);
  }
  toonify(group);
  const paints = new Map<string, Paint>();
  const original = new Map<Paint, {color: THREE.Color; map: THREE.Texture | null}>();
  group.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const paint = part.material as Paint;
    const ink = paint.name === "Outline";
    part.castShadow = !ink;
    part.receiveShadow = !ink;
    if (paint.map) paint.map.anisotropy = 4;
    paints.set(paint.name, paint);
    original.set(paint, { color: paint.color.clone(), map: paint.map });
  });

  const head = node(torso, pilot === "Torso" ? "Pilot" : pilot + "Head");
  const tail = torso.getObjectByName(pilot === "Torso" ? "Streamer" : pilot + "Tail");
  const feelers = ["L", "R"].map((side) =>
    pivotFor(node(head, (pilot === "Torso" ? "Feeler" : pilot) + side)));
  const prefix = chassis === "Roadster" ? "" : chassis;
  const axles = chassis === "Trike" ? ["FrontL", "FrontR", "Rear"] : ["FrontL", "FrontR", "RearL", "RearR"];
  const rig: RacerRig = {
    wheels: axles.map((name) => pivotFor(node(car, prefix + name))),
    feelers, head, steering: pivotFor(node(car, "Steering")), torso,
    scarf: tail ? pivotFor(tail) : undefined,
    frontRadius: [0.332, 0.281, 0.302, 0.344, 0.303][kartIndex] ?? 0.332,
    rearRadius: [0.385, 0.352, 0.469, 0.388, 0.365][kartIndex] ?? 0.385,
    lean: [0.27, 0.19, 0.32, 0.36][driverIndex] ?? 0.27,
    paints, original, glow: buildGlow(), time: 0, spin: 0, rearSpin: 0, boost: 0,
  };
  rigs.set(group, rig);
  attachFlightRig(group, kit, frames.indexOf(chassis));
  poseWheels(rig, 0);
  if (color !== undefined) {
    paintBody(rig, color);
    rig.time = color % 5;
  }
  return group;
}

export function equipRacer(group: THREE.Group, cosmetic: string | null): void {
  const rig = rigs.get(group);
  if (!rig) return;
  for (const [paint, { color, map }] of rig.original) {
    paint.color.copy(color);
    paint.map = map;
  }
  if (cosmetic === "glow-lime-pheromone") {
    if (!rig.glow.parent) group.add(rig.glow);
    rig.glow.visible = true;
  } else {
    rig.glow.removeFromParent();
  }
  const tint = (key: string, hex: number) => rig.paints.get(key)?.color.setHex(hex);
  switch (cosmetic) {
    case "livery-honeydew": paintBody(rig, 0x2df58e); break;
    case "wrap-crimson-mandible":
      paintBody(rig, 0xb20543);
      tint("Stripe", 0x1f102e);
      break;
    case "antenna-golden-tip": tint("Tip", 0xff9f17); break;
    case "carapace-sky-blue":
      tint("Shell", 0x31abff);
      tint("Jacket", 0x2587fd);
      tint("Flame", 0x31abff);
      tint("Ghost", 0x31abff);
      break;
    case "stripe-pink-aphid":
      tint("Stripe", 0xff68cc);
      tint("Candy", 0xff68cc);
      break;
    case "wheels-sugar": tint("Rim", 0xfffaee); break;
    case "eyes-cyan-compound": {
      tint("Iris", 0x6afaff);
      tint("Iris.Fire", 0x6afaff);
      tint("Iris.Soldier", 0x6afaff);
      const paint = rig.paints.get("Iris");
      if (paint?.map) paint.map = repaint(paint.map, 0x6afaff);
      break;
    }
  }
}

// Rotate tire treads locally. Negative camber stays fixed relative to the axle.
function poseWheels(rig: RacerRig, steer: number): void {
  for (let i = 0; i < rig.wheels.length; ++i) {
    const front = i < 2;
    const camber = rig.wheels[i].position.x === 0 ? 0 : (front ? 0.054 : 0.111) * (i % 2 ? -1 : 1);
    rig.wheels[i].rotation.set(
      front ? rig.spin : rig.rearSpin, front ? steer * 0.36 : 0, camber, "YZX",
    );
  }
}

export function animateRacer(group: THREE.Group, dt: number, speed: number, steer: number,
  boost: number, hit: number, win: boolean): void {
  const rig = rigs.get(group);
  if (!rig || dt <= 0) return;
  rig.time += dt;
  rig.spin = (rig.spin - speed * dt / rig.frontRadius) % (2 * Math.PI);
  rig.rearSpin = (rig.rearSpin - speed * dt / rig.rearRadius) % (2 * Math.PI);
  const reaction = THREE.MathUtils.clamp(hit, 0, 1);
  const pace = Math.min(1, Math.abs(speed) / 26);
  const corner = steer * pace;
  rig.boost = THREE.MathUtils.damp(rig.boost, boost > 0 ? 1 : 0, 12, dt);
  poseWheels(rig, steer);
  rig.steering.quaternion.setFromAxisAngle(steeringAxis, steer * 0.35);
  const t = rig.time;
  const bounce = (win ? 0.10 * Math.abs(Math.sin(t * 6)) : 0)
    + rig.boost * (0.024 + 0.018 * Math.sin(t * 23)) + 0.009 * Math.sin(t * 3);
  rig.torso.position.y = 0.52 + bounce;
  rig.torso.rotation.set(-0.045 + 0.075 * rig.boost - 0.18 * reaction, steer * 0.04, corner * rig.lean);
  rig.scarf?.rotation.set(Math.sin(t * 13) * (0.025 + pace * 0.086) - 0.16 * pace - 0.095 * rig.boost,
    -corner * 0.48 + Math.cos(t * 9) * 0.066, Math.cos(t * 18) * pace * 0.058);
  rig.head.rotation.set(-0.056 - 0.035 * rig.boost - 0.16 * reaction, steer * 0.34 + Math.sin(t * 1.4) * 0.055,
    corner * 0.054 + (win ? Math.sin(t * 6) * 0.19 : 0));
  for (let i = 0; i < 2; ++i) {
    rig.feelers[i].rotation.set(0.084 * pace + 0.08 * rig.boost - 0.235 * reaction,
      0, Math.sin(t * 5 + i * 2.5) * 0.082 - corner * 0.18);
  }
}

interface MechanicRig {
  head: THREE.Group;
  torch: THREE.Group;
  striker: THREE.Group;
  wrench: THREE.Group;
  guard: THREE.Group;
  time: number;
}

const mechanics = new WeakMap<THREE.Group, MechanicRig>();

/** Tick faces -Z. Read TorchTip's world position after animateMechanic for welding sparks. */
export function createMechanic(kit: THREE.Group): THREE.Group {
  const mechanic = new THREE.Group();
  mechanic.name = "Tick";
  mechanic.add(node(kit, "Mechanic").clone());
  toonify(mechanic);
  mechanic.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    part.castShadow = part.receiveShadow = part.material.name !== "Outline";
  });
  const rig = {
    head: pivotFor(node(mechanic, "TickHead")),
    torch: pivotFor(node(mechanic, "WeldHand")),
    striker: pivotFor(node(mechanic, "StrikerHand")),
    wrench: pivotFor(node(mechanic, "WrenchHand")),
    guard: pivotFor(node(mechanic, "GuardHand")),
    time: 0,
  };
  mechanics.set(mechanic, rig);
  const tip = new THREE.Object3D();
  tip.name = "TorchTip";
  tip.position.set(0.9, 1.22, -0.9).sub(rig.torch.position);
  rig.torch.add(tip);
  return mechanic;
}

export function animateMechanic(mechanic: THREE.Group, dt: number): void {
  const rig = mechanics.get(mechanic);
  if (!rig || dt <= 0) return;
  const t = rig.time += dt;
  const flick = Math.pow(Math.max(0, Math.sin(t * 3.1)), 8);
  const arc = Math.sin(t * 2.3);
  rig.head.rotation.set(-0.13 + 0.04 * arc - flick * 0.08, -0.19 - 0.12 * arc, -0.055);
  rig.torch.rotation.set(0.041 * arc, 0.026 * Math.cos(t * 2.3), 0.038 * flick);
  rig.striker.rotation.set(0.061 * arc - 0.105 * flick, 0.03 * Math.cos(t * 2.3), 0.04 * flick);
  rig.guard.rotation.set(-0.137 * arc, -0.133 + 0.066 * flick, 0.075);
  rig.wrench.rotation.set(Math.sin(t * 1.2) * 0.124, 0.062, -0.106 * flick);
}
