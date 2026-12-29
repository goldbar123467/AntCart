import * as T from "three";
import { startClock, type StartClock } from "../game/startClock";
import { moverAt } from "../game/simulation/movers";
import { SCENERY_LIGHT } from "./alleyGeometry";
import { movers } from "./course";
import { follow, onRoad, Piece, spot, Stage } from "./stage";

// The guests of the Night Noodle sit on small terraces on both sides of the
// grid, at the height of a driver's eyes. They sway while they wait, drum with
// their chopsticks on every bell, jump on GO and turn their heads after you.
//
// All of them together are one draw call. Each corner knows whose it is and
// which limb, and the graphics card does the moving.

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { smoothstep, clamp } = T.MathUtils;
const ink = 0x160d26,
  white = 0xfffaf0,
  cream = 0xffedc8,
  cherry = 0xd9304a,
  deep = 0x8f1c3a,
  gold = 0xffc53a,
  wood = 0xc07a42,
  plank = 0x8c5230,
  soup = 0xffa733;
/** Height of a terrace, and where the ledge and the stools stand on it. */
const floor = 0.42,
  ledge = 14.95,
  stool = 16.25;

/** Limbs. The numbers are what the shader calls them. */
const still = 0,
  body = 1,
  head = 2,
  arm = 3;

class Crowd {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];
  private readonly seat: number[] = [];
  private readonly joint: number[] = [];
  private readonly index: number[] = [];
  /** `at` is where the guest sits, `turn` where they look, `beat` how far they
   * are behind the others. The limb turns around `hinge`. */
  add(piece: Piece, at: T.Vector3, turn = 0, beat = 0, limb = still, hinge = v(0, 0, 0)) {
    const g = piece.mesh().geometry,
      m = spot(at.x, at.y, at.z, turn);
    const position = g.getAttribute("position"),
      normal = g.getAttribute("normal"),
      from = this.pos.length / 3;
    const p = v(0, 0, 0);
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(m);
      this.pos.push(p.x, p.y, p.z);
      p.fromBufferAttribute(normal, i);
      if (p.lengthSq() > 0.01) p.transformDirection(m);
      this.nor.push(p.x * 127, p.y * 127, p.z * 127);
      this.seat.push(at.x, at.z, turn, beat);
      this.joint.push(hinge.x, at.y + hinge.y, hinge.z, limb);
    }
    for (const c of g.getAttribute("color").array as Uint16Array) this.col.push(c);
    for (let i = 0; i < g.index!.count; i++) this.index.push(from + g.index!.getX(i));
    g.dispose();
  }
  mesh(name: string, material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new T.BufferAttribute(new Int8Array(this.nor), 3, true));
    g.setAttribute("color", new T.BufferAttribute(new Uint16Array(this.col), 3, true));
    g.setAttribute("seat", new T.Float32BufferAttribute(this.seat, 4));
    g.setAttribute("joint", new T.Float32BufferAttribute(this.joint, 4));
    g.setIndex(this.index);
    g.computeBoundingSphere();
    g.boundingSphere!.radius += 3;
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    return mesh;
  }
}

const act = {
  time: { value: 0 },
  /** Chopsticks: 0 on the wood, 1 in the air. */
  lift: { value: 0 },
  hit: { value: 0 },
  cheer: { value: 0 },
  /** What everybody looks at, and how loud they are when it comes past. */
  gaze: { value: v(70, 0, 0) },
  loud: { value: 0 },
};
function lively() {
  const mat = new T.MeshBasicMaterial({ toneMapped: false, vertexColors: true });
  mat.userData.awake = true;
  mat.onBeforeCompile = (prog) => {
    Object.assign(prog.uniforms, act);
    prog.vertexShader =
      `attribute vec4 seat;attribute vec4 joint;varying vec3 vSide;
      uniform float time;uniform float lift;uniform float hit;uniform float cheer;uniform vec3 gaze;uniform float loud;
      vec2 swing(vec2 a,float r){float c=cos(r),s=sin(r);return vec2(c*a.x+s*a.y,c*a.y-s*a.x);}\n` +
      prog.vertexShader.replace(
        "#include <begin_vertex>",
        `vec3 transformed=position;vSide=normal;
        if(joint.w>.5){
          // Into the guest's own frame, where +Z is the way they face.
          vec3 p=vec3(swing(position.xz-seat.xy,-seat.z),position.y).xzy;
          vec3 n=vec3(swing(normal.xz,-seat.z),normal.y).xzy;
          vec2 there=swing(gaze.xz-seat.xy,-seat.z);
          float look=clamp(atan(there.x,there.y),-1.75,1.75);
          float close=loud*exp(-pow((gaze.x-seat.x)/14.,2.));
          float joy=max(cheer,close);
          float late=sin(seat.w*7.)*.5+.5;
          float up=abs(sin(time*4.665+seat.w*.8));
          float knock=max(lift-.18*late,0.);
          if(joint.w>2.5){
            // Arms: up with the cook's ladle, down on the bell, both high on GO.
            float bend=-.1+1.35*knock-.24*hit+joy*(1.9+.35*sin(time*18.66+seat.w));
            p.yz-=joint.yz;n.yz=swing(n.yz,bend);p.yz=swing(p.yz,bend);p.yz+=joint.yz;
            // Wide enough to leave the face free.
            p.x*=1.+.75*max(smoothstep(.2,1.,knock),joy)*smoothstep(0.,.9,length(p.yz-joint.yz));
          }else if(joint.w>1.5){
            float nod=.08*sin(time*2.3+seat.w)-.2*hit+.1*knock+.2*joy;
            p-=joint.xyz;
            p.yz=swing(p.yz,nod);n.yz=swing(n.yz,nod);
            float tip=.1*sin(time*1.7+seat.w*1.9)+.14*joy*sin(time*9.33+seat.w);
            p.xy=swing(p.xy,tip);n.xy=swing(n.xy,tip);
            p.xz=swing(p.xz,look*.62);n.xz=swing(n.xz,look*.62);
            p+=joint.xyz;
          }
          float roll=.055*sin(time*1.7+seat.w*1.9)+.1*joy*sin(time*9.33+seat.w);
          p.xy=swing(p.xy,roll);n.xy=swing(n.xy,roll);
          p.xz=swing(p.xz,look*.38);n.xz=swing(n.xz,look*.38);
          p.y+=-.09*hit+(.75+.5*late)*joy*up;
          transformed=vec3(swing(p.xz,seat.z)+seat.xy,p.y).xzy;
          vSide=vec3(swing(n.xz,seat.z),n.y).xzy;
        }`,
      );
    prog.fragmentShader =
      "varying vec3 vSide;\n" +
      SCENERY_LIGHT +
      prog.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        if(dot(vSide,vSide)>.01){
          vec3 n=normalize(vSide);
          vec3 lit=sceneryLight(diffuseColor.rgb,n);
          // The umbrellas are lamps, so nobody under them is ever quite dark.
          diffuseColor.rgb=mix(lit,diffuseColor.rgb*vec3(1.,.82,.72),.42);
        }`,
      );
  };
  mat.customProgramCacheKey = () => "guests";
  return mat;
}

interface Look {
  skin: number;
  dress: number;
  kind: "round" | "tall" | "kid";
}
/** One guest on a stool, looking along +Z with the feet at the origin. */
function guest(crowd: Crowd, at: T.Vector3, turn: number, beat: number, { skin, dress, kind }: Look) {
  const tall = kind === "tall",
    kid = kind === "kid";
  const add = (limb: number, hinge: T.Vector3, build: (p: Piece) => void) => {
    const p = new Piece("guest");
    build(p);
    crowd.add(p, at, turn, beat, limb, hinge);
  };
  const line = { outline: 0.075 };
  add(still, v(0, 0, 0), (p) => {
    p.drum(spot(0, 0.86, 0), 0.46, 0.46, 0.16, cherry, line, 10);
    p.drum(spot(0, 0, 0), 0.36, 0.2, 0.86, plank, {}, 6);
  });
  const waist = kid ? 0.95 : 1.02,
    chest = kid ? 1.5 : tall ? 2 : 1.78,
    neck = kid ? 1.98 : tall ? 2.86 : 2.42;
  add(body, v(0, 0, 0), (p) => {
    if (tall) p.ball(spot(0, chest, 0), 0.54, 1.02, 0.46, dress, line, 10);
    else p.ball(spot(0, chest, 0), kid ? 0.5 : 0.8, kid ? 0.6 : 0.82, kid ? 0.46 : 0.72, dress, line, 10);
    for (const s of [-1, 1]) {
      p.tube([v(s * 0.24, waist, 0.2), v(s * 0.28, waist, 0.66), v(s * 0.28, waist - 0.5, 0.72)], 0.13, skin, {}, 4, 3);
      p.ball(spot(s * 0.28, waist - 0.58, 0.8), 0.17, 0.12, 0.25, ink, { lit: true }, 5);
    }
    if (tall) {
      p.ball(spot(0, 2.3, 0.34), 0.2, 0.5, 0.18, white, {}, 8);
      p.box(spot(0, 2.24, 0.52, 0, -0.1), 0.13, 0.62, 0.05, cherry, { lit: true });
    } else if (!kid) {
      p.tube([v(-0.52, 2.3, 0.34), v(0, 1.72, 0.76), v(0.24, 1.4, 0.74)], 0.09, white, {}, 4, 3);
      p.tube([v(0.52, 2.3, 0.34), v(0.2, 1.92, 0.7), v(0.04, 1.74, 0.76)], 0.09, white, {}, 4, 3);
    } else p.ball(spot(0, 1.5, 0.42), 0.22, 0.22, 0.08, gold, { lit: true }, 8);
  });
  const face = neck + (kid ? 0.42 : tall ? 0.52 : 0.46),
    [wide, high] = kid ? [0.66, 0.58] : tall ? [0.56, 0.66] : [0.74, 0.62];
  add(head, v(0, neck, 0), (p) => {
    p.ball(spot(0, face, 0.04), wide, high, wide * 0.9, skin, line, 10);
    for (const s of [-1, 1]) {
      p.tube([v(s * 0.24, face + high * 0.8, 0), v(s * 0.36, face + high + 0.42, 0.04), v(s * 0.74, face + high + 0.6, 0.12)], 0.075, skin, {}, 4, 4);
      p.ball(spot(s * 0.8, face + high + 0.62, 0.14), 0.13, 0.13, 0.15, dress, { lit: true }, 6);
      const eye = spot(s * wide * 0.42, face + 0.04, wide * 0.78, s * 0.34);
      p.ball(eye, wide * 0.31, wide * 0.37, 0.1, white, { lit: true, outline: 0.035 }, 8);
      p.ball(eye.clone().multiply(spot(s * -0.02, -0.01, 0.1)), wide * 0.17, wide * 0.22, 0.06, ink, { lit: true }, 7);
      if (!tall) p.ball(spot(s * wide * 0.72, face - 0.2, wide * 0.56, s * 0.9), 0.12, 0.08, 0.04, 0xff8a86, { lit: true }, 6);
      else p.add(new T.TorusGeometry(0.21, 0.035, 5, 12), eye.clone().multiply(spot(0, 0, 0.12)), ink, { lit: true });
    }
    const grin: [number, number][] = [[-0.2, 0.05], [-0.15, -0.09], [0, -0.16], [0.15, -0.09], [0.2, 0.05]];
    p.slab(spot(0, face - high * 0.36, wide * 0.86, 0, 0.32), grin.map(([x, y]) => [x * (kid ? 0.9 : 1.15), y]), 0.08, 0x5b1026, { lit: true, outline: 0.035 });
    if (kid) {
      p.add(new T.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.68, 0.46, 0.62), spot(0, face + 0.26, -0.03), gold, { lit: true, outline: 0.06 });
      p.ball(spot(0, face + 0.32, 0.52, 0, 0.1), 0.46, 0.06, 0.32, gold, { lit: true, outline: 0.05 }, 8);
    } else if (!tall) {
      p.add(new T.TorusGeometry(0.6, 0.1, 5, 12).rotateX(Math.PI / 2 - 0.14), spot(0, face + 0.4, -0.02), white, { outline: 0.04 });
      p.ball(spot(0, face + 0.46, 0.55), 0.12, 0.12, 0.05, cherry, { lit: true }, 7);
    }
  });
  const shoulder = kid ? 1.72 : tall ? 2.5 : 2.12,
    out = kid ? 0.44 : tall ? 0.52 : 0.74;
  const wood2 = 1.66 - at.y + floor;
  for (const s of [-1, 1])
    add(arm, v(0, shoulder, 0.08), (p) => {
      const hand = v(s * out * 0.72, Math.max(wood2, shoulder - 0.62), 0.98);
      p.tube([v(s * out, shoulder, 0.08), v(s * (out + 0.16), (shoulder + hand.y) / 2 - 0.08, 0.5), hand], 0.13, dress, { outline: 0.045 }, 5, 4);
      p.ball(spot(hand.x, hand.y, hand.z), 0.2, 0.19, 0.2, skin, { outline: 0.045 }, 6);
      p.tube([hand.clone().add(v(0, 0.1, -0.26)), v(hand.x - s * 0.1, hand.y - 0.04, 1.72)], 0.055, gold, { lit: true }, 4);
    });
}

/** A terrace with a ledge to drum on, bowls, a red cloth and an umbrella that
 * is lit from below. `side` is -1 on the left of the road. */
function terrace(crowd: Crowd, x: number, side: number, length: number, shade: number) {
  const p = new Piece("terrace");
  const at = (dx: number, y: number, lane: number) => spot(x + dx, y, side * lane);
  p.box(at(0, floor - 0.2, 16), length, 0.4, 3.4, wood, { outline: 0.08 });
  for (let i = -1; i <= 1; i += 2) for (const lane of [14.7, 17.3]) p.box(at(i * (length / 2 - 0.4), floor - 3.2, lane), 0.4, 6, 0.4, plank);
  p.box(at(0, floor - 0.9, 14.28), length, 1.1, 0.12, deep);
  p.box(at(0, 1.5, ledge), length, 0.16, 0.8, wood, { outline: 0.08 });
  p.box(at(0, 1.5, ledge - 0.42), length, 0.1, 0.06, gold, { lit: true });
  for (let i = -1; i <= 1; i += 2) p.box(at(i * (length / 2 - 0.3), 0.95, ledge), 0.2, 1.1, 0.5, plank);
  const n = Math.round(length / 2.1);
  for (let i = 0; i < n; i++) {
    const m = at((i - (n - 1) / 2) * 2.05 + 0.5, 1.58, ledge);
    p.spin(m, [[0.16, 0], [0.2, 0.05], [0.42, 0.26], [0.46, 0.42], [0.4, 0.4]], i % 2 ? 0x2f8fb0 : cherry, { outline: 0.05 }, 0, 360, 9);
    p.drum(m.clone().multiply(spot(0, 0.34, 0)), 0.39, 0.39, 0.05, soup, { lit: true }, 10);
  }
  // Umbrella of oiled paper.
  const m = at(0, 4.5, 16.5);
  p.drum(at(0, floor, 16.9), 0.1, 0.1, 5.5, plank, { outline: 0.05 }, 6);
  const reach = Math.min(3.7, length * 0.46);
  const cone = (from: number, to: number): [number, number][] => [from, to].map((u) => [reach * u, 1.45 * (1 - u) ** 1.12]);
  // One colour with a pale ring, the way they are made in Tokyo.
  for (const [from, to, paint] of [[1, 0.8, shade], [0.8, 0.62, cream], [0.62, 0.02, shade]] as const) p.spin(m, cone(from, to), paint, { lit: true }, 0, 360, 16);
  p.spin(m, [[0.05, 1.3], [reach * 0.5, 0.6], [reach, -0.06]], 0xffb35e, { lit: true }, 0, 360, 16);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2,
      rib = (u: number, y: number) => v(Math.sin(a) * reach * u, y, Math.cos(a) * reach * u).applyMatrix4(m);
    p.tube([rib(0.08, 1.24), rib(1, -0.05)], 0.045, 0xa8481f, { lit: true }, 3);
  }
  p.spin(m, [[reach, -0.09], [reach + 0.11, 0], [reach, 0.09]], ink, { lit: true }, 0, 360, 16);
  p.ball(m.clone().multiply(spot(0, 1.52, 0)), 0.2, 0.22, 0.2, gold, { lit: true, outline: 0.05 }, 8);
  // A paper lamp under it: the reason why everybody is visible.
  p.ball(m.clone().multiply(spot(0, 0.1, -side * 0.3)), 0.42, 0.52, 0.42, 0xfff0b8, { lit: true, outline: 0.06 }, 10);
  for (const s of [-1, 1]) p.drum(m.clone().multiply(spot(0, s * 0.5 + 0.04, -side * 0.3)), 0.22, 0.22, 0.12, ink, { lit: true }, 8);
  crowd.add(p, v(0, 0, 0));
}

const skins = [0x7a5be0, 0x33b9a4, 0xeaa23a, 0xe0506a, 0x4d9fee, 0x9bcf4a],
  dresses = [0x2f56c9, 0xd9304a, 0x1f8f86, 0xf0a52c, 0x7b3fb0, 0xe8e2f0, 0xff7ab0];
const kinds = ["round", "tall", "round", "kid"] as const;

/** The waiter with his tower of bowls, no taller than 2.6 m: karts jump over. */
function waiter() {
  const p = new Piece("Waiter");
  const line = { outline: 0.08 };
  p.ball(spot(0, 0.78, 0), 0.46, 0.5, 0.4, 0x2f56c9, line, 12);
  p.ball(spot(0, 0.72, -0.2), 0.38, 0.46, 0.27, white, { lit: true }, 12);
  p.ball(spot(0, 1.42, -0.04), 0.44, 0.38, 0.4, 0xf0672c, line, 14);
  p.add(new T.TorusGeometry(0.42, 0.07, 6, 14).rotateX(Math.PI / 2), spot(0, 1.62, -0.03), white, { outline: 0.04 });
  for (const s of [-1, 1]) {
    p.ball(spot(s * 0.18, 1.45, -0.37), 0.14, 0.17, 0.08, white, { lit: true, outline: 0.04 }, 9);
    p.ball(spot(s * 0.16, 1.45, -0.44), 0.06, 0.09, 0.04, ink, { lit: true }, 7);
    p.tube([v(s * 0.16, 0.36, 0), v(s * 0.2, 0.06, -0.05)], 0.11, 0xf0672c, { outline: 0.05 }, 6);
    p.ball(spot(s * 0.2, 0.07, -0.12), 0.15, 0.09, 0.22, ink, { lit: true }, 7);
    p.tube([v(s * 0.42, 1, 0), v(s * 0.62, 0.98, -0.4), v(s * 0.34, 1.02, -0.74)], 0.1, 0x2f56c9, { outline: 0.05 }, 6, 8);
    p.ball(spot(s * 0.32, 1.02, -0.76), 0.14, 0.13, 0.14, 0xf0672c, { outline: 0.05 }, 7);
    p.tube([v(s * 0.16, 1.74, 0), v(s * 0.24, 1.98, 0), v(s * 0.46, 2.02, -0.06)], 0.045, 0xf0672c, { outline: 0.035 }, 5, 7);
  }
  // Six bowls, and he nearly has them under control.
  for (let i = 0; i < 6; i++) {
    const m = spot(0.05 * Math.sin(i * 2.1), 1.06 + i * 0.23, -0.86 + 0.04 * Math.cos(i * 1.7));
    p.spin(m, [[0.14, 0], [0.18, 0.04], [0.4, 0.2], [0.44, 0.34], [0.38, 0.32], [0.1, 0.3]], i % 2 ? white : cherry, { outline: 0.045 }, 0, 360, 14);
    p.spin(m, [[0.42, 0.24], [0.445, 0.32]], i % 2 ? cherry : gold, { lit: true }, 0, 360, 14);
  }
  return p;
}

export function gridGuests(scene: T.Scene) {
  const crowd = new Crowd();
  let who = 3;
  // [middle, length, guests]. The gate stands between the second and third.
  const tables: [number, number, number][] = [
    [-107.4, 7.2, 3],
    [-99.4, 7.6, 3],
    [-82.6, 7.6, 3],
    [-74.8, 6.4, 2],
  ];
  for (const side of [-1, 1])
    tables.forEach(([x, length, guests], t) => {
      terrace(crowd, x, side, length, (t + (side > 0 ? 1 : 0)) % 2 ? 0x2c6fa8 : 0xd23a48);
      for (let i = 0; i < guests; i++) {
        who++;
        const kind = kinds[(who * 7 + t) % kinds.length];
        const at = v(x + (i - (guests - 1) / 2) * 2.25 + 0.16 * Math.sin(who * 2.2), floor, side * (stool + 0.12 * Math.cos(who * 1.3)));
        guest(crowd, at, (side > 0 ? Math.PI : 0) + 0.2 * Math.sin(who * 3.1), who * 1.7, {
          kind,
          skin: skins[(who * 5) % skins.length],
          dress: dresses[(who * 3 + t) % dresses.length],
        });
      }
    });
  const mesh = crowd.mesh("Night Noodle guests", lively());
  scene.add(mesh);

  // ---- The waiter ----------------------------------------------------------
  const stage = new Stage(scene);
  const walk = movers.find((m) => m.kind === "cross" && m.at > 40 && m.at < 60 && m.laps?.includes(2));
  const now = { d: 0, lane: 0, up: 0, turn: 0 },
    soon = { d: 0, lane: 0, up: 0, turn: 0 };
  let facing = 0,
    duck = 0,
    last = 0;
  const place = walk ? follow(walk) : undefined;
  stage.put(waiter(), {
    passable: true,
    move: (tray, time, lap) => {
      const dt = clamp(time - last, 0, 0.1);
      last = time;
      let to = 0;
      if (walk && lap === 2) {
        place!.move!(tray, time, lap);
        moverAt(walk, time, now);
        moverAt(walk, time + 0.05, soon);
        // Across the road, the way he is going. At the kerb he looks round.
        to = soon.lane > now.lane ? -1.35 : 1.35;
      } else {
        onRoad(50, 15.4, 0, tray.position);
        to = 0.9 + 0.25 * Math.sin(time * 1.2);
      }
      facing += (to - facing) * (1 - Math.exp(-7 * dt));
      const { kart } = startClock;
      const over = Math.hypot(kart.x - tray.position.x, kart.z - tray.position.z) < 13 && kart.y > 1.4 ? 1 : 0;
      duck += (over - duck) * (1 - Math.exp(-14 * dt));
      const step = walk && lap === 2 ? time * 9 : time * 3;
      tray.rotation.set(0.05 * Math.sin(step), -Math.PI / 2 + facing, 0.06 * Math.sin(step * 0.5), "YXZ");
      tray.position.y += 0.06 * Math.abs(Math.sin(step));
      tray.scale.set(1 + 0.16 * duck, 1 - 0.34 * duck, 1 + 0.16 * duck);
    },
  });

  let t = 0;
  const tick = (dt: number, time: number, lap: number, clock: StartClock = startClock) => {
    t += dt;
    const { count, since } = clock,
      go = Math.max(0, -count);
    let lift = 0;
    if (count > 0) {
      const wait = count > 3 ? count - 3 : count - Math.floor(count);
      const rise = count > 3 ? smoothstep(1 - wait, 0.2, 0.6) : smoothstep(since, 0.12, 0.6);
      lift = rise * clamp(wait / 0.12, 0, 1);
    }
    act.time.value = t;
    act.lift.value = lift;
    act.hit.value = clock.strikes && since < 0.9 ? Math.exp(-since * 8) : 0;
    act.cheer.value = go > 0 && go < 3.4 ? smoothstep(go, 0.02, 0.16) * (1 - smoothstep(go, 2.4, 3.4)) : 0;
    // They watch the cook until his first bell, then only you.
    const cook = count > 3 ? 1 : 0;
    act.gaze.value.set(cook ? 70 : clock.kart.x, 0, cook ? 0 : clock.kart.z);
    act.loud.value = count > 0 ? 0 : clamp(clock.speed / 14, 0, 1);
    stage.tick(time, lap);
  };
  tick(0, 0, 1);
  mesh.userData.act = (dt: number, clock: StartClock, time: number, lap: number) => tick(dt, time, lap, clock);
  return (dt: number, time: number, lap: number) => tick(dt, time, lap);
}
