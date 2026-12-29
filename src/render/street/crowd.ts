import * as T from "three";
import { installDistrict } from "../alleyBatches";

// Ants with umbrellas, waiting at the lights of the big crossing. One shape,
// one draw. Each picks the colour of her umbrella and hops on her own beat.

/** Where somebody stands, and which way she looks. */
export interface Stand {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
const UMBRELLA = 1,
  SKIN = 2,
  COAT = 3;

/** Two metres to the tip of the umbrella, facing +Z. */
function shape(fine: boolean) {
  const position: number[] = [],
    color: number[] = [],
    part: number[] = [],
    index: number[] = [];
  const add = (g: T.BufferGeometry, hex: number, kind = 0) => {
    const p = g.getAttribute("position"),
      n = g.getAttribute("normal"),
      at = position.length / 3,
      c = new T.Color(hex);
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      const light = n.getY(i) * 0.7 + n.getZ(i) * 0.5,
        tone = light > 0.3 ? 1 : light > -0.2 ? 0.74 : 0.46;
      color.push(c.r * tone, c.g * tone, c.b * tone);
      part.push(kind);
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++) index.push(at + (g.index ? g.index.getX(i) : i));
  };
  const ball = (x: number, y: number, z: number, w: number, h: number, hex: number, kind: number) =>
    add(new T.SphereGeometry(1, fine ? 7 : 5, fine ? 5 : 3).scale(w, h, w).translate(x, y, z), hex, kind);
  ball(0, 0.42, 0, 0.25, 0.4, 0xffffff, COAT);
  ball(0, 1.02, 0.02, 0.29, 0.27, 0xffffff, SKIN);
  add(new T.ConeGeometry(0.78, 0.42, 6, 1, true).translate(0.1, 1.86, 0), 0xffffff, UMBRELLA);
  add(new T.CylinderGeometry(0.02, 0.02, 1.1, 3, 1, true).translate(0.26, 1.25, 0.14), 0x2b2350);
  if (fine)
    for (const s of [-1, 1]) {
      add(new T.CircleGeometry(0.1, 8).translate(s * 0.115, 1.05, 0.3), 0xffffff);
      add(new T.CircleGeometry(0.05, 6).translate(s * 0.1, 1.04, 0.31), 0x15112b);
      add(new T.CylinderGeometry(0.018, 0.018, 0.26, 3, 1, true).rotateZ(-s * 0.5).translate(s * 0.17, 1.36, 0.06), 0xffffff, SKIN);
      add(new T.CylinderGeometry(0.035, 0.035, 0.34, 4, 1, true).rotateZ(s * 0.9).translate(s * 0.27, 0.62, 0.1), 0xffffff, SKIN);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setAttribute("part", new T.Float32BufferAttribute(part, 1));
  g.setIndex(index);
  return g;
}

/** Returns what to call with the race's time. */
export function crowd(scene: T.Scene, stands: Stand[]) {
  const time = { value: 0 };
  const paint = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false });
  paint.onBeforeCompile = (prog) => {
    prog.uniforms.crowdTime = time;
    prog.vertexShader =
      "attribute float part;\nuniform float crowdTime;\n" +
      prog.vertexShader
        .replace(
          "#include <color_vertex>",
          `#include <color_vertex>
  float who = fract(sin(dot(instanceMatrix[3].xz, vec2(12.99, 78.23))) * 437.58);
  int pick = int(who * 6.);
  if (part == ${UMBRELLA}.) vColor.rgb *= pick == 0 ? vec3(1., .13, .36) : pick == 1 ? vec3(.1, .85, .62) : pick == 2 ? vec3(1., .75, .12) : pick == 3 ? vec3(.2, .55, 1.) : pick == 4 ? vec3(1., .92, .8) : vec3(.62, .25, 1.);
  else if (part == ${SKIN}.) vColor.rgb *= who < .33 ? vec3(.24, .07, .13) : who < .66 ? vec3(.06, .1, .22) : vec3(.3, .1, .05);
  else if (part == ${COAT}.) vColor.rgb *= pick < 2 ? vec3(.9, .7, .2) : pick < 4 ? vec3(.16, .3, .62) : vec3(.6, .12, .25);`,
        )
        .replace(
          "#include <begin_vertex>",
          `vec3 transformed = position;
  // Half of them hop on the beat, the others sway and look at the light.
  float swing = sin(crowdTime * (who < .5 ? 9.33 : 4.665) + who * 30.);
  transformed.y += who < .5 ? .1 * max(0., swing) : 0.;
  transformed.x += (who < .5 ? .03 : .07) * swing * position.y;`,
        );
  };
  paint.customProgramCacheKey = () => "crossing crowd";
  const poses = stands.map(({ x, y, z, yaw }) => new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(1.3, 1.3, 1.3)).setPosition(x, y, z));
  if (poses.length) installDistrict(scene, paint, [{ name: "Crossing crowd", geometry: shape(true), far: shape(false), poses, reach: 120, swap: 34 }]);
  return (now: number) => {
    time.value = now;
  };
}
