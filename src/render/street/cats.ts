import * as T from "three";
import { installDistrict } from "../alleyBatches";

// The little sisters of the giant cat. They sit in windows, on counters, on
// shelves and on roofs all along the lap, and all of them wave. Now and then
// one turns her head and looks after you. The ones as big as a kart always do.

/** Where a cat sits, which way she looks, and how tall she is in metres. */
export interface Seat {
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
}

// Fur is a mark, not a colour: each cat picks her own in the shader.
const fur = -1,
  patch = -2,
  red = 0xc92a44,
  gold = 0xffc53a,
  pink = 0xff8fa3,
  night = 0x15112b;
const BODY = 0,
  ARM = 1,
  HEAD = 2,
  /** Only on the ones that watch, and only on the ones that do not. */
  AWAKE = 3,
  ASLEEP = 4;
const shoulder = new T.Vector3(0.24, 0.4, 0.1),
  neck = new T.Vector3(0, 0.52, 0.02);

/** One metre tall, feet at the origin, facing +Z. */
function shape(fine: boolean) {
  const position: number[] = [],
    color: number[] = [],
    part: number[] = [],
    index: number[] = [];
  /** An ink line round a shape: the same shape, a little fatter, seen from the
   * inside only. */
  const line = (g: T.BufferGeometry, limb: number) => {
    const p = g.getAttribute("position"),
      n = g.getAttribute("normal"),
      at = position.length / 3,
      wide = fine ? 0.022 : 0.03,
      ink = new T.Color(night).toArray();
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i) + n.getX(i) * wide, p.getY(i) + n.getY(i) * wide, p.getZ(i) + n.getZ(i) * wide);
      color.push(...(ink as [number, number, number]));
      part.push(limb, 0);
    }
    for (let i = 0; i < g.index!.count; i += 3) index.push(at + g.index!.getX(i), at + g.index!.getX(i + 2), at + g.index!.getX(i + 1));
  };
  const add = (g: T.BufferGeometry, dye: number, limb: number, lit = 1) => {
    const p = g.getAttribute("position"),
      n = g.getAttribute("normal"),
      at = position.length / 3,
      c = new T.Color(Math.max(0, dye));
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      // Three flat tones, like everything that stands in this city.
      const light = n.getY(i) * 0.7 + n.getZ(i) * 0.6 + n.getX(i) * -0.25,
        tone = lit * (light > 0.35 ? 1 : light > -0.25 ? 0.78 : 0.5);
      if (dye < 0) color.push(tone, tone, tone);
      else color.push(c.r * tone, c.g * tone, c.b * tone);
      part.push(limb, dye === fur ? 1 : dye === patch ? 2 : 0);
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++) index.push(at + (g.index ? g.index.getX(i) : i));
  };
  const [a, b] = fine ? [10, 7] : [6, 4];
  const ball = (x: number, y: number, z: number, w: number, h: number, d: number, dye: number, limb: number, few = false, inked = false) => {
    const g = new T.SphereGeometry(1, few ? 6 : a, few ? 4 : b).scale(w, h, d).translate(x, y, z);
    add(g, dye, limb);
    if (inked) line(g, limb);
  };
  ball(0, 0.27, 0, 0.29, 0.29, 0.26, fur, BODY, false, true);
  if (fine) {
    for (const s of [-1, 1]) ball(s * 0.17, 0.08, 0.17, 0.12, 0.09, 0.15, fur, BODY, true);
    ball(-0.2, 0.32, -0.12, 0.16, 0.15, 0.16, patch, BODY, true);
  }
  ball(0, 0.68, 0.03, 0.29, 0.245, 0.24, fur, HEAD, false, true);
  for (const s of [-1, 1]) {
    const ear = new T.ConeGeometry(0.105, 0.2, 4).rotateY(Math.PI / 4).rotateZ(-s * 0.24).translate(s * 0.18, 0.93, 0.02);
    add(ear, s < 0 ? patch : fur, HEAD);
    if (fine) line(ear, HEAD);
    // Eyes closed with pleasure, or wide open.
    add(new T.PlaneGeometry(0.1, 0.028).rotateZ(s * -0.35).translate(s * 0.115, 0.7, 0.272), night, ASLEEP);
    if (fine) {
      add(new T.CircleGeometry(0.062, 10).translate(s * 0.115, 0.7, 0.274), 0xffe14a, AWAKE);
      add(new T.CircleGeometry(0.032, 8).scale(0.6, 1.4, 1).translate(s * 0.115, 0.7, 0.279), night, AWAKE);
      add(new T.CircleGeometry(0.034, 8).translate(s * 0.19, 0.635, 0.252), pink, HEAD);
      for (const k of [0, 1]) add(new T.PlaneGeometry(0.17, 0.01).rotateZ(s * (k ? -0.12 : 0.12)).translate(s * 0.285, 0.665 - k * 0.04, 0.2), night, HEAD);
    }
  }
  add(new T.CircleGeometry(0.026, 6).translate(0, 0.645, 0.279), 0xff5c7a, HEAD);
  add(new T.CylinderGeometry(0.225, 0.24, 0.055, a, 1, true).translate(0, 0.5, 0.03), red, BODY);
  if (fine) ball(0, 0.445, 0.24, 0.055, 0.055, 0.05, gold, BODY, true);
  // The coin, held against her side.
  if (fine) add(new T.CylinderGeometry(0.115, 0.115, 0.035, 12).rotateX(Math.PI / 2).scale(1, 1.35, 1).translate(-0.12, 0.25, 0.27), gold, BODY);
  else add(new T.CircleGeometry(0.115, 6).scale(1, 1.35, 1).translate(-0.12, 0.25, 0.28), gold, BODY);
  if (fine) add(new T.PlaneGeometry(0.03, 0.16).translate(-0.12, 0.25, 0.292), 0x9c4a12, BODY);
  // The arm stands up from the shoulder and has a big round paw.
  const arm = new T.CylinderGeometry(0.078, 0.092, 0.42, fine ? 7 : 5, 1, true).translate(shoulder.x + 0.03, shoulder.y + 0.2, shoulder.z);
  add(arm, fur, ARM);
  if (fine) line(arm, ARM);
  ball(shoulder.x + 0.03, shoulder.y + 0.45, shoulder.z + 0.02, 0.135, 0.135, 0.12, fur, ARM, !fine, fine);
  if (fine) add(new T.CircleGeometry(0.066, 7).translate(shoulder.x + 0.03, shoulder.y + 0.45, shoulder.z + 0.143), pink, ARM);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setAttribute("part", new T.Float32BufferAttribute(part, 2));
  g.setIndex(index);
  return g;
}

/** Put a waving cat on every seat. Returns what to call with the race's time. */
export function luckyCats(scene: T.Scene, seats: Seat[]) {
  const time = { value: 0 };
  const paint = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  paint.onBeforeCompile = (prog) => {
    prog.uniforms.catTime = time;
    prog.vertexShader =
      `attribute vec2 part;
uniform float catTime;
mat2 turn(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
` +
      prog.vertexShader
        .replace(
          "#include <begin_vertex>",
          `vec3 transformed = position;
  if (part.x == ${ARM}.) {
    // The paw comes down in front of her and goes up again, one wave every
    // four beats. Neighbours take turns.
    float wave = .5 + .5 * sin(catTime * 4.665 + (big ? 0. : floor(who * 4.) * 1.5708));
    transformed.yz -= vec2(${shoulder.y}, ${shoulder.z});
    transformed.yz *= turn(.12 - 1.25 * wave * wave);
    transformed.yz += vec2(${shoulder.y}, ${shoulder.z});
  } else if (part.x >= ${HEAD}.) {
    vec2 sway = vec2(.05 * sin(catTime * 2.333 + who * 40.), 0.);
    if (watching) {
      vec3 to = cameraPosition - instanceMatrix[3].xyz;
      sway.x = clamp(atan(dot(to, instanceMatrix[0].xyz), dot(to, instanceMatrix[2].xyz)), -1.25, 1.25);
    }
    transformed.xz *= turn(-sway.x);
    if ((part.x == ${AWAKE}. && !watching) || (part.x == ${ASLEEP}. && watching)) transformed = vec3(0., ${neck.y}, 0.);
  }`,
        )
        .replace(
          "#include <color_vertex>",
          `#include <color_vertex>
  float who = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.99, 37.7, 78.23))) * 437.58);
  // As big as a kart: white, awake, and interested in you.
  bool big = length(instanceMatrix[0].xyz) > 2.;
  bool watching = big || who > .82;
  if (part.y > .5) {
    bool spot = part.y > 1.5;
    // White with an orange patch, all gold, or black.
    vec3 coat = big || who < .55 || who > .82 ? (spot ? vec3(.87, .25, .025) : vec3(1., .95, .86)) : who < .72 ? vec3(1., .56, .07) : vec3(.075, .05, .13);
    vColor.rgb *= coat;
  }`,
        );
  };
  paint.customProgramCacheKey = () => "lucky cats";
  const poses = seats.map(({ x, y, z, yaw, size }) => new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(size, size, size)).setPosition(x, y, z));
  if (poses.length) installDistrict(scene, paint, [{ name: "Lucky cats", geometry: shape(true), far: shape(false), poses, reach: 105, swap: 42 }]);
  return (now: number) => {
    time.value = now;
  };
}
