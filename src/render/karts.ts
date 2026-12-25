import * as THREE from "three";
import { toonify } from "./toon";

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
  scarf: THREE.Group;
  boost: number;
}

// Animation belongs to the renderer. None of these values affects physics.
const rigs = new WeakMap<THREE.Group, RacerRig>();
const recolors = new WeakMap<THREE.Texture, Map<number, THREE.Texture>>();
const steeringAxis = new THREE.Vector3(0, Math.cos(1.02), Math.sin(1.02));

function node(root: THREE.Object3D, name: string): THREE.Object3D {
  const part = root.getObjectByName(name);
  if (!part) throw new Error("Missing roadster part " + name);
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
  for (const name of ["Candy", "Fairing", "PackLivery", "Rim", "Tip"]) rig.paints.get(name)?.color.setHex(color);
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

export function createRacer(kit: THREE.Group, color?: number): THREE.Group {
  const group = new THREE.Group();
  group.name = color === undefined ? "Player" : "Rival";
  const car = node(kit, "Roadster").clone();
  if (color === undefined) {
    group.add(car);
  } else {
    const lod = new THREE.LOD();
    lod.addLevel(car, 0);
    // Two materials and under 5k triangles for each distant opponent.
    lod.addLevel(node(kit, "Rival").clone(), 18, 0.1);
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

  const head = node(car, "Pilot");
  const torso = node(car, "Torso");
  const scarf = new THREE.Group();
  const tail = node(car, "Streamer");
  scarf.position.set(.169, .48, .16);
  tail.position.sub(scarf.position);
  torso.add(scarf);
  scarf.add(tail);
  // Quantization recenters leaf nodes. Move antenna rotations back to the sockets.
  const feelers = ["FeelerL", "FeelerR"].map((name, index) => {
    const tip = node(head, name);
    const pivot = new THREE.Group();
    pivot.position.set(index === 0 ? -0.127 : 0.127, 0.483, -0.169);
    tip.position.sub(pivot.position);
    head.add(pivot);
    pivot.add(tip);
    return pivot;
  });
  const rig: RacerRig = {
    wheels: ["FrontL", "FrontR", "RearL", "RearR"].map((name) => node(car, name)),
    feelers, head, steering: node(car, "Steering"), torso, scarf, rearSpin: 0,
    paints, original, glow: buildGlow(), time: 0, spin: 0, boost: 0,
  };
  rigs.set(group, rig);
  poseWheels(rig, 0);
  if (color !== undefined) {
    paintBody(rig, color);
    // Separate driver profiles by feeler span, height, and helmet markings.
    const style = color % 5;
    for (const antenna of feelers) antenna.scale.set(0.76 + 0.16 * style, 1.22 - 0.11 * style, 1);
    if (style % 2) paints.get("Stripe")?.color.setHex(0x181635);
    if (style === 3) paints.get("Tip")?.color.setHex(0xffab1a);
    rig.time = style;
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
      break;
    case "stripe-pink-aphid": tint("Stripe", 0xff68cc); break;
    case "wheels-sugar": tint("Rim", 0xfffaee); break;
    case "eyes-cyan-compound": {
      tint("Iris", 0x6afaff);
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
    const camber = (front ? 0.054 : 0.111) * (i % 2 ? -1 : 1);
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
  rig.spin = (rig.spin - speed * dt / 0.331) % (2 * Math.PI);
  rig.rearSpin = (rig.rearSpin - speed * dt / 0.385) % (2 * Math.PI);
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
  rig.torso.rotation.set(-0.045 + 0.075 * rig.boost - 0.18 * reaction, steer * 0.04, corner * 0.27);
  rig.scarf.rotation.set(Math.sin(t * 13) * (0.025 + pace * 0.086) - 0.16 * pace - 0.095 * rig.boost,
    -corner * 0.48 + Math.cos(t * 9) * 0.066, Math.cos(t * 18) * pace * 0.058);
  rig.head.rotation.set(-0.056 - 0.035 * rig.boost - 0.16 * reaction, steer * 0.34 + Math.sin(t * 1.4) * 0.055,
    corner * 0.054 + (win ? Math.sin(t * 6) * 0.19 : 0));
  for (let i = 0; i < 2; ++i) {
    rig.feelers[i].rotation.set(0.084 * pace + 0.08 * rig.boost - 0.235 * reaction,
      0, Math.sin(t * 5 + i * 2.5) * 0.082 - corner * 0.18);
  }
}
