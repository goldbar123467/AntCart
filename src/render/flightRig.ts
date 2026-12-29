import * as THREE from "three";
import type { FlightState } from "../game/simulation/flight";
import { toonify } from "./toon";
import { flightDesign, TrailArt } from "./flightTrails";

// Colors and inverted hulls are baked as a single vertex-color stream per
// movable panel. Share immutable geometry and toon materials across racers.
const templates = new WeakMap<THREE.Object3D, THREE.Object3D>();

function component(kit: THREE.Group, name: string): THREE.Object3D {
  const source = kit.getObjectByName(name);
  if (!source) throw new Error("Missing flight attachment " + name);
  let template = templates.get(source);
  if (!template) {
    template = source.clone();
    toonify(template);
    templates.set(source, template);
  }
  return template.clone();
}

// Quantized leaf transforms can move to the center of their bounding box.
// Restore the authoring hinge, preserving any scale and offset on the mesh.
function hinge(mesh: THREE.Object3D) {
  const joint = new THREE.Group();
  joint.name = mesh.name + "Joint";
  joint.position.fromArray(mesh.userData.socket);
  mesh.position.sub(joint.position);
  mesh.parent?.add(joint);
  joint.add(mesh);
  return joint;
}

function halfWing(kit: THREE.Group, index: number, side: number) {
  // A kart without wings of its own borrows those of the Razor.
  if (!kit.getObjectByName("Foil" + index + "L")) index = 0;
  const key = "Foil" + index + (side < 0 ? "L" : "R");
  const inner = component(kit, key);
  const panel = inner.getObjectByName(key + "Tip")!;
  const socket = new THREE.Vector3().fromArray(panel.userData.trail);
  return { side, inner, outer: hinge(panel), socket, tip: new THREE.Vector3() };
}

const segments = 6;
const ribbons = 6;
const bubbleCount = 18;
const effectsPaint = new THREE.MeshBasicMaterial({
  vertexColors: true,
  side: THREE.DoubleSide,
  toneMapped: false,
});
// The spray is instanced and the streams are not. See splitInstancing.
const bubblePaint = effectsPaint.clone();

function wind() {
  const geometry = new THREE.BufferGeometry();
  const points = new THREE.BufferAttribute(new Float32Array(ribbons * (segments + 1) * 6), 3);
  points.setUsage(THREE.DynamicDrawUsage);
  const colors = new Float32Array(points.count * 3);
  const indices: number[] = [];
  for (let strip = 0; strip < ribbons; ++strip) {
    const paint = new THREE.Color(strip % 3 === 0 ? 0xf7ffff : 0x19fafa);
    for (let i = 0; i <= segments; ++i) {
      const vertex = (strip * (segments + 1) + i) * 2;
      paint.toArray(colors, vertex * 3);
      paint.toArray(colors, (vertex + 1) * 3);
      if (i < segments) indices.push(vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", points);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  // Conservative bounds include the longest streak and every wing configuration.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 2), 3.95);
  const mesh = new THREE.Mesh(geometry, effectsPaint);
  mesh.name = "Slipstreams";
  return { mesh, points };
}

// Low-poly open bubbles. A rim, ink edge, crescent and white glint share one
// opaque mesh, avoiding a transparent sorting pass through the spray.
function bubbleGeometry() {
  const vertices: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  function arc(start: number, end: number, steps: number, inner: number, outer: number, tint: number) {
    const color = new THREE.Color(tint);
    for (let i = 0; i <= steps; i++) {
      const a = start + (end - start) * i / steps;
      const j = vertices.length / 3;
      for (const radius of [inner, outer]) {
        vertices.push(radius * Math.cos(a), radius * Math.sin(a), 0);
        colors.push(color.r, color.g, color.b);
      }
      if (i < steps) indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
    }
  }
  arc(0, 2 * Math.PI, 11, 0.88, 1, 0x16124b);
  arc(0, 2 * Math.PI, 11, 0.66, 0.88, 0x25ecff);
  arc(3.58, 5.66, 4, 0.38, 0.66, 0x5365ff);
  arc(1.44, 2.42, 3, 0.29, 0.66, 0xfaffff);
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

const bubble = bubbleGeometry();
interface FlightRig {
  art?: TrailArt;
  wing: boolean;
  prop: boolean;
  pose?: () => void;
  distant?: () => boolean;
  distantBubbles: number;
  wings: ReturnType<typeof halfWing>[];
  fan: THREE.Group;
  spray: THREE.InstancedMesh;
  wind: ReturnType<typeof wind>;
  flight: THREE.Group;
  dive: THREE.Group;
  matrix: THREE.Matrix4;
  time: number;
}
const rigs = new WeakMap<THREE.Group, FlightRig>();

// The wing attachment owns this point. Read after the current pose.
export function wingtipPosition(racer: THREE.Group, index: number) {
  return rigs.get(racer)?.wings[index]?.tip;
}

/** The trail slot belongs to the racer, independent of paint and chassis. */
export function setFlightTrail(racer: THREE.Group, trail: string | null) {
  const rig = rigs.get(racer);
  if (!rig) return;
  const style = flightDesign(trail);
  if (!style) {
    if (rig.art) {
      rig.art.mesh.removeFromParent();
      rig.art.mesh.geometry.dispose();
      rig.art = undefined;
      rig.spray.visible = true;
      rig.wind.mesh.visible = true;
    }
    return;
  }
  if (!rig.art) {
    rig.art = new TrailArt(style);
    racer.add(rig.art.mesh);
  } else rig.art.style = style;
}

export function attachFlightRig(racer: THREE.Group, kit: THREE.Group, kartIndex: number): FlightRig {
  const cached = rigs.get(racer);
  if (cached) return cached;
  const wings = [halfWing(kit, kartIndex, -1), halfWing(kit, kartIndex, 1)];
  const fan = hinge(component(kit, "Hydro"));
  const spray = new THREE.InstancedMesh(bubble, bubblePaint, bubbleCount);
  spray.name = "HydroBubbles";
  spray.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  spray.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.84, 2.55), 2.4);
  const stream = wind();
  const flight = new THREE.Group();
  flight.name = "Glider";
  flight.add(stream.mesh);
  const dive = new THREE.Group();
  dive.name = "Impeller";
  dive.add(spray);
  // Panel and fan pivots feed the shared vertex palette, only trails need a separate draw.
  const rig: FlightRig = {
    wings, fan, spray, wind: stream, flight, dive, matrix: new THREE.Matrix4(),
    time: 0, wing: false, prop: false, distantBubbles: bubbleCount,
  };
  rigs.set(racer, rig);
  return rig;
}

function wingPose(rig: FlightRig, state: FlightState, speed: number): void {
  const inner = 1 - THREE.MathUtils.smoothstep(state.wing, 0, 0.69);
  const outer = 1 - THREE.MathUtils.smoothstep(state.wing, 0.21, 1);
  const pressure = Math.min(1, Math.abs(speed) / 33) * THREE.MathUtils.smoothstep(state.wing, 0.64, 1);
  const art = rig.art;
  rig.wind.mesh.visible = !art && pressure > 0.04;
  if (art) art.begin(false, pressure, state.bank, state.pitch);
  // Retain one white and one cyan ribbon per distant tip at reduced tiers.
  const strips = rig.distantBubbles < bubbleCount && rig.distant?.() ? 2 : 3;
  rig.wind.mesh.geometry.setDrawRange(0, 2 * strips * segments * 6);
  let v = 0;
  for (let w = 0; w < rig.wings.length; w++) {
    const wing = rig.wings[w];
    const sign = wing.side;
    wing.inner.rotation.set(0, -sign * 1.347 * inner, sign * 0.369 * inner, "YXZ");
    wing.outer.rotation.set(0, sign * 2.934 * outer, -sign * 0.294 * outer, "YXZ");
    if (pressure <= 0.04) continue;
    const tip = wing.tip.copy(wing.socket)
      .applyQuaternion(wing.outer.quaternion).add(wing.outer.position)
      .applyQuaternion(wing.inner.quaternion).add(wing.inner.position);
    if (art) {
      art.paint(rig.time, sign, tip.x, tip.y, tip.z);
      continue;
    }
    for (let j = 0; j < strips; j++) {
      const phase = rig.time * 17 + j * 2.1 + sign;
      const sweep = (2.33 - j * 0.54 + 0.23 * Math.sin(phase)) * pressure;
      for (let i = 0; i <= segments; i++) {
        const f = i / segments;
        const reach = f * sweep;
        // Face the strips across the projected wingtip tangent. The left and
        // right tips march in opposite screen directions in the chase view.
        const width = (j === 0 ? 0.031 : 0.018) * (1 - f) * pressure;
        const x = tip.x + sign * (0.078 * j + reach * 0.105) + 0.27 * state.bank * reach ** 2;
        const y = tip.y + j * 0.055 + 0.036 * Math.sin(phase + reach) * f - reach * state.pitch * 0.38;
        const z = tip.z + reach + j * 0.098;
        rig.wind.points.setXYZ(v++, x - sign * width, y - width, z);
        rig.wind.points.setXYZ(v++, x + sign * width, y + width, z);
      }
    }
  }
  if (art) art.finish();
  else rig.wind.points.needsUpdate = true;
}

function hydroPose(rig: FlightRig, state: FlightState, dt: number, speed: number): void {
  const opening = THREE.MathUtils.smoothstep(state.prop, 0, 1);
  rig.fan.position.z = 1.505 - 0.413 * (1 - opening);
  rig.fan.rotation.z = (rig.fan.rotation.z + dt * (11 + Math.abs(speed) * 0.83)) % (Math.PI * 2);
  const pace = Math.min(Math.abs(speed) / 32, 1);
  const art = rig.art;
  rig.spray.visible = !art;
  if (art) {
    art.begin(true, opening * (0.4 + 0.6 * pace), state.bank, state.pitch);
    for (let side = -1; side <= 1; side += 2)
      art.paint(rig.time, side, 0.145 * side, 0.477, rig.fan.position.z + 0.12);
    art.finish();
    return;
  }
  rig.spray.count = rig.distant?.() ? rig.distantBubbles : bubbleCount;
  for (let i = 0; i < rig.spray.count; ++i) {
    const age = (rig.time * (0.97 + 0.73 * pace) + i * 0.618) % 1;
    const radius = opening * (0.037 + 0.061 * (i % 4) / 3) * Math.sin(age * Math.PI);
    const x = (0.179 + 0.443 * age) * Math.sin(i * 2.674 + age * 1.64);
    const y = 0.516 + 0.163 * Math.cos(i * 2.674) + age * age * (1.34 - 0.74 * pace);
    const z = 1.625 + age * (0.47 + 1.75 * pace);
    rig.matrix.makeScale(radius, radius, radius).setPosition(x, y, z);
    rig.spray.setMatrixAt(i, rig.matrix);
  }
  rig.spray.instanceMatrix.needsUpdate = true;
}

/** Animate only the mechanical attachments. Parent orientation belongs to the race controller. */
export function animateFlightRig(racer: THREE.Group, state: FlightState, dt: number, speed: number): void {
  const rig = rigs.get(racer);
  if (!rig) return;
  rig.time += dt;
  if (rig.art) rig.art.mesh.visible = false;
  if (!(state.wing || state.prop || rig.wing || rig.prop)) return;
  rig.wing = state.wing > 0;
  rig.prop = state.prop > 0;
  if (state.wing > 0) {
    if (!rig.flight.parent) racer.add(rig.flight);
    wingPose(rig, state, speed);
  } else {
    rig.flight.removeFromParent();
  }
  if (state.prop > 0) {
    if (!rig.dive.parent) racer.add(rig.dive);
    hydroPose(rig, state, dt, speed);
  } else {
    rig.dive.removeFromParent();
  }
  rig.pose?.();
}

/** Release per-racer GPU buffers, keeping the shared bubble mesh and material. */
export function disposeFlightRig(racer: THREE.Group) {
  const rig = rigs.get(racer);
  if (!rig) return;
  setFlightTrail(racer, null);
  rig.wind.mesh.geometry.dispose();
  rig.spray.dispose();
  rigs.delete(racer);
}
