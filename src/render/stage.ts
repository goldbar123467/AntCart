import * as T from "three";
import { curve, edges, laneHeight, present, routeLength, verge } from "./course";
import { moverAt } from "../game/simulation/movers";
import type { Laps, Mover } from "./courses/types";
import { SCENERY_LIGHT } from "./alleyGeometry";

// Building blocks for the giant things a circuit's story is told with. Every
// Piece is one draw call: flat paint, three tones of light and an ink outline,
// like the karts. A piece can exist on some laps only, and it can move.

export type Paint = number;
export interface Look {
  /** Glows: keeps its paint in the shade. Lamps, eyes, signs, broth. */
  lit?: boolean;
  /** Ink line around it, in metres. 0.2 to 0.5 suits things 10 to 40 m tall. */
  outline?: number;
}
const inkPaint = 0x0d0a1e;
let material: T.MeshBasicMaterial | undefined;
const shared = () => (material ??= stagePaint());
/** The scenery's three tones, worked out per pixel. Per corner, as on the flat
 * walls of the city, the edge of a shadow turns into teeth on anything round. */
export function stagePaint() {
  const material = new T.MeshBasicMaterial({ toneMapped: false, vertexColors: true });
  material.onBeforeCompile = (prog) => {
    prog.vertexShader =
      "varying vec3 vSide;\n" +
      prog.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\nvSide = mat3(modelMatrix) * normal;");
    prog.fragmentShader =
      "varying vec3 vSide;\n" +
      SCENERY_LIGHT +
      prog.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nif (dot(vSide, vSide) > .01) diffuseColor.rgb = sceneryLight(diffuseColor.rgb, normalize(vSide));",
      );
  };
  return material;
}

/** Where something stands. Yaw turns left, pitch and roll come after it. */
export function spot(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0) {
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")).setPosition(x, y, z);
}
const identity = new T.Matrix4();

export class Piece {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];
  /** `base` places everything that is added afterwards. */
  constructor(readonly name: string, private readonly base = identity) {}

  add(g: T.BufferGeometry, at: T.Matrix4, paint: Paint, { lit = false, outline = 0 }: Look = {}) {
    const m = this.base.clone().multiply(at),
      n = new T.Matrix3().getNormalMatrix(m);
    const position = g.getAttribute("position"),
      normal = g.getAttribute("normal");
    // Mirrored placements turn their triangles inside out.
    const mirrored = m.determinant() < 0;
    const p = new T.Vector3(),
      q = new T.Vector3(),
      color = new T.Color(paint),
      dark = new T.Color(inkPaint);
    for (const hull of outline ? [false, true] : [false]) {
      const from = this.pos.length / 3,
        c = hull ? dark : color;
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).applyMatrix4(m);
        q.fromBufferAttribute(normal, i).applyMatrix3(n).normalize();
        if (hull) p.addScaledVector(q, outline);
        this.pos.push(p.x, p.y, p.z);
        // A zero normal marks paint that ignores the light.
        if (lit || hull) this.nor.push(0, 0, 0);
        else this.nor.push(Math.round(q.x * 127), Math.round(q.y * 127), Math.round(q.z * 127));
        for (const v of [c.r, c.g, c.b]) this.col.push(Math.round(Math.min(1, v) * 65535));
      }
      const count = g.index ? g.index.count : position.count;
      const flip = hull !== mirrored;
      for (let i = 0; i < count; i += 3) {
        const [a, b, d] = [0, 1, 2].map((k) => from + (g.index ? g.index.getX(i + k) : i + k));
        this.idx.push(a, flip ? d : b, flip ? b : d);
      }
    }
    return this;
  }
  box(at: T.Matrix4, w: number, h: number, d: number, paint: Paint, look?: Look) {
    return this.add(new T.BoxGeometry(w, h, d), at, paint, look);
  }
  /** Ellipsoid. The three radii are half sizes. */
  ball(at: T.Matrix4, rx: number, ry: number, rz: number, paint: Paint, look?: Look, detail = 20) {
    return this.add(new T.SphereGeometry(1, detail, Math.ceil(detail * 0.6)).scale(rx, ry, rz), at, paint, look);
  }
  /** Upright cylinder or cone, standing on its base. */
  drum(at: T.Matrix4, bottom: number, top: number, h: number, paint: Paint, look?: Look, sides = 24) {
    return this.add(new T.CylinderGeometry(top, bottom, h, sides).translate(0, h / 2, 0), at, paint, look);
  }
  /** Turns a profile of [radius, height] around the upright axis. Going up
   * makes a face that looks outwards and going down one that looks inwards, so
   * a cup runs up its outside, over the rim and down the inside. The arc is in
   * degrees, 0 at local +Z and 90 at +X, to leave a gap for a road. */
  spin(at: T.Matrix4, profile: [number, number][], paint: Paint, look?: Look, from = 0, to = 360, sides = 48) {
    const points = profile.map(([r, y]) => new T.Vector2(r, y));
    const g = new T.LatheGeometry(points, Math.max(3, Math.round((sides * (to - from)) / 360)), (from * Math.PI) / 180, ((to - from) * Math.PI) / 180);
    return this.add(g, at, paint, look);
  }
  /** Round tube through points: noodles, cables, thread, pipes. */
  tube(points: T.Vector3[], radius: number, paint: Paint, look?: Look, sides = 8, steps = points.length * 5) {
    const path = points.length === 2 ? new T.LineCurve3(points[0], points[1]) : new T.CatmullRomCurve3(points, false, "centripetal");
    return this.add(new T.TubeGeometry(path, points.length === 2 ? 1 : steps, radius, sides), identity, paint, look);
  }
  /** Flat outline in local XY pushed `depth` along +Z, centred on z = 0. */
  slab(at: T.Matrix4, outlinePoints: [number, number][], depth: number, paint: Paint, look?: Look) {
    const shape = new T.Shape(outlinePoints.map(([x, y]) => new T.Vector2(x, y)));
    return this.add(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2), at, paint, look);
  }
  /** Solid body under a stretch of the main road, from just below the deck to
   * `foot`: a counter, a wall, a stack of books. `spread` widens it past the
   * rails. Its top is hidden by the road, its flanks are what is seen. */
  under(from: number, to: number, foot: number, paint: Paint, look?: Look, spread = 1.6, drop = 1.15) {
    const n = Math.max(2, Math.ceil((to - from) / 4)),
      length = routeLength();
    const rows = Array.from({ length: n + 1 }, (_, i) => {
      const d = from + ((to - from) * i) / n,
        t = (((d / length) % 1) + 1) % 1;
      const p = curve.getPointAt(t),
        f = curve.getTangentAt(t),
        e = edges(t),
        v = verge(t);
      return [-e.left - v.left - spread, e.right + v.right + spread].map((lane) => ({
        x: p.x - f.z * lane, y: laneHeight(t, lane) - drop, z: p.z + f.x * lane,
      }));
    });
    const pos: number[] = [];
    const quad = (a: T.Vector3Like, b: T.Vector3Like, c: T.Vector3Like, d: T.Vector3Like) => {
      for (const q of [a, b, c, a, c, d]) pos.push(q.x, q.y, q.z);
    };
    const low = (q: T.Vector3Like) => ({ x: q.x, y: foot, z: q.z });
    for (let i = 0; i < n; i++) {
      const [[a, b], [c, d]] = [rows[i], rows[i + 1]];
      quad(a, b, d, c);
      quad(low(a), a, c, low(c));
      quad(b, low(b), low(d), d);
    }
    const [[a, b], [c, d]] = [rows[0], rows[n]];
    quad(low(a), low(b), b, a);
    quad(c, d, low(d), low(c));
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return this.add(g, identity, paint, look);
  }
  mesh(paint: T.Material = shared()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new T.BufferAttribute(new Int8Array(this.nor), 3, true));
    g.setAttribute("color", new T.BufferAttribute(new Uint16Array(this.col), 3, true));
    g.setIndex(this.idx);
    const mesh = new T.Mesh(g, paint);
    mesh.name = this.name;
    return mesh;
  }
}

export interface Cue {
  laps?: Laps;
  /** Runs every frame while the piece is up. `time` is race time in seconds. */
  move?: (mesh: T.Mesh, time: number, lap: number) => void;
  /** Meant to be driven through, so the corridor check leaves it alone. */
  passable?: boolean;
}

/** World point on the main road, `up` metres above it. */
export function onRoad(d: number, lane = 0, up = 0, out = new T.Vector3()) {
  const t = (((d / routeLength()) % 1) + 1) % 1;
  curve.getPointAt(t, out);
  const f = curve.getTangentAt(t, scratch);
  const x = out.x - f.z * lane,
    z = out.z + f.x * lane;
  return out.set(x, laneHeight(t, lane) + up, z);
}
const scratch = new T.Vector3();
/** Cue for the picture of a mover: follows exactly what the collision sees.
 * Model it standing on the origin, facing local -Z along the road. `roll` turns
 * it around its axis as it travels, for balls and logs of that radius. */
export function follow(m: Mover, roll = 0): Cue {
  const pose = { d: 0, lane: 0, up: 0, turn: 0 };
  let last = NaN;
  let angle = 0;
  return {
    laps: m.laps,
    passable: true,
    move: (mesh, time) => {
      moverAt(m, time, pose);
      onRoad(pose.d, pose.lane, pose.up + roll, mesh.position);
      const f = curve.getTangentAt((((pose.d / routeLength()) % 1) + 1) % 1, scratch);
      const along = m.kind === "roll" ? pose.d : pose.lane;
      if (roll && Math.abs(along - last) < 3) angle += (along - last) / roll;
      last = along;
      mesh.rotation.set(0, Math.atan2(-f.x, -f.z), 0, "YXZ");
      if (roll) mesh.rotateOnAxis(m.kind === "roll" ? sideways : forwards, m.kind === "roll" ? -angle : -angle);
    },
  };
}
const sideways = new T.Vector3(1, 0, 0),
  forwards = new T.Vector3(0, 0, 1);

/** Holds the pieces of one circuit and changes the set between laps. */
export class Stage {
  private readonly cast: { mesh: T.Mesh; cue: Cue }[] = [];
  constructor(private readonly scene: T.Scene) {}
  put(piece: Piece, cue: Cue = {}) {
    const mesh = piece.mesh();
    if (cue.passable) mesh.userData.passable = true;
    this.scene.add(mesh);
    this.cast.push({ mesh, cue });
    return mesh;
  }
  /** Any other object with the same timing. */
  use<O extends T.Mesh>(mesh: O, cue: Cue = {}) {
    if (cue.passable) mesh.userData.passable = true;
    this.scene.add(mesh);
    this.cast.push({ mesh, cue });
    return mesh;
  }
  tick(time: number, lap: number) {
    for (const { mesh, cue } of this.cast) {
      const up = present(cue, Math.min(3, Math.max(1, lap)));
      if (mesh.visible !== up) mesh.visible = up;
      if (up) cue.move?.(mesh, time, lap);
    }
  }
}

/** Soft puffs that rise and fade: steam, smoke, spray. One draw call. */
export function steam(scene: T.Scene, sources: { at: T.Vector3; size: number; height: number; laps?: Laps }[], tint = 0xffe9d2) {
  const per = 7,
    count = sources.length * per;
  const seed = new Float32Array(count * 4),
    from = new Float32Array(count * 3);
  sources.forEach((s, i) => {
    for (let k = 0; k < per; k++) {
      s.at.toArray(from, (i * per + k) * 3);
      seed.set([k / per + i * 0.137, s.size, s.height, (i * 7 + k * 3) % 11], (i * per + k) * 4);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(from, 3));
  g.setAttribute("seed", new T.BufferAttribute(seed, 4));
  g.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, tint: { value: new T.Color(tint) }, scale: { value: 700 } },
    vertexShader: `uniform float time;uniform float scale;attribute vec4 seed;varying float fade;
      void main(){float u=fract(seed.x+time*.19);vec3 p=position;
        p.y+=u*seed.z;p.x+=sin(seed.w+u*5.)*seed.y*.5;p.z+=cos(seed.w*2.+u*4.)*seed.y*.5;
        vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
        gl_PointSize=min(240.,scale*seed.y*(.5+u)/max(1.,-q.z));
        fade=smoothstep(0.,.14,u)*(1.-u)*(1.-smoothstep(130.,210.,-q.z));}`,
    fragmentShader: `uniform vec3 tint;varying float fade;void main(){
      float r=length(gl_PointCoord-.5);if(r>.5)discard;
      gl_FragColor=vec4(tint,fade*(r<.4?.2:.34));}`,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
  });
  const puffs = new T.Points(g, mat);
  puffs.name = "Steam";
  puffs.userData.passable = true;
  scene.add(puffs);
  let shown = 0;
  return (time: number, lap: number) => {
    mat.uniforms.time.value = time;
    if (shown === lap) return;
    shown = lap;
    // Sources that rest on this lap sink out of sight.
    sources.forEach((s, i) => {
      const up = present(s, lap);
      for (let k = 0; k < per; k++) from[(i * per + k) * 3 + 1] = up ? s.at.y : -500;
    });
    g.attributes.position.needsUpdate = true;
  };
}
