import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { inkPaint, MAX_JOINTS } from "./toon";
import { attachFlightRig, disposeFlightRig } from "./flightRig";
import type { Tier } from "./quality";
import { districtPaint } from "../game/economy/districtPaint";
import { batchRacer, mergeItem } from "./racerBatch";
import { makeCupGear } from "./cupGear";
import { dropDesign, redressDesign, wearDesign } from "./sprayPaint";
import { cups } from "../game/simulation/cups";
import { Springs, type Mover } from "./kartMotion";
import sockets from "./kartSockets.json";
import {
  chassisIds, finishes, fittedIn, loadLoadout, rivalLoadout, sameLoadout, slots, slotsOf, stockLoadout, type Loadout, type Slot,
} from "../game/kartParts";
import { speakUp } from "./partVoices";
import { neonUnder, tailPuffs, type Puffs } from "./kartBreath";
export { slotsOf };

/** How a kart and its driver behave while they wait for GO and jump away. */
export interface Waiting {
  /** Throttle, 0 to 1. The body trembles and the rear wheels spin. */
  rev: number;
  /** Turns the head, in radians to the left. Far turns take the chest along. */
  look?: number;
  /** Tips the head back, in radians. */
  nod?: number;
  /** Front wheels off the ground, in radians. */
  lift?: number;
}

/** One arm. `hold` is where its hand sits on the wheel that points straight ahead,
 * `reach` the way there from the shoulder. Both in the game's axes. */
interface Arm {
  joint: THREE.Object3D;
  hold: THREE.Vector3;
  reach: THREE.Vector3;
  /** Along the rim, where the fingers lie. */
  along: THREE.Vector3;
}
interface RacerRig {
  /** The drawn body. Leaning it does not touch anything the race knows about. */
  stance: THREE.Object3D;
  /** The sprung body, on its own joint. The wheels stay on the road. */
  hull: THREE.Object3D;
  /** Carries what others put on the kart. It moves like the hull. */
  rack: THREE.Group;
  springs: Springs;
  puffs?: Puffs;
  /** Hub heights at rest, and the name each wheel has in kartSockets.json. */
  hubs: { tag: string; at: number }[];
  neon?: THREE.Mesh;
  movers: Mover[];
  loadout: Loadout;
  /** Dressed from the save, and changes when the save does. */
  saved: boolean;
  build: { kit: THREE.Group; color?: number; driver: number; kart: number; atlas?: THREE.Texture };
  wait?: Waiting;
  /** Metres from the camera where the simple model takes over. */
  farFrom: number;
  /** The distance set just now, and how many rivals may be drawn in full. */
  cut: number;
  fullModels: number;
  /** Metres from the camera, for the ranking. */
  away: number;
  gear?: ReturnType<typeof makeCupGear>;
  gearOpen: number;
  wheels: THREE.Object3D[];
  feelers: THREE.Group[];
  /** Each hangs in its shoulder and reaches for the point of the rim it holds. */
  arms: Arm[];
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
  boosting: boolean;
  steer: number;
  speed: number;
  hit: number;
  wasHit: number;
  win: boolean;
  mobile: boolean;
  parts: ReturnType<typeof attachFlightRig>;
}

// Animation belongs to the renderer. None of these values affects physics.
const rigs = new WeakMap<THREE.Group, RacerRig>();
const steeringAxis = new THREE.Vector3(0, Math.cos(1.02), Math.sin(1.02));
/** Where every driver sits, the hinge of the torso. */
const seated = new THREE.Vector3(0, 0.52, 0.208);
/** Joints that no part can take: car, hull, wheels, wheel, torso, head, feelers,
 * scarf, arms and what the flight rig needs. */
const fixed = 19;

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
  rig.gear = makeCupGear(cup.id, { name: rig.head.name.replace(/Pivot$/, ""), matrix: rig.batch.matrixOf(rig.head) }, foil);
  group.add(rig.gear.mesh);
  const pace = Math.min(1, Math.abs(rig.speed) / 26);
  rig.gear.pose(rig.time, pace, rig.steer * pace, rig.gearOpen);
}

function node(root: THREE.Object3D, name: string): THREE.Object3D {
  const part = root.getObjectByName(name);
  if (!part) throw new Error("Missing racer part " + name);
  return part;
}

/** Recolor a family of paints. "Body" covers Body.Razor, Body.Tape and so on. */
function tintPaint(rig: RacerRig, family: string, hex: THREE.ColorRepresentation) {
  const c = new THREE.Color(hex);
  for (const [name, ink] of rig.batch.inks) {
    if (name === family || name.startsWith(family + ".")) ink.set(c.r, c.g, c.b, 0);
  }
}

// A rival wears its team color on every large panel, so it can be told apart
// from far behind. Helmets and suits keep the colors of the driver.
function paintBody(rig: RacerRig, color: number): void {
  for (const family of ["Body", "Rim", "Tip", "Scarf"]) tintPaint(rig, family, color);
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

const chassisList = chassisIds.map((id) => (sockets as unknown as Record<string, Chassis>)[id]);
interface Chassis {
  node: string;
  paint: { Body: string; Rim: string; Trim: string };
  /** Hub, radius and width of each tyre, in Blender axes. */
  wheels: Record<string, { at: number[]; r: number; w: number }>;
  slots: Partial<Record<Slot, { at: number[]; scale: number }>>;
  /** Parts the chassis was built with. A slot that is missing here is moulded in. */
  stock: Partial<Record<Slot, string | null>>;
}
/** Where a slot sits on a chassis, in kart space. The garage looks there. */
export function slotSpot(kart: number, slot: Slot): THREE.Vector3 {
  const chassis = chassisList[kart] ?? chassisList[0];
  const wheel = Object.entries(chassis.wheels).find(([tag]) => tag.startsWith("Rear"))![1];
  const [x, y, z] = slot === "wheels" ? wheel.at : (chassis.slots[slot]?.at ?? [0, 0, 0.6]);
  return new THREE.Vector3(x, z, -y);
}
const pilots = ["Torso", "Bruiser", "Phantom", "Rebel"] as const;

export async function loadKit(_renderer: THREE.WebGLRenderer, mobile: boolean): Promise<THREE.Group> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [bundle, ...more] = await Promise.all(
    ["foundry", "wings", "razor", "tape", "rugpull", "flint", "jaw", "clip", "toaster", "clamp", "parts"].map((name) => loader.loadAsync(`/assets/karts/${name}.glb`)),
  );
  for (const { scene } of more) bundle.scene.add(scene);
  // Racers are painted by shape alone. Previews and teardown still pass a
  // shared atlas along, which stays empty and never reaches the GPU.
  bundle.scene.userData.racerAtlas = new THREE.Texture();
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

/** Hang every hinged piece of a tree on its own joint. The simple model shares
 * the joints of the detailed one, whose names it repeats with "Lite". */
function articulate(tree: THREE.Object3D, joints: Map<string, THREE.Object3D>, movers: Mover[], lite = false) {
  const hinged: THREE.Object3D[] = [];
  tree.traverse((o) => {
    if (lite && o instanceof THREE.Mesh) o.userData.lite = true;
    if (o.userData.socket) hinged.push(o);
  });
  for (const o of hinged) {
    const name = lite ? o.name.slice(0, -4) : o.name;
    const joint = joints.get(name);
    if (joint) {
      o.position.sub(joint.position);
      joint.add(o);
      continue;
    }
    const pivot = pivotFor(o);
    joints.set(name, pivot);
    if (o.userData.grip) pivot.userData.grip = o.userData.grip;
    if (o.userData.motion) movers.push({ joint: pivot, spec: o.userData });
  }
}

const modelOf = (slot: Slot, id: string) => slot[0].toUpperCase() + slot.slice(1) + "_" + id;

/** Where an exhaust lets go of its fire: the rearmost edge of the model, once
 * left and once right of its middle. Measured, so a new part needs no numbers. */
const mouths = new WeakMap<THREE.Object3D, [THREE.Vector3, THREE.Vector3]>();
function mouthOf(source: THREE.Object3D) {
  const known = mouths.get(source);
  if (known) return known;
  const model = source.clone();
  model.position.setScalar(0);
  model.updateMatrixWorld(true);
  const p = new THREE.Vector3(),
    edge: THREE.Vector3[] = [];
  let rear = -Infinity;
  // Foam and confetti are modelled as far as they fly. The fire starts before that.
  const thrown: THREE.Object3D[] = [];
  model.traverse((o) => void (o.userData.motion === "puff" && thrown.push(o)));
  if (thrown.length && model.children.length + 1 > thrown.length) for (const o of thrown) o.removeFromParent();
  for (const reach of [0, 0.06])
    model.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || (o.material as THREE.Material).name.startsWith("Contour")) return;
      const at = o.geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
        if (!reach) rear = Math.max(rear, p.z);
        else if (p.z > rear - reach) edge.push(p.clone());
      }
    });
  const mean = (list: THREE.Vector3[]) => list.reduce((sum, v) => sum.add(v), new THREE.Vector3()).divideScalar(Math.max(1, list.length));
  const middle = mean(edge);
  const pair = [-1, 1].map((side) => {
    const half = mean(edge.filter((v) => (v.x - middle.x) * side > 0));
    // A single thin pipe still gets a flame to each side.
    half.x = middle.x + side * Math.max(0.05, Math.abs(half.x - middle.x));
    return half;
  }) as [THREE.Vector3, THREE.Vector3];
  mouths.set(source, pair);
  return pair;
}

/** Below this weight, halved as in the models, a line inside a shape is a hair at
 * the distance at which rivals are seen. */
const HAIR = 0.43;
const lighter = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Rivals leave out the hairlines, which are a fifth of their triangles. */
function lightInk(mesh: THREE.Mesh) {
  if ((mesh.material as THREE.Material).name !== "Contour") return;
  const full = mesh.geometry as THREE.BufferGeometry,
    { index } = full,
    weight = full.attributes.color;
  if (!index || !weight) return;
  let less = lighter.get(full);
  if (!less) {
    const kept: number[] = [];
    for (let i = 0; i < index.count; i += 3)
      if (weight.getX(index.getX(i)) >= HAIR) kept.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    less = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(full.attributes)) less.setAttribute(name, attribute);
    less.setIndex(kept);
    lighter.set(full, less);
  }
  mesh.geometry = less;
}

function assembleRacer(group: THREE.Group, build: RacerRig["build"], loadout: Loadout) {
  const { kit, color, driver, kart, atlas } = build;
  const chassis = chassisList[kart] ?? chassisList[0];
  const pilot = pilots[driver] ?? pilots[0];
  const car = new THREE.Group(),
    hull = new THREE.Group();
  car.add(hull);
  const joints = new Map<string, THREE.Object3D>();
  const movers: Mover[] = [],
    onWheels: Mover[] = [];
  /** Clone a model and its simple twin into the same place. */
  function put(name: string, parent: THREE.Object3D, own = joints, list = movers) {
    const model = node(kit, name).clone();
    if (color !== undefined) model.traverse((o) => o instanceof THREE.Mesh && lightInk(o));
    parent.add(model);
    articulate(model, own, list);
    const twin = kit.getObjectByName(name + "Lite")?.clone();
    if (twin) {
      parent.add(twin);
      articulate(twin, own, list, true);
    }
    return { model, twin };
  }
  put(chassis.node, hull);
  if (!joints.has("Steering")) put("Steering", hull);
  const { model: torso, twin } = put(pilot, hull);
  if (twin) {
    twin.position.setScalar(0);
    torso.add(twin);
  }
  // Wheels stand on the road, not on the springs.
  // A part that this version of the models does not have falls back to stock.
  const fit = (slot: Slot) => {
    const id = loadout[slot];
    return id && kit.getObjectByName(modelOf(slot, id)) ? id : chassis.stock[slot];
  };
  const fitted = fit("wheels");
  const wheels = Object.entries(chassis.wheels).map(([tag, { at, r, w }]) => {
    const prefix = chassis.node === "Razor" ? "" : chassis.node;
    let hub = joints.get(prefix + tag);
    if (fitted) {
      hub?.removeFromParent();
      hub = new THREE.Group();
      hub.position.set(at[0], at[2], -at[1]);
      // A wheel in the middle is two halves back to back, both showing their outside.
      const alone = at[0] === 0;
      for (const side of alone ? [1, -1] : [at[0] < 0 ? -1 : 1]) {
        const tyre = new THREE.Group();
        tyre.position.x = alone ? (side * w) / 4 : 0;
        tyre.scale.set((side * (alone ? w / 2 : w)) / 0.36, r / 0.4, r / 0.4);
        hub.add(tyre);
        put(modelOf("wheels", fitted), tyre, new Map(), onWheels);
      }
    }
    car.add(hub!);
    return hub!;
  });
  let pipes = [-1, 1].map((side) => new THREE.Vector3(side * 0.36, 0.42, 1.12));
  for (const slot of slots) {
    const place = chassis.slots[slot];
    const id = fit(slot);
    if (!place || !id) continue;
    const mount = new THREE.Group();
    mount.position.set(place.at[0], place.at[2], -place.at[1]);
    mount.scale.setScalar(place.scale);
    hull.add(mount);
    put(modelOf(slot, id), mount);
    if (slot === "exhaust")
      pipes = mouthOf(node(kit, modelOf(slot, id))).map((v) => v.clone().multiplyScalar(place.scale).add(mount.position));
  }
  // For fire, sparks and smoke, left and right, in the kart's own coordinates.
  group.userData.pipes = pipes;
  // Any part goes with any other, so together they may ask for more joints than
  // a racer has. Whatever is left over stands still, first of all on the wheels.
  movers.push(...onWheels);
  movers.splice(MAX_JOINTS - fixed);
  // The player's engine breathes. Two balls of smoke travel in the racer's own
  // draw call, if the parts it wears left joints for them.
  const room = MAX_JOINTS - fixed - movers.length;
  const puffs = color === undefined && room >= 2 ? tailPuffs(pipes[1]) : undefined;
  if (puffs) car.add(...puffs.joints);
  const named = (name: string) => {
    const joint = joints.get(name);
    if (!joint) throw new Error("Missing racer part " + name);
    return joint;
  };
  const head = named(pilot === "Torso" ? "Pilot" : pilot + "Head");
  const scarf = joints.get(pilot === "Torso" ? "Streamer" : pilot + "Tail") as THREE.Group | undefined;
  const feelers = ["L", "R"].map((side) => named((pilot === "Torso" ? "Feeler" : pilot) + side) as THREE.Group);
  const steering = named("Steering");
  const parts = attachFlightRig(group, kit, kart);
  const arms: Arm[] = [];
  for (const side of ["L", "R"]) {
    const joint = named(pilot + "Arm" + side);
    const [x, y, z] = joint.userData.grip as number[];
    const hold = new THREE.Vector3(x, z, -y).sub(steering.position);
    const reach = hold.clone().add(steering.position).sub(seated).sub(joint.position);
    arms.push({ joint, hold, reach, along: new THREE.Vector3().crossVectors(steeringAxis, hold).normalize() });
  }
  const actor = [hull, ...wheels, steering, torso, head, ...feelers];
  if (scarf) actor.push(scarf);
  actor.push(...arms.map((a) => a.joint));
  actor.push(...movers.map((m) => m.joint));
  if (puffs) actor.push(...puffs.joints);
  const tints = Object.fromEntries(Object.entries(chassis.paint).map(([family, hex]) => [family + ".Kit", "#" + hex]));
  const key = chassis.node + "-" + pilot + (color === undefined ? "" : "-AI");
  const batch = batchRacer(kit, group, car, color !== undefined, actor, parts, key, tints, atlas);
  parts.pose = batch.poseFlight;
  const stance: THREE.Object3D = batch.lod ?? group.children[group.children.length - 1];
  const radius = (tag: string) => (chassis.wheels[tag + "L"] ?? chassis.wheels[tag]).r - 0.013;
  const hubs = Object.keys(chassis.wheels).map((tag, i) => ({ tag, at: wheels[i].position.y }));
  return {
    hull, movers, puffs, hubs, wheels, steering, torso, head, scarf, feelers, arms, batch, parts, stance,
    frontRadius: radius("Front"), rearRadius: radius("Rear"),
  };
}

/** `loadout` is what it wears. Without one the player dresses from the save and
 * a rival in a style of its own. */
export function createRacer(
  kit: THREE.Group, color?: number, driverIndex = 0, kartIndex = 0,
  atlas?: THREE.Texture, loadout?: Loadout,
): THREE.Group {
  const group = new THREE.Group();
  group.name = color === undefined ? "Player" : "Rival";
  const wear = loadout ?? (color === undefined ? loadLoadout(kartIndex) : rivalLoadout(color, kartIndex));
  const build = { kit, color, driver: driverIndex, kart: kartIndex, atlas };
  const body = assembleRacer(group, build, wear);
  const rig: RacerRig = {
    ...body, build, loadout: wear, saved: !loadout && color === undefined, springs: new Springs(), rack: new THREE.Group(),
    steer: 0, speed: 0, hit: 0, wasHit: 0, win: false, mobile: !!kit.userData.mobile,
    lean: [0.27, 0.19, 0.32, 0.36][driverIndex] ?? 0.27,
    glow: buildGlow(), time: 0, spin: 0, rearSpin: 0, boost: 0, boosting: false, gearOpen: 0,
    farFrom: body.batch.lod?.levels[1].distance ?? 0, cut: 0, fullModels: 2, away: Infinity,
  };
  if (rig.batch.lod) {
    parts(rig);
    chooseModel(rig, rig.batch.lod);
  }
  rigs.set(group, rig);
  if (color !== undefined) {
    paintBody(rig, color);
    rig.time = color % 5;
  }
  rig.batch.coat(finishes.indexOf(wear.finish));
  shine(group, rig);
  poseDriver(rig, 0);
  if (rig.saved) wearDesign(group, kartIndex, wear, rig.mobile);
  return group;
}
/** The light under the kart. One draw call, and only while it is switched on. */
function shine(group: THREE.Group, rig: RacerRig) {
  const { glow } = rig.loadout;
  rig.batch.print(rig.loadout.number, rig.loadout.decal);
  if (rig.neon && rig.neon.userData.glow !== glow) {
    rig.neon.removeFromParent();
    rig.neon.geometry.dispose();
    (rig.neon.material as THREE.Material).dispose();
    rig.neon = undefined;
  }
  if (glow && !rig.neon) group.add((rig.neon = neonUnder(glow)));
}
/** Rivals that are being drawn. The nearest few get the full model, however close
 * the others are: in a pile-up nobody counts the screws of the fourth. */
const crowd = new Set<RacerRig>();
const looking = new THREE.Vector3(),
  between = new THREE.Vector3();
function chooseModel(rig: RacerRig, lod: THREE.LOD) {
  lod.update = function (camera: THREE.Camera) {
    const near = lod.levels[1];
    // Somebody else set the distance by hand, such as the photo studio.
    if (near.distance === rig.cut) {
      between.setFromMatrixPosition(lod.matrixWorld);
      looking.setFromMatrixPosition(camera.matrixWorld);
      between.sub(looking);
      const away = between.length();
      looking.setFromMatrixColumn(camera.matrixWorld, 2);
      // A kart behind the camera takes nobody's place.
      rig.away = between.dot(looking) > 1.5 ? Infinity : away;
      // The second has to come closer than the first to be worth it. And two that
      // drive side by side must not swap models all the time.
      const edge = lod.getCurrentLevel() === 0 ? away - 1.2 : away;
      let closer = 0;
      for (const other of crowd) if (other !== rig && other.away < edge) closer++;
      rig.cut = near.distance = closer < rig.fullModels ? rig.farFrom - closer : 0.01;
    }
    return THREE.LOD.prototype.update.call(this, camera);
  };
  rig.cut = rig.farFrom;
  crowd.add(rig);
}
function parts(rig: RacerRig) {
  rig.parts.distant = () => rig.batch.lod!.getCurrentLevel() === 1;
}

/** Bolt other parts on, in place. Paint, trophy and luggage stay where they are,
 * but call equipRacer afterwards if the kart wears a paint, and setFlightTrail
 * if it has one. */
export function refitRacer(group: THREE.Group, loadout: Loadout): void {
  const rig = rigs.get(group);
  if (!rig) return;
  const old = rig.stance,
    order = old.renderOrder;
  old.removeFromParent();
  rig.batch.dispose();
  disposeFlightRig(group);
  Object.assign(rig, assembleRacer(group, rig.build, loadout), { loadout });
  shine(group, rig);
  rig.stance.traverse((o) => (o.renderOrder = order));
  if (rig.batch.lod) {
    parts(rig);
    rig.batch.lod.levels[1].distance = rig.farFrom;
    chooseModel(rig, rig.batch.lod);
  }
  if (rig.rack.parent) rig.stance.add(rig.rack);
  if (rig.build.color !== undefined) paintBody(rig, rig.build.color);
  rig.batch.coat(finishes.indexOf(loadout.finish));
  if (rig.gear) {
    const { id, foil } = rig.gear;
    rig.gear.dispose();
    rig.gear = undefined;
    setCupGear(group, id, foil);
  }
  poseDriver(rig, 0);
  redressDesign(group, loadout);
}
/** Let the kart drop onto its springs, in m/s. Two is a good clunk. */
export function bounceRacer(group: THREE.Group, force: number): void {
  rigs.get(group)?.springs.kick(force);
}

/** Whether this version of the models has the part at all. */
export const hasPart = (kit: THREE.Group, slot: Slot, id: string) => !!kit.getObjectByName(modelOf(slot, id));

/** One part by itself, for its picture on the rack. Dispose it when it is taken. */
export function createPart(kit: THREE.Group, slot: Slot, id: string, kart: number): { group: THREE.Group; dispose(): void } | null {
  const model = kit.getObjectByName(modelOf(slot, id))?.clone();
  if (!model) return null;
  const group = new THREE.Group(),
    body = new THREE.Group();
  model.position.setScalar(0);
  body.add(model);
  // At rest, or the foam and the party blowers would be photographed in full boost.
  const movers: Mover[] = [];
  articulate(model, new Map(), movers);
  new Springs().pose(new THREE.Group(), movers, { time: 0, dt: 0, speed: 0, steer: 0, boost: 0, rev: 0 });
  const paint = (chassisList[kart] ?? chassisList[0]).paint;
  const tints = Object.fromEntries(Object.entries(paint).map(([family, hex]) => [family + ".Kit", "#" + hex]));
  const batch = batchRacer(kit, group, body, false, [], { fan: new THREE.Group(), wings: [], wing: false, prop: false }, "Part-" + id, tints);
  return { group, dispose: batch.dispose };
}
export const loadoutOf = (group: THREE.Group): Loadout => rigs.get(group)?.loadout ?? stockLoadout();

/** Preserve the full-detail player and the existing High cutoffs. At a touch
 * viewport of 844 x 390 the distant model takes over around 65 pixels wide. */
export function setRacerTier(group: THREE.Group, tier: Tier) {
  const rig = rigs.get(group);
  if (!rig?.batch.lod) return;
  rig.parts.distantBubbles = tier === "low" ? 6 : tier === "medium" ? 12 : rig.parts.spray.instanceMatrix.count;
  const full = rig.mobile ? 11 : 14;
  const low = rig.mobile ? 8 : 9;
  rig.farFrom = tier === "high" ? full : tier === "medium" ? (full + low) / 2 : low;
  rig.fullModels = tier === "high" ? 2 : 1;
  rig.cut = rig.batch.lod.levels[1].distance = rig.farFrom;
}

/** Release all owned draw data. The kit atlas and flight materials outlive the preview. */
export function disposeRacer(group: THREE.Group): void {
  const rig = rigs.get(group);
  if (!rig) return;
  group.removeFromParent();
  dropDesign(group);
  crowd.delete(rig);
  rig.gear?.dispose();
  rig.batch.dispose();
  rig.neon?.geometry.dispose();
  (rig.neon?.material as THREE.Material | undefined)?.dispose();
  rig.glow.geometry.dispose();
  (rig.glow.material as THREE.Material).dispose();
  disposeFlightRig(group);
  group.clear();
  rigs.delete(group);
}

// Three contrasting channels: bodywork, driver, wheels. Tires, running gear,
// lamps and ink keep their own colors, so the shape stays readable.
function applyDistrictPaint(rig: RacerRig, [body, suit, rim]: readonly [string, string, string]) {
  for (const family of ["Body", "Tip", "Scarf"]) tintPaint(rig, family, body);
  for (const family of ["Skin", "Suit"]) tintPaint(rig, family, suit);
  for (const family of ["Rim", "Trim", "Stripe", "Steel"]) tintPaint(rig, family, rim);
}

export function equipRacer(group: THREE.Group, cosmetic: string | null, inks?: readonly [string, string, string]): void {
  const rig = rigs.get(group);
  if (!rig) return;
  if (rig.saved) {
    const wanted = loadLoadout(rig.build.kart);
    if (!sameLoadout(wanted, rig.loadout)) refitRacer(group, wanted);
  }
  rig.batch.reset();
  rig.batch.coat(finishes.indexOf(rig.loadout.finish));
  if (cosmetic === "glow-lime-pheromone") {
    if (!rig.glow.parent) group.add(rig.glow);
    rig.glow.visible = true;
  } else {
    rig.glow.removeFromParent();
  }
  if (inks) return applyDistrictPaint(rig, inks);
  const paint = districtPaint.find(p => p.id === cosmetic);
  if (paint) return applyDistrictPaint(rig, paint.inks);
  switch (cosmetic) {
    case "livery-honeydew": paintBody(rig, 0x2df58e); break;
    case "wrap-crimson-mandible":
      paintBody(rig, 0xd0104c);
      tintPaint(rig, "Stripe", 0x3a1b4e);
      break;
    case "antenna-golden-tip": tintPaint(rig, "Tip", 0xff9f17); break;
    case "carapace-sky-blue":
      tintPaint(rig, "Skin", 0x31abff);
      tintPaint(rig, "Suit", 0x2563d8);
      break;
    case "stripe-pink-aphid":
      tintPaint(rig, "Stripe", 0xff68cc);
      tintPaint(rig, "Trim", 0xff68cc);
      break;
    case "wheels-sugar": tintPaint(rig, "Rim", 0xfffaee); break;
    case "eyes-cyan-compound": tintPaint(rig, "Iris", 0x6afaff); break;
  }
}

/** Ids are only unique within a slot. The tails called blade and comb say nothing. */
const voiceIn = (rig: RacerRig, slot: Slot) => fittedIn(rig.build.kart, slot, rig.loadout);

/** How far up and back a kart holds its luggage, so that it clears the tail. The
 * Flint Trike has its tail far out on the mudguard. */
const racks = [[0, 0.24], [0, 0.24], [0.02, 0.54], [0, 0.24], [0, 0.24], [0, 0.24]];

/** Something carried on the kart belongs here. It leans and trembles with it. */
export function luggage(group: THREE.Group): THREE.Object3D | undefined {
  const rig = rigs.get(group);
  if (rig && !rig.rack.parent) rig.stance.add(rig.rack);
  return rig?.rack;
}

// The rear tyres stay on the ground. Everything else tips up around them.
const rearAxle = 0.82;
function poseStance(rig: RacerRig) {
  const { stance, wait } = rig;
  const lift = wait?.lift ?? 0,
    rev = wait?.rev ?? 0;
  if (!wait) {
    if (stance.rotation.x || stance.rotation.z || stance.position.lengthSq()) {
      stance.position.setScalar(0);
      stance.rotation.set(0, 0, 0);
    }
    return;
  }
  // An idling engine rattles, a revved one shakes the whole kart.
  const shake = 0.007 + 0.014 * rev,
    t = rig.time * 2 * Math.PI;
  const tip = lift + 0.028 * rev;
  stance.rotation.set(tip, 0, shake * 0.55 * Math.sin(t * 11.3));
  stance.position.set(
    shake * 0.3 * Math.sin(t * 9.1),
    rearAxle * Math.sin(tip) + shake * Math.abs(Math.sin(t * 7)),
    rearAxle * (1 - Math.cos(tip)),
  );
}

// Rotate tire treads locally. Negative camber stays fixed relative to the axle.
function poseWheels(rig: RacerRig, steer: number): void {
  for (let i = 0; i < rig.wheels.length; ++i) {
    const front = i < 2;
    const camber = rig.wheels[i].position.x === 0 ? 0 : (front ? 0.054 : 0.111) * (i % 2 ? -1 : 1);
    rig.wheels[i].position.y = rig.hubs[i].at + (rig.springs.wheels[rig.hubs[i].tag] ?? 0);
    rig.wheels[i].rotation.set(
      front ? rig.spin : rig.rearSpin, front ? steer * 0.36 : 0, camber, "YZX",
    );
  }
}

export function animateRacer(group: THREE.Group, dt: number, speed: number, steer: number,
  boost: number, hit: number, win: boolean, trick = false, wait?: Waiting): void {
  const rig = rigs.get(group);
  if (!rig || dt <= 0) return;
  rig.time += dt;
  rig.wait = wait;
  poseStance(rig);
  rig.spin = (rig.spin - speed * dt / rig.frontRadius) % (2 * Math.PI);
  rig.rearSpin = (rig.rearSpin - (speed + 17 * (wait?.rev ?? 0)) * dt / rig.rearRadius) % (2 * Math.PI);
  // A tape ghost and a rival never get here with a boost and a save.
  if (boost > 0 && !rig.boosting && rig.saved)
    speakUp(...(["exhaust", "engine", "tail"] as const).map((slot) => voiceIn(rig, slot)));
  rig.boosting = boost > 0;
  rig.boost = THREE.MathUtils.damp(rig.boost, boost > 0 ? 1 : 0, 12, dt);
  if (rig.gear) {
    const open = trick || boost > 0;
    rig.gearOpen = THREE.MathUtils.damp(rig.gearOpen, open ? 1 : 0, open ? 24 : 13, dt);
  }
  rig.steer = steer;
  rig.speed = speed;
  rig.hit = hit;
  rig.win = win;
  poseDriver(rig, dt);
}

const goal = new THREE.Vector3(),
  aimed = new THREE.Vector3(),
  rimward = new THREE.Vector3(),
  across = new THREE.Vector3();
const settle = new THREE.Quaternion(),
  unseat = new THREE.Quaternion();
/** Swing an arm from its shoulder to the rim, turn the hand with the rim and
 * stretch a little. Whatever the body does, the hands stay on the wheel. */
function holdOn({ steering, torso }: RacerRig, { joint, hold, reach, along }: Arm) {
  unseat.copy(torso.quaternion).invert();
  goal.copy(hold).applyQuaternion(steering.quaternion).add(steering.position).sub(torso.position).applyQuaternion(unseat).sub(joint.position);
  const length = goal.length();
  joint.scale.setScalar(THREE.MathUtils.clamp(length / reach.length(), 0.8, 1.25));
  goal.divideScalar(length);
  joint.quaternion.setFromUnitVectors(aimed.copy(reach).normalize(), goal);
  // Twist about the arm until the fingers lie along the rim again.
  aimed.copy(along).applyQuaternion(joint.quaternion).projectOnPlane(goal);
  rimward.copy(along).applyQuaternion(steering.quaternion).applyQuaternion(unseat).projectOnPlane(goal);
  const twist = Math.atan2(across.crossVectors(goal, aimed).dot(rimward), rimward.dot(aimed));
  joint.quaternion.premultiply(settle.setFromAxisAngle(goal, THREE.MathUtils.clamp(twist, -0.5, 0.5)));
}

function poseDriver(rig: RacerRig, dt: number) {
  const { speed, steer, hit, win, wait } = rig;
  const look = wait?.look ?? 0,
    rev = wait?.rev ?? 0;
  const reaction = THREE.MathUtils.clamp(hit, 0, 1);
  const pace = Math.min(1, Math.abs(speed) / 26);
  const corner = steer * pace;
  const { springs } = rig;
  // A hit throws the body about once. The flight rig says when nothing carries it.
  if (hit > rig.wasHit + 0.25) springs.jolt(rig.steer >= 0 ? 1 : -1);
  rig.wasHit = hit;
  springs.pose(rig.hull, rig.movers, {
    time: rig.time, dt, speed, steer, boost: rig.boost, rev, waiting: !!wait,
    afloat: rig.parts.wing || rig.parts.prop, tags: rig.hubs,
  });
  rig.puffs?.pose(dt, rig.parts.wing || rig.parts.prop ? 9 : speed, rev);
  const [up, back] = racks[rig.build.kart] ?? racks[0];
  rig.rack.position.copy(rig.hull.position);
  rig.rack.position.y += up;
  rig.rack.position.z += back;
  rig.rack.quaternion.copy(rig.hull.quaternion);
  poseWheels(rig, steer);
  rig.steering.quaternion.setFromAxisAngle(steeringAxis, steer * 0.35);
  const t = rig.time;
  const bounce = (win ? 0.10 * Math.abs(Math.sin(t * 6)) : 0)
    + rig.boost * (0.024 + 0.018 * Math.sin(t * 23)) + 0.009 * Math.sin(t * 3);
  // Shoulders into the bend, chin up against the brake, back into the seat under
  // power. `push` is the smoothed throttle, from -1 for a hard brake to 1.
  const { push } = springs,
    slide = springs.lean;
  rig.torso.position.y = 0.52 + bounce;
  rig.torso.rotation.set(
    -0.045 + 0.075 * rig.boost - 0.18 * reaction - 0.07 * rev - 0.1 * push * (1 - rig.boost),
    steer * 0.07 + look * 0.24, slide * rig.lean,
  );
  rig.scarf?.rotation.set(Math.sin(t * 13) * (0.025 + pace * 0.086) - 0.16 * pace - 0.095 * rig.boost,
    -corner * 0.48 + Math.cos(t * 9) * 0.066, Math.cos(t * 18) * pace * 0.058);
  rig.head.rotation.set(-0.056 + 0.09 * push * (1 - rig.boost) - 0.035 * rig.boost - 0.16 * reaction + (wait?.nod ?? 0), steer * 0.34 + look * 0.76 + Math.sin(t * 1.4) * 0.055,
    // The eyes stay level with the horizon, which is what makes it a driver.
    corner * 0.054 - slide * rig.lean * 0.42 + (win ? Math.sin(t * 6) * 0.19 : 0));
  for (let i = 0; i < 2; ++i) {
    rig.feelers[i].rotation.set(0.084 * pace + 0.08 * rig.boost - 0.235 * reaction + 0.42 * rev,
      0, Math.sin(t * (5 + 26 * rev) + i * 2.5) * 0.082 - corner * 0.18);
  }
  for (const arm of rig.arms) holdOn(rig, arm);
  rig.batch.pose();
  rig.gear?.pose(t, pace, corner, rig.gearOpen);
}

const freed = new THREE.Quaternion();
/** Lets a driver take both hands off the wheel, after the race. Call it after
 * animateRacer. "cheer" throws them up, "shrug" turns them out and laughs. */
export function gesture(group: THREE.Group, kind: "cheer" | "shrug", amount: number): void {
  const rig = rigs.get(group);
  if (!rig || amount <= 0) return;
  const t = rig.time,
    up = kind === "cheer";
  for (const { joint, reach } of rig.arms) {
    const s = Math.sign(joint.position.x) || 1;
    if (up) goal.set(s * (0.5 + 0.22 * Math.sin(t * 11 + s)), 1, 0.1);
    else goal.set(s, 0.34 + 0.2 * Math.max(0, Math.sin(t * 3.4)), -0.25);
    freed.setFromUnitVectors(aimed.copy(reach).normalize(), goal.normalize());
    joint.quaternion.slerp(freed, amount);
    joint.scale.setScalar(THREE.MathUtils.lerp(joint.scale.x, 1.2, amount));
  }
  rig.torso.position.y += amount * (up ? 0.14 * Math.abs(Math.sin(t * 7)) : 0.05 * Math.max(0, Math.sin(t * 3.4)));
  rig.head.rotation.x += amount * (up ? 0.2 : -0.06);
  rig.head.rotation.z += amount * (up ? 0.12 * Math.sin(t * 7) : 0.3);
  rig.batch.pose();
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
