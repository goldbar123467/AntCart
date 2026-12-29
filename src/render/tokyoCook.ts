import * as T from "three";
import { bowlThrown, startClock, type StartClock } from "../game/startClock";
import { SCENERY_LIGHT } from "./alleyGeometry";
import { Piece, spot } from "./stage";

// The Night Noodle cook: a giant ant inside the first corner. He strikes the
// order bell that counts everybody in, cheers, leans over the road as you pass
// his hands and never takes his eyes off you. On the second lap his chopsticks
// get away from him, on the third the pot boils over and he loves it.
//
// All of him is one draw call. Every part keeps its own matrix, and each corner
// knows which part it belongs to, like the bones of a puppet. Metres, seen from
// himself: +Z is where he looks, +X his left hand, which is right on the screen.

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { lerp, clamp, smoothstep } = T.MathUtils;

const skin = 0xf0672c,
  belly = 0xffb27c,
  blush = 0xff7f63,
  ink = 0x160d26,
  white = 0xfffaf0,
  cloth = 0xe9e4f2,
  cherry = 0xd9304a,
  coat = 0x2f56c9,
  brass = 0xffc22e,
  steel = 0xb9c6e4,
  wood = 0xc9803f,
  plank = 0x8c4a2c,
  soup = 0xffa733;

/** Where he stands. The counter reaches down to the street below. */
export const cookAt = v(70, 0, 0);

class Puppet {
  private readonly shapes: { g: T.BufferGeometry; bind: T.Matrix4 }[] = [];
  readonly bones: T.Matrix4[] = [];
  private readonly unbind: T.Matrix4[] = [];
  readonly glow = { value: 1 };
  /** Adds a part and returns its number. `bind` is where it rests. The shapes
   * are stored there, so a check that knows nothing of bones finds them. */
  part(piece: Piece, bind = new T.Matrix4()) {
    this.shapes.push({ g: piece.mesh().geometry, bind });
    this.bones.push(new T.Matrix4());
    this.unbind.push(bind.clone().invert());
    return this.bones.length - 1;
  }
  set(part: number, at: T.Matrix4) {
    this.bones[part].multiplyMatrices(at, this.unbind[part]);
  }
  mesh(name: string) {
    let corners = 0,
      count = 0;
    for (const { g } of this.shapes) {
      corners += g.getAttribute("position").count;
      count += g.index!.count;
    }
    if (corners > 65535) throw new Error(`${name} has too many corners`);
    const pos = new Float32Array(corners * 3),
      nor = new Int8Array(corners * 3),
      col = new Uint16Array(corners * 3),
      part = new Uint8Array(corners),
      index = new Uint16Array(count);
    const p = new T.Vector3(),
      n = new T.Vector3();
    let c = 0,
      i = 0;
    this.shapes.forEach(({ g, bind }, k) => {
      const position = g.getAttribute("position"),
        normal = g.getAttribute("normal");
      col.set(g.getAttribute("color").array as Uint16Array, c * 3);
      for (let j = 0; j < position.count; j++) {
        p.fromBufferAttribute(position, j).applyMatrix4(bind).toArray(pos, (c + j) * 3);
        n.fromBufferAttribute(normal, j);
        // No normal marks paint that glows. Leave it at none.
        if (n.lengthSq() > 0.01) {
          n.transformDirection(bind);
          nor.set([n.x * 127, n.y * 127, n.z * 127], (c + j) * 3);
        }
        part[c + j] = k;
      }
      for (let j = 0; j < g.index!.count; j++) index[i++] = g.index!.getX(j) + c;
      c += position.count;
      g.dispose();
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.BufferAttribute(nor, 3, true));
    g.setAttribute("color", new T.BufferAttribute(col, 3, true));
    g.setAttribute("part", new T.BufferAttribute(part, 1));
    g.setIndex(new T.BufferAttribute(index, 1));
    // He waves his arms about, so give him room.
    g.boundingSphere = new T.Sphere(v(0, 22, 0), 50);
    const mesh = new T.Mesh(g, this.paint());
    mesh.name = name;
    return mesh;
  }
  /** Our three tones, but warmer and lighter in the shade, because his pot
   * lights him from below. He stands where the fog is nearly solid and has to
   * shine through it, so he does without. */
  private paint() {
    const mat = new T.MeshBasicMaterial({ toneMapped: false, vertexColors: true, fog: false });
    // The light in the street comes from him. He never sleeps.
    mat.userData.awake = true;
    mat.onBeforeCompile = (prog) => {
      prog.uniforms.bones = { value: this.bones };
      prog.uniforms.glow = this.glow;
      prog.vertexShader =
        `attribute float part;uniform mat4 bones[${this.bones.length}];varying vec3 vSide;varying float vFar;\n` +
        prog.vertexShader.replace(
          "#include <begin_vertex>",
          `mat4 bone=bones[int(part+.5)];
          vec3 transformed=(bone*vec4(position,1.)).xyz;
          vSide=mat3(modelMatrix)*(mat3(bone)*normal);
          vFar=-(modelViewMatrix*vec4(transformed,1.)).z;`,
        );
      prog.fragmentShader =
        "uniform float glow;varying vec3 vSide;varying float vFar;\n" +
        SCENERY_LIGHT +
        prog.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          if(dot(vSide,vSide)>.01){
            vec3 n=normalize(vSide),paint=diffuseColor.rgb;
            float key=dot(n,vec3(-.62,.66,-.42));
            diffuseColor.rgb=key>.1?paint:key>-.42?paint*vec3(.72,.5,.6):mix(sceneryLight(paint,n),paint*vec3(.5,.32,.46),.7);
          }
          diffuseColor.rgb*=mix(vec3(.5,.42,.62),vec3(1.),glow);
          // Only from the far side of the map does the night take some of him.
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.037,.024,.12),.72*smoothstep(205.,330.,vFar));`,
        );
    };
    mat.customProgramCacheKey = () => `puppet ${this.bones.length}`;
    return mat;
  }
}

/** Matrix with its Y axis running from `a` towards `b`, and Z as near to
 * `face` as it can be. */
function along(a: T.Vector3, b: T.Vector3, face: T.Vector3, out: T.Matrix4) {
  const y = b.clone().sub(a).normalize(),
    x = y.clone().cross(face).normalize();
  return out.makeBasis(x, y, x.clone().cross(y)).setPosition(a);
}

interface Arm {
  shoulder: T.Vector3;
  upper: number;
  fore: number;
  parts: [upper: number, fore: number, hand: number];
  bend: T.Vector3;
}
/** A horn: a tube that swells and thins along its way. */
function horn(path: T.Curve<T.Vector3>, radius: (u: number) => number, steps = 18, sides = 10) {
  const g = new T.TubeGeometry(path, steps, 1, sides),
    p = g.getAttribute("position"),
    q = v(0, 0, 0);
  for (let i = 0; i <= steps; i++) {
    const c = path.getPointAt(i / steps),
      r = radius(i / steps);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      q.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(k, q.x, q.y, q.z);
    }
  }
  return g;
}
const [upperPose, forePose, handPose] = [new T.Matrix4(), new T.Matrix4(), new T.Matrix4()];
/** Puts a hand somewhere and finds the elbow. `grip` is where the thing in the
 * hand points. Everything in the frame of the counter. */
function reach({ shoulder, upper, fore, bend }: Arm, body: T.Matrix4, hand: T.Vector3, grip: T.Vector3) {
  const s = shoulder.clone().applyMatrix4(body),
    to = hand.clone().sub(s);
  const d = clamp(to.length(), Math.abs(upper - fore) + 0.3, upper + fore - 0.05);
  to.normalize();
  const h = s.clone().addScaledVector(to, d);
  const a = (upper * upper - fore * fore + d * d) / (2 * d);
  const side = bend.clone().transformDirection(body);
  side.addScaledVector(to, -side.dot(to)).normalize();
  const elbow = s.clone().addScaledVector(to, a).addScaledVector(side, Math.sqrt(Math.max(0, upper * upper - a * a)));
  along(s, elbow, side, upperPose);
  along(elbow, h, side, forePose);
  along(h, h.clone().add(grip), v(0, 0, 1).transformDirection(body), handPose);
}

export function nightCook(scene: T.Scene) {
  const rig = new Puppet();
  const add = (name: string, build: (p: Piece) => void, bind?: T.Matrix4) => {
    const p = new Piece(name);
    build(p);
    return rig.part(p, bind);
  };

  // ---- The stall he stands in -------------------------------------------
  const stall = add("stall", (p) => {
    p.drum(spot(0, -24, 0), 11, 12.4, 24, plank, { outline: 0.4 }, 28);
    p.spin(spot(0, 0, 0), [[12.4, -1], [12.9, 7.6]], cherry, {}, 0, 360, 32);
    // A cloth with a wavy hem and a row of fish cakes runs round the front.
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2,
        m = spot(Math.sin(a) * 13, 0, Math.cos(a) * 13, a);
      if (i % 2) p.ball(m.clone().multiply(spot(0, 1.2, 0)), 1.75, 2.4, 0.3, white, { lit: true }, 12);
      else {
        p.box(m.clone().multiply(spot(0, 3.4, 0)), 3.4, 8, 0.3, 0xb01f3d);
        p.ball(m.clone().multiply(spot(0, 4, 0.2)), 1.3, 1.3, 0.25, white, { lit: true }, 14);
        p.ball(m.clone().multiply(spot(0.1, 4.05, 0.42)), 0.62, 0.62, 0.12, 0xff6f91, { lit: true }, 10);
      }
    }
    p.spin(spot(0, 0, 0), [[13.6, 7.3], [14, 7.8], [14, 9], [13.5, 9.3], [0.1, 9.3]], wood, { outline: 0.35 }, 0, 360, 32);
    p.spin(spot(0, 0, 0), [[14.05, 8.1], [14.05, 8.7]], brass, { lit: true }, 0, 360, 32);
  });

  // ---- Things on the counter --------------------------------------------
  // The order bell stands on a post beside his head, so that it and the ladle
  // are seen against the sky from the grid.
  const bellAt = v(21.4, 17, 6);
  const bell = add("bell", (p) => {
    const at = spot(bellAt.x, bellAt.y, bellAt.z);
    p.drum(at, 5.4, 5, 1, ink, { lit: true }, 24);
    p.spin(at, [[4.9, 1], [4.8, 2.6], [3.9, 4.6], [2, 5.8], [0.1, 6]], brass, { outline: 0.35 }, 0, 360, 24);
    p.spin(at, [[4.98, 1.2], [4.94, 2]], 0xfff0a0, { lit: true }, 0, 360, 24);
    p.ball(at.clone().multiply(spot(-2, 3.8, 3, 0, 0, 0.6)), 0.65, 1.5, 0.6, white, { lit: true }, 8);
    p.ball(at.clone().multiply(spot(0, 6.6, 0)), 1.1, 1.05, 1.1, cherry, { lit: true, outline: 0.25 }, 12);
  });
  const post = add("bell post", (p) => {
    p.tube([v(10.6, 9, 5.8), v(15.4, 10, 5.8), v(20, 12.6, 6), v(21.4, 17.2, 6)], 1.35, wood, { outline: 0.34 }, 10, 16);
    p.drum(spot(10.8, 9.2, 5.4), 2.4, 1.9, 1, plank, { outline: 0.25 }, 14);
  });
  // Drawn sound: a splash of ink and light behind the bell on every strike.
  const star = (n: number, r: number, inner: number): [number, number][] =>
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i / (n * 2)) * Math.PI * 2,
        l = i % 2 ? inner : r * (i % 4 ? 0.8 : 1);
      return [Math.sin(a) * l, Math.cos(a) * l];
    });
  const ring = add("ring", (p) => {
    p.slab(spot(0, 0, -0.9), star(11, 12.4, 7), 0.4, ink, { lit: true });
    p.slab(spot(0, 0, -0.45), star(11, 11, 6.1), 0.4, white, { lit: true });
    p.slab(spot(0, 0, 0), star(11, 8.4, 4.6), 0.4, 0xffe14a, { lit: true });
  }, spot(bellAt.x, bellAt.y + 3.6, bellAt.z - 5));
  const potAt = v(-8.6, 9.3, 7.4);
  const pot = add("pot", (p) => {
    const at = spot(potAt.x, potAt.y, potAt.z);
    p.spin(at, [[4.2, 0], [4.6, 0.6], [4.6, 5.6], [5, 6], [4.4, 6.1], [4.2, 5]], steel, { outline: 0.35 }, 0, 360, 24);
    p.spin(at, [[4.64, 1.2], [4.64, 1.9]], cherry, { lit: true }, 0, 360, 24);
    p.drum(at.clone().multiply(spot(0, 5, 0)), 4.3, 4.3, 0.5, soup, { lit: true }, 24);
    for (const s of [-1, 1]) p.ball(at.clone().multiply(spot(s * 5, 4.6, 0)), 0.9, 0.7, 1.4, ink, { lit: true }, 8);
  });
  const lid = add("lid", (p) => {
    p.spin(spot(0, 0, 0), [[4.9, 0], [4.6, 0.7], [2.6, 1.5], [0.1, 1.8]], steel, { outline: 0.3 }, 0, 360, 24);
    p.ball(spot(0, 2.4, 0), 1, 0.8, 1, cherry, { lit: true, outline: 0.2 }, 10);
  }, spot(potAt.x, potAt.y + 6, potAt.z));
  // Boiling over: a head of foam that climbs out of the pot on the last lap.
  const foam = add("foam", (p) => {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = i ? 1.7 + (i % 4) * 1.05 : 0;
      p.ball(spot(Math.sin(a) * r, 0.7 + ((i * 7) % 5) * 0.42, Math.cos(a) * r), 2, 1.8, 2, i % 3 ? 0xfff1cf : 0xffd98a, { lit: i % 3 === 0, outline: 0.22 }, 7);
    }
    for (const [x, z, h] of [[4.6, 1.4, 4], [2.4, 4.4, 5.6], [-3, 4.1, 3.4], [-5, 0.4, 5]]) p.ball(spot(x, 0.4 - h * 0.5, z), 0.95, h * 0.6, 0.95, 0xfff1cf, { outline: 0.2 }, 8);
  }, spot(potAt.x, potAt.y + 6, potAt.z));

  // ---- The body ----------------------------------------------------------
  const body = add("body", (p) => {
    p.ball(spot(0, 9.5, 0), 11, 12, 8.8, coat, { outline: 0.5 }, 20);
    // The jacket crosses over his chest, a white shirt shows in the gap.
    p.ball(spot(0, 13.4, 3.6), 5, 6.4, 5.4, cloth, {}, 16);
    p.tube([v(-7.4, 18, 4.6), v(-3.6, 13.6, 8.4), v(2.2, 8.4, 9.4)], 1.25, white, { outline: 0.25 }, 8, 14);
    p.tube([v(7.4, 18, 4.6), v(4.4, 14.6, 8), v(1.4, 11.2, 9)], 1.25, white, { outline: 0.25 }, 8, 12);
    for (const s of [-1, 1]) p.ball(spot(s * 9.8, 15, 1.4), 4.3, 4, 4.3, coat, { outline: 0.4 }, 12);
    // Towel round his neck.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      p.ball(spot(Math.sin(a) * 7.8, 18.4 - Math.cos(a) * 0.9, 1 + Math.cos(a) * 6.8, a), 2.3, 1.75, 1.9, i % 4 === 1 ? 0x59b7ff : white, { outline: 0.24 }, 8);
    }
  });

  // ---- The head -----------------------------------------------------------
  const medal = spot(0, 41.4, 8.6, 0, -0.6);
  const head = add("head", (p) => {
    p.ball(spot(0, 29, 0.6), 15, 11.8, 12, skin, { outline: 0.6 }, 26);
    for (const s of [-1, 1]) {
      p.ball(spot(s * 8.2, 23.8, 5), 6.6, 5.6, 6.4, skin, { outline: 0.5 }, 15);
      p.ball(spot(s * 11.2, 25.4, 8.7, s * 0.8), 2.7, 1.8, 0.8, blush, { lit: true }, 12);
    }
    p.ball(spot(0, 21.6, 7.4), 8.6, 5.4, 6, belly, { outline: 0.3 }, 20);
    p.ball(spot(0, 26.7, 13.3), 2.5, 1.9, 1.9, 0xffd0a8, { lit: true, outline: 0.35 }, 14);
    // A towel tied over the top, held by a twisted band.
    p.add(new T.SphereGeometry(1, 24, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(12.6, 8.4, 10.6), spot(0, 38, -0.4, 0, -0.08), white, { outline: 0.55 });
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      p.ball(spot(Math.sin(a) * 12.6, 38 + Math.cos(a) * 0.8, -0.2 + Math.cos(a) * 10.4, a, 0, 0.5), 2.5, 1.3, 1.6, i % 2 ? white : cherry, { outline: 0.28 }, 8);
    }
    for (const [x, y, r] of [[16.4, 41.6, 0.7], [17, 37.6, -0.35]]) p.ball(spot(x, y, 0, 0, 0, r), 3.9, 1.5, 1.7, y > 40 ? white : cherry, { outline: 0.32 }, 12);
    // The fish cake he wears like a medal.
    p.ball(medal, 3.1, 3.1, 0.8, white, { lit: true, outline: 0.32 }, 20);
    const curl = Array.from({ length: 13 }, (_, i) => v(Math.cos(i * 0.82) * (0.25 + i * 0.17), Math.sin(i * 0.82) * (0.25 + i * 0.17), 0.95).applyMatrix4(medal));
    p.tube(curl, 0.42, 0xff5c86, { lit: true }, 6, 36);
  });
  const feelers = [-1, 1].map((s) =>
    add("feeler", (p) => {
      p.tube([v(0, 0, 0), v(s * 3.2, 6.6, 0.6), v(s * 4.6, 8, 1), v(s * 10.4, 9.8, 2.4)], 0.95, skin, { outline: 0.34 }, 8, 18);
      p.ball(spot(s * 11.6, 10.2, 2.8), 2.2, 2.2, 2.2, brass, { lit: true, outline: 0.36 }, 14);
    }, spot(s * 5.4, 44.6, 1.4)),
  );
  const eyeAt = [-1, 1].map((s) => spot(s * 5.6, 30.6, 11, s * 0.3, -0.04));
  const eyes = eyeAt.map((at) => add("eye", (p) => p.ball(spot(0, 0, 0), 4.4, 4.9, 2.2, white, { lit: true, outline: 0.5 }, 22), at));
  const pupils = eyeAt.map((at) =>
    add("pupil", (p) => {
      p.ball(spot(0, 0, 1.8), 2.25, 2.7, 0.8, ink, { lit: true }, 16);
      p.ball(spot(0.8, 1.1, 2.5), 0.85, 0.95, 0.35, white, { lit: true }, 8);
    }, at),
  );
  const smiles = eyeAt.map((at) =>
    add("smiling eye", (p) => p.tube([v(-3.9, -1.4, 0.9), v(-2.2, 1.4, 1.9), v(0, 2.3, 2.2), v(2.2, 1.4, 1.9), v(3.9, -1.4, 0.9)], 0.85, ink, { lit: true }, 8, 18), at),
  );
  const brows = [-1, 1].map((s) =>
    add("brow", (p) => {
      for (const [x, y, r] of [[-3.7, -0.7, 0.8], [-2.1, 0, 1.05], [-0.2, 0.3, 1.2], [1.8, 0.1, 1.1], [3.6, -0.6, 0.8]])
        p.ball(spot(x * s, y, -Math.abs(x) * 0.14), r * 1.35, r, 1, ink, { lit: true }, 8);
    }, spot(s * 5.9, 36.2, 11.6)),
  );
  // His pride: a moustache as white as steam.
  const whiskers = [-1, 1].map((s) =>
    add("whisker", (p) => {
      const line = [v(0, 0.2, 0), v(s * 3.6, 0.5, 0.2), v(s * 7.6, -1.5, -0.8), v(s * 11.6, -1.6, -3.4), v(s * 14.2, 1.4, -5), v(s * 13, 4, -4.8), v(s * 11.2, 3.2, -4)];
      const path = new T.CatmullRomCurve3(line, false, "centripetal");
      p.add(horn(path, (u) => (u < 0.32 ? lerp(1.5, 2.6, Math.sin((u / 0.32) * 1.57)) : lerp(2.6, 0.35, ((u - 0.32) / 0.68) ** 0.9)), 22, 11), spot(0, 0, 0), white, { outline: 0.38 });
      p.ball(spot(0, 0.2, 0), 1.5, 1.4, 1.3, white, {}, 9);
    }, spot(0, 23.8, 14.4)),
  );
  const mouth = add("mouth", (p) => {
    p.ball(spot(0, 0, 0), 5, 4, 1.5, 0x5b1026, { lit: true, outline: 0.36 }, 20);
    p.ball(spot(0, -1.9, 0.8), 3.1, 1.6, 0.9, 0xff6a78, { lit: true }, 14);
    p.box(spot(0, 2.6, 0.95), 5.2, 1.3, 0.5, white, { lit: true });
  }, spot(0, 19.4, 12.6, 0, 0.12));
  const smile = add("smile", (p) => p.tube([v(-3.6, 0.8, -0.4), v(-1.7, -0.6, 0.2), v(1.2, -0.7, 0.2), v(3.8, 1.2, -0.4)], 0.5, 0x5b1026, { lit: true }, 7, 14), spot(0, 19.6, 13));
  const drops = [0, 1, 2].map((i) =>
    add("drop", (p) => {
      p.ball(spot(0, 0, 0), 1.15, 1.35, 0.9, 0x8fe3ff, { lit: true, outline: 0.26 }, 12);
      p.add(new T.ConeGeometry(0.85, 2, 10), spot(0, 1.6, 0), 0x8fe3ff, { lit: true, outline: 0.2 });
    }, spot(-16, 38 + i * 2, 4)),
  );

  // ---- Four arms, as every cook would like to have ------------------------
  const arm = (s: number, high: boolean): Arm => {
    const upper = high ? 11.6 : 7.4,
      fore = high ? 11.4 : 7.2,
      thick = high ? 2.25 : 1.75;
    const shoulder = high ? v(s * 9.6, 15.2, 2) : v(s * 8.6, 9.6, 3.4),
      bend = high ? v(s, -0.35, -0.25).normalize() : v(s, -0.5, 0).normalize();
    // At rest every arm hangs close to him. That is only for the checks.
    const at = shoulder.clone().add(v(0, 2, 0)),
      rest = spot(at.x, at.y, at.z);
    const a = add("upper arm", (p) => {
      p.tube([v(0, 0, 0), v(0, upper, 0)], thick, skin, { outline: 0.38 }, 12);
      p.ball(spot(0, upper, 0), thick * 1.12, thick * 1.12, thick * 1.12, skin, { outline: 0.38 }, 10);
      // Sleeves, rolled up.
      p.tube([v(0, -0.5, 0), v(0, upper * 0.5, 0)], thick * 1.5, coat, { outline: 0.38 }, 14);
      p.add(new T.TorusGeometry(thick * 1.45, 0.6, 5, 14).rotateX(Math.PI / 2), spot(0, upper * 0.5, 0), cloth, { outline: 0.25 });
    }, rest);
    const b = add("forearm", (p) => p.tube([v(0, 0, 0), v(0, fore, 0)], thick * 0.94, skin, { outline: 0.38 }, 12), rest);
    const palm = high ? 3.1 : 2.4;
    const c = add("hand", (p) => {
      p.ball(spot(0, 0, 0), palm, palm * 0.95, palm * 0.9, skin, { outline: 0.4 }, 12);
      for (let k = 0; k < 3; k++) p.ball(spot((k - 1) * palm * 0.62, palm * 0.55, palm * 0.5), palm * 0.42, palm * 0.62, palm * 0.45, skin, { outline: 0.26 }, 7);
      p.ball(spot(-s * palm * 0.85, 0.2, palm * 0.45, 0, 0, s * 0.6), palm * 0.4, palm * 0.75, palm * 0.42, skin, { outline: 0.26 }, 7);
    }, rest);
    return { shoulder, upper, fore, bend, parts: [a, b, c] };
  };
  const strike = arm(1, true),
    wave = arm(-1, true),
    serve = arm(1, false),
    help = arm(-1, false);
  const inHand = spot(0, 24, 0);
  const ladle = add("ladle", (p) => {
    p.tube([v(0, -3.4, 0), v(0, 10.6, 0)], 0.85, wood, { outline: 0.32 }, 9);
    p.ball(spot(0, -3.6, 0), 1.2, 1.2, 1.2, cherry, { lit: true, outline: 0.25 }, 10);
    p.spin(spot(0, 12.4, 1.2, 0, Math.PI / 2), [[0.1, -3.2], [2.6, -2.6], [4, -0.8], [4.3, 0.8], [3.8, 0.9], [3.2, -0.6], [0.1, -1.6]], steel, { outline: 0.36 }, 0, 360, 20);
  }, inHand);
  const sticks = [-1, 1].map(() =>
    add("chopstick", (p) => {
      p.drum(spot(0, -8, 0), 0.75, 0.42, 17, cherry, { outline: 0.24 }, 8);
      for (const h of [-6.8, -5.4]) p.drum(spot(0, h, 0), 0.86, 0.84, 0.6, brass, { lit: true }, 8);
    }, inHand),
  );
  const noodles = add("noodles", (p) => {
    p.spin(spot(0, -2.6, 0), [[1.7, 0], [2, 0.6], [4.4, 2.8], [5.2, 5], [4.8, 5], [4, 4.2], [0.1, 4.2]], cherry, { outline: 0.34 }, 0, 360, 24);
    p.spin(spot(0, -2.6, 0), [[5, 4.1], [5.24, 4.9]], white, { lit: true }, 0, 360, 24);
    p.drum(spot(0, 1.5, 0), 4.5, 4.5, 0.3, soup, { lit: true }, 20);
    for (let i = 0; i < 4; i++) p.add(new T.TorusGeometry(2.2 - i * 0.3, 0.34, 5, 14).rotateX(Math.PI / 2), spot(-1 + i * 0.4, 1.95 + i * 0.34, 0.3 * i), 0xffe28a, { lit: true, outline: 0.12 });
    p.ball(spot(2.4, 2, 1), 1.3, 0.6, 1.5, white, { lit: true }, 10);
    p.ball(spot(2.4, 2.3, 1), 0.75, 0.55, 0.75, 0xff9a2e, { lit: true }, 8);
  }, inHand);

  const mesh = rig.mesh("Night Noodle cook");
  const place = spot(cookAt.x, cookAt.y, cookAt.z, -Math.PI / 2);
  mesh.applyMatrix4(place);
  mesh.updateMatrixWorld(true);
  scene.add(mesh);
  const home = place.clone().invert();

  // ---- Acting -------------------------------------------------------------
  const [B, H, M, N] = [new T.Matrix4(), new T.Matrix4(), new T.Matrix4(), new T.Matrix4()];
  const turn = new T.Euler(0, 0, 0, "YXZ"),
    spinning = new T.Quaternion(),
    size = v(1, 1, 1);
  /** Turns around a point that stays where it is. */
  const hinge = (out: T.Matrix4, at: T.Vector3, yaw: number, pitch: number, roll: number, sx = 1, sy = sx, sz = sx) => {
    out.compose(at, spinning.setFromEuler(turn.set(pitch, yaw, roll)), size.set(sx, sy, sz));
    return out.multiply(M.makeTranslation(-at.x, -at.y, -at.z));
  };
  const local = (x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = sx, sz = 1) =>
    spot(x, y, z, yaw, pitch, roll).scale(size.set(sx, sy, sz));
  const mix = (a: T.Vector3, b: T.Vector3, k: number) => a.clone().lerp(b, k);
  const waist = v(0, 3, 0),
    neck = v(0, 18.5, 1);
  const kart = v(0, 0, 0),
    look = v(0, 0, 0);
  // What he drifts towards. One number per habit, eased, so nothing ever jumps.
  const mood = { yaw: 0, lean: 0, near: 0, cheer: 0, joy: 0, panic: 0, oops: 0, bowl: 1 };
  const none = 0.0001;
  let t = 0,
    pause = 0,
    blink = 2;

  const tick = (step: number, clock: StartClock = startClock) => {
    pause += step;
    // Nobody counts his whiskers from the far side of the map.
    if (clock.count < -3 && pause < 0.05 && Math.hypot(clock.kart.x - cookAt.x, clock.kart.z - cookAt.z) > 150) return;
    const dt = pause;
    pause = 0;
    t += dt;
    const ease = (rate: number) => 1 - Math.exp(-rate * Math.min(dt, 0.1));
    const { count, since } = clock;
    kart.copy(clock.kart).applyMatrix4(home);
    const r = Math.hypot(kart.x, kart.z),
      counting = count > 0,
      go = Math.max(0, -count);
    // The one who switches the street on. Until the first bell he waits in it.
    const asleep = clock.strikes === 0 && clock.wake > -Infinity;
    rig.glow.value = asleep ? 0.12 : Math.min(1, clock.strikes === 1 && clock.wake > -Infinity ? 0.12 + since / 0.12 : 1);

    // ---- Where the ladle is between two bells: 0 on the bell, 1 up high.
    let lift = 0;
    if (counting) {
      const wait = count > 3 ? count - 3 : count - Math.floor(count);
      const rise = count > 3 ? smoothstep(1 - wait, 0.02, 0.56) : smoothstep(since, 0.1, 0.62);
      const fall = clamp(1 - wait / 0.13, 0, 1);
      lift = (rise + 0.1 * Math.sin(clamp((0.42 - wait) / 0.29, 0, 1) * Math.PI)) * (1 - fall * fall * fall);
    }
    const hit = clock.strikes && since < 0.9 ? Math.exp(-since * 9) : 0;
    const armed = counting ? 1 : 1 - smoothstep(go, 0.05, 0.3);

    // ---- Moods
    const party = go > 0 && go < 2.8 ? smoothstep(go, 0.06, 0.22) * (1 - smoothstep(go, 2.1, 2.8)) : 0;
    const passing = !counting && kart.z < 95 && r < 84 ? 1 : 0;
    mood.cheer += (party - mood.cheer) * ease(16);
    mood.near += (passing - mood.near) * ease(5);
    mood.joy += (Math.max(party, passing && clock.lap === 1 ? 0.55 : 0) - mood.joy) * ease(9);
    mood.panic += ((clock.lap >= 3 ? 1 : 0) - mood.panic) * ease(3);
    mood.oops += ((clock.lap === 2 && passing ? 1 : 0) - mood.oops) * ease(6);
    // He turns with you, all the way round if he has to.
    const away = (passing ? Math.atan2(kart.x, kart.z) : 0) - mood.yaw;
    mood.yaw += Math.atan2(Math.sin(away), Math.cos(away)) * ease(passing ? 5.5 : 2.2);
    mood.lean += (passing * smoothstep(-r, -74, -44) - mood.lean) * ease(4);

    const beat = Math.sin(t * 9.33),
      bounce = Math.abs(Math.sin(t * 9.33 * 0.5)),
      breathe = Math.sin(t * 2.1);
    const hop = mood.cheer * bounce * 2.6 + mood.panic * mood.near * bounce * 1.4;
    const fidget = mood.panic * Math.sin(t * 13) * 0.035;

    hinge(B, waist, mood.yaw, 0.05 + 0.5 * mood.lean + 0.1 * hit - 0.05 * lift, fidget + 0.05 * mood.cheer * beat - 0.05 * lift, 1 + 0.03 * hit, 1 - 0.05 * hit + 0.012 * breathe);
    B.premultiply(M.makeTranslation(0, hop, 0));
    rig.set(body, B);
    const wobble = 0.07 * mood.cheer * beat + fidget * 1.6 + 0.05 * Math.sin(t * 1.1) * (1 - armed);
    hinge(H, neck, 0.1 * lift * armed, 0.02 + 0.2 * mood.lean + 0.13 * hit - 0.1 * lift * armed - 0.16 * mood.cheer, wobble + 0.05 * mood.near * beat);
    H.premultiply(B);
    rig.set(head, H);

    // ---- The face
    const on = (part: number, at: T.Matrix4) => rig.set(part, N.multiplyMatrices(H, at));
    feelers.forEach((f, i) => {
      const s = i ? 1 : -1;
      const sway = 0.09 * Math.sin(t * 2.6 + i) + 0.4 * hit * Math.cos(since * 30) + 0.16 * mood.cheer * beat + mood.panic * 0.1 * Math.sin(t * 17 + i * 2);
      on(f, local(s * 5.4, 44.6, 1.4, 0, sway * 0.7 - 0.2 * mood.lean, -s * sway));
    });
    if (t > blink) blink = t + 1.6 + ((t * 7.3) % 1) * 3;
    const shut = blink - t < 0.14 && !counting ? 1 : 0;
    const wide = 1 + 0.12 * lift * armed + 0.16 * mood.panic + 0.2 * mood.oops;
    const glad = mood.joy > 0.7;
    look.copy(kart);
    look.y += 1;
    look.applyMatrix4(M.copy(H).invert());
    eyeAt.forEach((at, i) => {
      const s = i ? 1 : -1;
      const open = Math.max(0.08, 1 - shut) * wide * (1 - 0.3 * hit);
      const m = at.clone().scale(size.set(glad ? none : lerp(1, wide, 0.5), glad ? none : open, 1));
      on(eyes[i], m);
      // The eyes find you first, then the head follows.
      const dir = v(look.x - s * 5.6, look.y - 30.6, look.z - 11).normalize();
      dir.z = Math.max(0.1, dir.z);
      const tiny = 1 - 0.3 * mood.oops - 0.16 * mood.panic;
      on(pupils[i], m.multiply(local(clamp((dir.x / dir.z) * 2.4, -1.8, 1.8), clamp((dir.y / dir.z) * 3, -1.9, 1.8), 0, 0, 0, 0, tiny)));
      on(smiles[i], at.clone().scale(size.setScalar(glad ? 1 : none)));
      const worry = Math.max(mood.oops, mood.panic * 0.7);
      on(
        brows[i],
        local(s * 5.9, 36.3 + 1.3 * lift * armed + 1.1 * mood.cheer + 1 * worry - 1.2 * hit - 0.3 * mood.lean, 11.7, 0, -0.35, s * (0.1 - 0.42 * worry - 0.2 * armed * lift + 0.14 * mood.joy)),
      );
    });
    const shout = Math.max(hit * 0.95, mood.cheer * (0.75 + 0.3 * bounce), 0.6 * mood.oops, mood.panic * (0.5 + 0.35 * bounce), 0.42 * mood.near * (0.6 + 0.4 * bounce));
    const talk = shout > 0.12 ? 1 : none;
    on(mouth, local(0, 19.4 - 0.9 * shout, 12.7, 0, 0.12, 0, talk * lerp(0.7, 1.08, shout), talk * lerp(0.25, 1.15, shout)));
    on(smile, local(0, 19.6, 13, 0, 0, 0, talk === 1 ? none : 1));
    whiskers.forEach((w, i) => {
      const s = i ? 1 : -1;
      on(w, local(0, 23.8 + 0.5 * shout, 14.4, 0, 0, s * (0.05 * Math.sin(t * 2.6) + 0.13 * shout + 0.14 * hit * Math.cos(since * 26))));
    });
    drops.forEach((d, i) => {
      const u = (t * 1.1 + i / 3) % 1,
        s = i === 1 ? 1 : -1;
      const big = Math.max(mood.oops, mood.panic) * smoothstep(u, 0, 0.12) * (1 - smoothstep(u, 0.75, 1));
      on(d, local(s * (15 + 8 * u), 37 + i + 9 * u - 16 * u * u, 6, 0, 0, -s * (0.9 + u), Math.max(none, big * 1.25)));
    });

    // ---- The arms
    const inBody = (x: number, y: number, z: number) => v(x, y, z).applyMatrix4(B);
    const heading = (x: number, y: number, z: number) => v(x, y, z).transformDirection(B);
    const draw = (a: Arm, hand: T.Vector3, grip: T.Vector3) => {
      reach(a, B, hand, grip);
      [upperPose, forePose, handPose].forEach((pose, i) => rig.set(a.parts[i], pose));
    };
    // The bell stands still while he moves, so the last metre aims at the bell.
    const top = v(bellAt.x, bellAt.y + 7.4, bellAt.z),
      down = v(-0.12, -0.86, 0.5).normalize();
    const swing = mix(top.clone().addScaledVector(down, -12.6), v(20.5, 35, 2), lift);
    // Out and round, never through the middle, where there is no direction.
    const k = clamp(lift, 0, 1.1);
    const blow = v(0, 0, 0)
      .addScaledVector(down, (1 - k) ** 2)
      .addScaledVector(v(1.1, 0.25, 0.5), 2 * k * (1 - k))
      .addScaledVector(v(0.42, 0.9, -0.12), k * k);
    const free = mix(
      inBody(17.4 + 0.6 * breathe, 21 + 1.2 * Math.sin(t * 1.7), 8),
      inBody(18 + 2.4 * beat, 36.5 + 3 * bounce, 5),
      Math.max(mood.cheer, 0.8 * mood.near, 0.45 * mood.panic),
    );
    const twirl = heading(0.34 + 0.45 * beat * Math.max(mood.cheer, mood.near), 1, 0.12);
    draw(strike, mix(free, swing, armed), mix(twirl, blow.normalize(), armed).normalize());
    rig.set(ladle, handPose);

    const salute = Math.max(mood.cheer, mood.near);
    const calm = counting ? inBody(-15.6, 23.5 + 1.6 * lift, 9) : inBody(-16, 21.4 + Math.sin(t * 1.3), 9.5);
    const high = inBody(-18.6 + 2.4 * beat, 35.6 + 2.6 * bounce, 7);
    const cheeks = inBody(-15.4, 25.4 + 0.8 * Math.sin(t * 13), 10.6);
    draw(wave, mix(mix(calm, high, salute), cheeks, mood.panic * (1 - mood.near) * 0.9), heading(-0.25 - 0.4 * beat * salute, 1, 0.1));
    // Chopsticks in the fingers on lap one, everywhere else on lap two.
    sticks.forEach((k, i) => {
      const s = i ? 1 : -1;
      N.copy(handPose).multiply(spot(s * 0.9, 3, 1.6, 0, 0.12, -s * (0.1 + 0.07 * Math.max(0, Math.sin(t * 5)))));
      if (mood.oops > 0.02) {
        const u = (t * 0.9 + i * 0.5) % 1;
        const fly = inBody(-14 + s * 5 + 5 * Math.sin(t * 2.3 + i * 2), 32 + 60 * u * (1 - u), 11);
        const spin = spot(fly.x, fly.y, fly.z, 0.4, 0, t * 11 * s + i),
          k = smoothstep(mood.oops, 0, 0.5);
        for (let e = 0; e < 16; e++) N.elements[e] = lerp(N.elements[e], spin.elements[e], k);
      }
      if (clock.lap >= 3) N.scale(size.setScalar(none));
      rig.set(k, N);
    });

    // The bowl leaves his hand at `bowlThrown`, and he has the next one ready
    // when everybody is on the way.
    const toss = counting ? smoothstep(-count, -bowlThrown - 0.34, -bowlThrown - 0.16) - 2.2 * smoothstep(-count, -bowlThrown - 0.16, -bowlThrown + 0.02) + 1.2 * smoothstep(-count, -bowlThrown + 0.1, -bowlThrown + 0.6) : 0;
    const holding = count > bowlThrown || count < -5 ? 1 : 0;
    mood.bowl = holding ? mood.bowl + (1 - mood.bowl) * ease(12) : 0;
    draw(serve, inBody(4.4, 9.4 + 0.4 * breathe + 1.6 * mood.cheer * bounce - 2.4 * toss, 13.6), heading(0, 1, 0.05));
    rig.set(noodles, N.copy(handPose).multiply(local(0, 4.6, 0.6, 0, 0, 0, Math.max(none, mood.bowl), Math.max(none, mood.bowl), Math.max(none, mood.bowl))));
    const rattle = mood.panic * (0.5 + 0.5 * Math.sin(t * 19));
    const lidUp = mood.panic * (5.2 + 1.4 * Math.sin(t * 9)) + 0.5 * hit + 0.18 * Math.max(0, Math.sin(t * 6.1));
    const lidAt = v(potAt.x - 0.6 * rattle, potAt.y + 6 + lidUp, potAt.z);
    rig.set(lid, spot(lidAt.x, lidAt.y, lidAt.z, 0, 0.05 * rattle, 0.16 * mood.panic * Math.sin(t * 15) + 0.03 * Math.sin(t * 6.1)));
    draw(help, lidAt.clone().add(v(0, 3.4, 0)), v(0, -1, 0.2).normalize());
    const boil = Math.max(none, mood.panic * (1 + 0.1 * Math.sin(t * 7)));
    rig.set(foam, local(potAt.x, potAt.y + 5.4 + 0.5 * boil, potAt.z, 0, 0, 0, boil, boil * (1.1 + 0.16 * Math.sin(t * 11)), boil));

    // ---- What he strikes
    hinge(N, bellAt, 0, 0.1 * hit * Math.sin(since * 40), 0.16 * hit * Math.cos(since * 44), 1 + 0.12 * hit, 1 - 0.2 * hit);
    rig.set(bell, N);
    const splash = clock.strikes && since < 0.42 ? smoothstep(since, -0.02, 0.05) * (1 - smoothstep(since, 0.2, 0.42)) : 0;
    const splat = Math.max(none, splash * (counting ? 1 : 1.35));
    rig.set(ring, local(bellAt.x, bellAt.y + 3.6, bellAt.z - 5, 0, 0, since * 0.8, splat, splat, 1));
    N.identity();
    rig.set(stall, N);
    rig.set(pot, N);
    rig.set(post, N);
  };
  tick(0);
  // Pictures and checks can put him into any moment.
  mesh.userData.act = tick;
  return tick;
}
