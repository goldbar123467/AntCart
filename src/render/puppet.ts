import * as T from "three";
import { SCENERY_LIGHT } from "./alleyGeometry";
import type { Piece } from "./stage";

// Giants that act: the Night Noodle cook and the lucky cat of Midnight Tokyo.
// Each is one draw call. Every part keeps its own matrix, and each corner knows
// which part it belongs to, like the bones of a puppet.

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { clamp } = T.MathUtils;

export class Puppet {
  private readonly shapes: { g: T.BufferGeometry; bind: T.Matrix4 }[] = [];
  readonly bones: T.Matrix4[] = [];
  private readonly unbind: T.Matrix4[] = [];
  readonly glow = { value: 1 };
  /** `light` is a piece of GLSL that changes `diffuseColor` by the normal
   * `vSide` and the place `vOwn` in the giant's own metres, `room` a sphere that holds every pose, `far` where the night
   * begins and ends to take it. */
  constructor(private readonly light: string, private readonly room: T.Sphere, private readonly far: [number, number] = [205, 330]) {}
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
    // Arms wave about, so give them room.
    g.boundingSphere = this.room;
    const mesh = new T.Mesh(g, this.paint());
    mesh.name = name;
    return mesh;
  }
  /** A giant stands where the fog is nearly solid and has to shine through it,
   * so he does without, and wears the light he was given. */
  private paint() {
    const mat = new T.MeshBasicMaterial({ toneMapped: false, vertexColors: true, fog: false });
    // Giants light themselves with `glow`, not with the street.
    mat.userData.awake = true;
    mat.onBeforeCompile = (prog) => {
      prog.uniforms.bones = { value: this.bones };
      prog.uniforms.glow = this.glow;
      prog.vertexShader =
        `attribute float part;uniform mat4 bones[${this.bones.length}];varying vec3 vSide,vOwn;varying float vFar;\n` +
        prog.vertexShader.replace(
          "#include <begin_vertex>",
          `mat4 bone=bones[int(part+.5)];
          vec3 transformed=(bone*vec4(position,1.)).xyz;
          vOwn=transformed;
          vSide=mat3(modelMatrix)*(mat3(bone)*normal);
          vFar=-(modelViewMatrix*vec4(transformed,1.)).z;`,
        );
      prog.fragmentShader =
        "uniform float glow;varying vec3 vSide,vOwn;varying float vFar;\n" +
        SCENERY_LIGHT +
        prog.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          ${this.light}
          diffuseColor.rgb*=mix(vec3(.5,.42,.62),vec3(1.),glow);
          // Only from the far side of the map does the night take some of it.
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.037,.024,.12),.72*smoothstep(${this.far[0].toFixed(1)},${this.far[1].toFixed(1)},vFar));`,
        );
    };
    mat.customProgramCacheKey = () => `puppet ${this.bones.length} ${this.light}`;
    return mat;
  }
}

/** Matrix with its Y axis running from `a` towards `b`, and Z as near to
 * `face` as it can be. */
export function along(a: T.Vector3, b: T.Vector3, face: T.Vector3, out: T.Matrix4) {
  const y = b.clone().sub(a).normalize(),
    x = y.clone().cross(face).normalize();
  return out.makeBasis(x, y, x.clone().cross(y)).setPosition(a);
}

export interface Arm {
  shoulder: T.Vector3;
  upper: number;
  fore: number;
  parts: [upper: number, fore: number, hand: number];
  bend: T.Vector3;
}
/** A horn: a tube that swells and thins along its way. */
export function horn(path: T.Curve<T.Vector3>, radius: (u: number) => number, steps = 18, sides = 10) {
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
export const [upperPose, forePose, handPose] = [new T.Matrix4(), new T.Matrix4(), new T.Matrix4()];
/** Puts a hand somewhere and finds the elbow. `grip` is where the thing in the
 * hand points. Everything in the frame of the counter. */
export function reach({ shoulder, upper, fore, bend }: Arm, body: T.Matrix4, hand: T.Vector3, grip: T.Vector3) {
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
