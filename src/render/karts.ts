import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { inkPaint } from "./toon";
import { attachFlightRig, disposeFlightRig } from "./flightRig";
import type { Tier } from "./quality";
import { districtPaint } from "../game/economy/districtPaint";
import { loadAtlas } from "./atlas";
import { batchRacer, mergeItem } from "./racerBatch";
import { makeCupGear } from "./cupGear";
import { cups } from "../game/simulation/cups";

interface RacerRig {
  gear?: ReturnType<typeof makeCupGear>;
  gearOpen: number;
  wheels: THREE.Object3D[];
  feelers: THREE.Group[];
  steering: THREE.Object3D;
  torso: THREE.Object3D;
  head: THREE.Object3D;
  batch: ReturnType<typeof batchRacer>;
  glow: THREE.Mesh;
  time: number;
  spin: number;
  rearSpin: number;
  scarf?: THREE.Group;
  frontRadius: number;
  rearRadius: number;
  lean: number;
  boost: number;
  pending: boolean;
  steer: number;
  speed: number;
  hit: number;
  win: boolean;
  mobile: boolean;
  parts: ReturnType<typeof attachFlightRig>;
}

// Animation belongs to the renderer. None of these values affects physics.
const rigs = new WeakMap<THREE.Group, RacerRig>();
const steeringAxis = new THREE.Vector3(0, Math.cos(1.02), Math.sin(1.02));

/** Wear a single cup prize alongside the current paint and trail. */
export function setCupGear(group: THREE.Group, id: string | null, foil = false): void {
  const rig = rigs.get(group);
  if (!rig || (rig.gear?.id === id && rig.gear.foil === foil)) return;
  rig.gear?.dispose();
  rig.gear = undefined;
  const cup = cups.find((c) => c.id === id);
  if (!cup) {
    rig.gearOpen = 0;
    return;
  }
  rig.gear = makeCupGear(cup.id, rig.head, foil);
  group.add(rig.gear.mesh);
  const pace = Math.min(1, Math.abs(rig.speed) / 26);
  rig.gear.pose(rig.time, pace, rig.steer * pace, rig.gearOpen);
}

function node(root: THREE.Object3D, name: string): THREE.Object3D {
  const part = root.getObjectByName(name);
  if (!part) throw new Error("Missing racer part " + name);
  return part;
}

function tintPaint(rig: RacerRig, key: string, hex: THREE.ColorRepresentation, replace = false) {
  const ink = rig.batch.inks.get(key);
  if (!ink) return;
  const c = new THREE.Color(hex);
  ink.set(c.r, c.g, c.b, replace ? 1 : 0);
}

function paintBody(rig: RacerRig, color: number): void {
  for (const name of rig.batch.inks.keys()) {
    if (/^(Candy|Fairing|PackLivery|Rim|Tip)(\.|$)/.test(name)) tintPaint(rig, name, color);
  }
  for (const name of ["Wing", "Vents", "Iris", "Axle"]) tintPaint(rig, name, color, true);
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

export async function loadKit(renderer: THREE.WebGLRenderer, mobile: boolean): Promise<THREE.Group> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [bundle, wings, atlas] = await Promise.all([
    loader.loadAsync("/assets/karts/foundry.glb"),
    loader.loadAsync("/assets/karts/wings.glb"),
    loadAtlas(renderer, mobile),
  ]);
  bundle.scene.add(wings.scene);
  bundle.scene.userData.racerAtlas = atlas;
  bundle.scene.userData.mobile = mobile;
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
  atlas?: THREE.Texture,
): THREE.Group {
  const group = new THREE.Group();
  group.name = color === undefined ? "Player" : "Rival";
  const chassis = frames[kartIndex] ?? frames[0];
  const pilot = pilots[driverIndex] ?? pilots[0];
  const car = node(kit, chassis).clone();
  const torso = node(kit, pilot).clone();
  car.add(torso);
  if (chassis !== "Roadster") car.add(node(kit, "Steering").clone());
  const distant = color === undefined ? undefined : new THREE.Group();
  distant?.add(node(kit, chassis + "Far").clone(), node(kit, pilot + "Far").clone());

  const head = node(torso, pilot === "Torso" ? "Pilot" : pilot + "Head");
  const tail = torso.getObjectByName(pilot === "Torso" ? "Streamer" : pilot + "Tail");
  const feelers = ["L", "R"].map((side) =>
    pivotFor(node(head, (pilot === "Torso" ? "Feeler" : pilot) + side)));
  const prefix = chassis === "Roadster" ? "" : chassis;
  const axles = chassis === "Trike" ? ["FrontL", "FrontR", "Rear"] : ["FrontL", "FrontR", "RearL", "RearR"];
  const wheels = axles.map((name) => pivotFor(node(car, prefix + name)));
  const steering = pivotFor(node(car, "Steering"));
  const scarf = tail ? pivotFor(tail) : undefined;
  const parts = attachFlightRig(group, kit, frames.indexOf(chassis));
  const actor = [...wheels, steering, torso, head, ...feelers];
  if (scarf) actor.push(scarf);
  const key = chassis + "-" + pilot + (distant ? "-AI" : "");
  const batch = batchRacer(kit, group, car, distant, actor, parts, key, atlas);
  parts.pose = batch.poseFlight;
  const rig: RacerRig = {
    wheels, steering, torso, head, scarf, feelers, batch,
    pending: false, steer: 0, speed: 0, hit: 0, win: false, mobile: !!kit.userData.mobile, parts,
    frontRadius: [0.332, 0.281, 0.302, 0.344, 0.303][kartIndex] ?? 0.332,
    rearRadius: [0.385, 0.352, 0.469, 0.388, 0.365][kartIndex] ?? 0.385,
    lean: [0.27, 0.19, 0.32, 0.36][driverIndex] ?? 0.27,
    glow: buildGlow(), time: 0, spin: 0, rearSpin: 0, boost: 0, gearOpen: 0,
  };
  if (batch.lod) {
    parts.distant = () => batch.lod!.getCurrentLevel() === 1;
    // Animation ticks precede Three's camera-dependent LOD switch. Resolve
    // a pending near pose even on the very first frame after an overtake.
    const near = batch.lod.levels[0].object;
    near.onBeforeRender = near.onBeforeShadow = () => {
      if (rig.pending) poseDriver(rig);
    };
  }
  rigs.set(group, rig);
  poseWheels(rig, 0);
  batch.pose();
  if (color !== undefined) {
    paintBody(rig, color);
    rig.time = color % 5;
  }
  return group;
}

/** Preserve the full-detail player and the existing High cutoffs. At a touch
 * viewport of 844 x 390 the distant model takes over around 65 pixels wide. */
export function setRacerTier(group: THREE.Group, tier: Tier) {
  const rig = rigs.get(group);
  if (!rig?.batch.lod) return;
  rig.parts.distantBubbles = tier === "low" ? 6 : tier === "medium" ? 12 : rig.parts.spray.instanceMatrix.count;
  const full = rig.mobile ? 11 : 14;
  const low = rig.mobile ? 8 : 9;
  rig.batch.lod.levels[1].distance = tier === "high" ? full : tier === "medium" ? (full + low) / 2 : low;
}

/** Release all owned draw data. The kit atlas and flight materials outlive the preview. */
export function disposeRacer(group: THREE.Group): void {
  const rig = rigs.get(group);
  if (!rig) return;
  group.removeFromParent();
  rig.gear?.dispose();
  rig.batch.dispose();
  rig.glow.geometry.dispose();
  (rig.glow.material as THREE.Material).dispose();
  disposeFlightRig(group);
  group.clear();
  rigs.delete(group);
}

// Three contrasting channels survive the shadow band in the chase camera.
// Keep tires, carbon, silhouette ink and screen-printed white details intact.
function applyDistrictPaint(rig: RacerRig, [body, suit, rim]: readonly [string, string, string]) {
  for (const key of ["Candy", "Fairing", "Sakura", "Scarlet", "Gold", "Solar", "Tip", "Hose", "Wire"])
    tintPaint(rig, key, body);
  for (const key of ["Jacket", "Shell", "Ghost", "Night", "Flame", "Ember", "Stripe", "Stop", "Heat", "Lace"])
    tintPaint(rig, key, suit);
  for (const key of ["Rim", "Chrome", "Band", "Tapes", "Lamp", "Spark"]) tintPaint(rig, key, rim);
  // Only replace the printed lime region on atlas faces, keeping edge wear.
  for (const key of ["Wing", "Vents", "Iris"]) tintPaint(rig, key, body, true);
  tintPaint(rig, "Axle", rim, true);
}

export function equipRacer(group: THREE.Group, cosmetic: string | null, inks?: readonly [string, string, string]): void {
  const rig = rigs.get(group);
  if (!rig) return;
  rig.batch.reset();
  if (cosmetic === "glow-lime-pheromone") {
    if (!rig.glow.parent) group.add(rig.glow);
    rig.glow.visible = true;
  } else {
    rig.glow.removeFromParent();
  }
  if (inks) return applyDistrictPaint(rig, inks);
  const paint = districtPaint.find(p => p.id === cosmetic);
  if (paint) return applyDistrictPaint(rig, paint.inks);
  const tint = (key: string, hex: number) => tintPaint(rig, key, hex);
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
      tintPaint(rig, "Iris", 0x6afaff, true);
      tint("Iris.Fire", 0x6afaff);
      tint("Iris.Soldier", 0x6afaff);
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
  boost: number, hit: number, win: boolean, trick = false): void {
  const rig = rigs.get(group);
  if (!rig || dt <= 0) return;
  rig.time += dt;
  rig.spin = (rig.spin - speed * dt / rig.frontRadius) % (2 * Math.PI);
  rig.rearSpin = (rig.rearSpin - speed * dt / rig.rearRadius) % (2 * Math.PI);
  rig.boost = THREE.MathUtils.damp(rig.boost, boost > 0 ? 1 : 0, 12, dt);
  if (rig.gear) {
    const open = trick || boost > 0;
    rig.gearOpen = THREE.MathUtils.damp(rig.gearOpen, open ? 1 : 0, open ? 24 : 13, dt);
  }
  rig.steer = steer;
  rig.speed = speed;
  rig.hit = hit;
  rig.win = win;
  if (rig.batch.lod?.getCurrentLevel() === 1) {
    rig.pending = true;
    return;
  }
  poseDriver(rig);
}

function poseDriver(rig: RacerRig) {
  rig.pending = false;
  const { speed, steer, hit, win } = rig;
  const reaction = THREE.MathUtils.clamp(hit, 0, 1);
  const pace = Math.min(1, Math.abs(speed) / 26);
  const corner = steer * pace;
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
  rig.batch.pose();
  rig.gear?.pose(t, pace, corner, rig.gearOpen);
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
  const paint = inkPaint(0xffffff, true, undefined, true);
  paint.vertexColors = true;
  // Keep one raycastable mesh per moving arm and head. Quantized offsets
  // are baked before pivotFor restores the original Blender socket.
  for (const source of node(kit, "Mechanic").children) {
    const part = new THREE.Mesh(mergeItem(source.clone()), paint);
    part.castShadow = part.receiveShadow = true;
    part.name = source.name;
    part.userData.socket = source.userData.socket;
    mechanic.add(part);
  }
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
