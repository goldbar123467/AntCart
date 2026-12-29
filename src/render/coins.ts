import * as T from "three";
import { coins as list, laneHeight, present, routeLength, curve } from "./course";

// Coins that stand on the road and spin. They lie in lines that show a good way
// through, come back on every lap, and ring a note higher the longer the line is
// followed. All of them are one draw call: the spin and the jump of a coin that
// was just taken happen on the graphics card.

/** Metres to the next coin that still belongs to the same line. */
export const coinChain = 8;
/** Seconds without a coin after which the tune begins anew. */
export const coinRest = 1.2;
const radius = 0.46,
  thick = 0.13;

function coin() {
  const pos: number[] = [],
    col: number[] = [],
    idx: number[] = [];
  const paint = (hex: number) => new T.Color(hex).toArray();
  const [ink, rim, face, light] = [0x2a1206, 0xffa51f, 0xffc928, 0xfff2a0].map(paint);
  const ring = (r0: number, z0: number, r1: number, z1: number, c: number[], n = 18) => {
    const from = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      for (const [r, z] of [[r0, z0], [r1, z1]]) {
        pos.push(Math.cos(a) * r, Math.sin(a) * r, z);
        col.push(...c);
      }
      if (i < n) idx.push(from + i * 2, from + i * 2 + 1, from + i * 2 + 3, from + i * 2, from + i * 2 + 3, from + i * 2 + 2);
    }
  };
  const h = thick / 2;
  // The dark hull is seen from inside only, as a line around the coin.
  ring(radius + 0.055, h + 0.05, radius + 0.055, -h - 0.05, ink);
  ring(0, -h - 0.05, radius + 0.055, -h - 0.05, ink);
  ring(radius + 0.055, h + 0.05, 0, h + 0.05, ink);
  const hull = idx.length;
  for (const s of [1, -1]) {
    const out = (r0: number, r1: number, z: number, c: number[]) => (s > 0 ? ring(r0, z, r1, z, c) : ring(r1, -z, r0, -z, c));
    out(0, radius * 0.72, h, face);
    out(radius * 0.72, radius * 0.8, h, ink);
    out(radius * 0.8, radius, h, light);
    // A square hole, as in a lucky five yen piece.
    const q = radius * 0.23,
      z = s * (h + 0.012),
      from = pos.length / 3;
    for (const [x, y] of [[-q, -q], [q, -q], [q, q], [-q, q]]) {
      pos.push(x, y, z);
      col.push(...ink);
    }
    idx.push(...(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => from + i));
  }
  ring(radius, -h, radius, h, rim);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.userData.hull = hull;
  return g;
}

export interface Coins {
  /** Takes every coin within reach. Returns how many and the place in its line
   * of the last one, 0 for the first. */
  take(at: T.Vector3, reach: number, lap: number, time: number): { count: number; note: number; at: T.Vector3 };
  frame(time: number, lap: number): void;
  reset(): void;
  readonly total: number;
}

export function standingCoins(scene: T.Scene): Coins | null {
  if (!list.length) return null;
  const length = routeLength(),
    order = [...list].sort((a, b) => a[0] - b[0]);
  const spots = order.map(([d, lane, up = 0, laps]) => {
    const t = d / length,
      p = curve.getPointAt(t),
      n = curve.getTangentAt(t);
    return { d, laps, at: new T.Vector3(p.x - n.z * lane, laneHeight(t, lane) + 0.055 + up + 0.72, p.z + n.x * lane), taken: -1 };
  });
  const geometry = coin();
  const gone = new T.InstancedBufferAttribute(new Float32Array(spots.length).fill(-1e3), 1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("gone", gone);
  const mat = new T.ShaderMaterial({
    toneMapped: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `uniform float time;attribute float gone;attribute vec3 color;varying vec3 ink;
      void main(){
        // Taken coins jump up, whirl and shrink. Ones that are away stay small.
        float t=time-gone;
        float held=gone<-500.?1.:gone>1e5?0.:max(0.,1.-t/.32);
        float turn=time*5.7+instanceMatrix[3].x*.35+instanceMatrix[3].z*.35+(gone<-500.?0.:t*26.);
        vec3 p=position*held;
        float c=cos(turn),s=sin(turn);
        p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);
        p.y+=.08*sin(time*3.1+instanceMatrix[3].x*.5)+(gone<-500.?0.:2.2*sin(min(1.,t/.32)*1.7));
        ink=color;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader: `varying vec3 ink;void main(){gl_FragColor=vec4(ink,1.);
      #include <colorspace_fragment>
    }`,
  });
  mat.userData.awake = true;
  // The hull is wound inside out, so only its far side is drawn, as a line.
  const hullPaint = mat.clone();
  hullPaint.uniforms = mat.uniforms;
  geometry.addGroup(0, geometry.userData.hull, 0);
  geometry.addGroup(geometry.userData.hull, Infinity, 1);
  const mesh = new T.InstancedMesh(geometry, [hullPaint, mat], spots.length);
  mesh.name = "Coins";
  mesh.userData.passable = true;
  mesh.frustumCulled = false;
  const m = new T.Matrix4();
  spots.forEach((s, i) => mesh.setMatrixAt(i, m.makeTranslation(s.at.x, s.at.y, s.at.z)));
  scene.add(mesh);

  let shown = -1,
    last = { d: -99, time: -99, note: 0 };
  const show = (lap: number) => {
    shown = lap;
    spots.forEach((s, i) => gone.setX(i, present({ laps: s.laps }, lap + 1) && s.taken !== lap ? -1e3 : 1e6));
    gone.needsUpdate = true;
  };
  const result = { count: 0, note: 0, at: new T.Vector3() };
  return {
    total: spots.length,
    take(at, reach, lap, time) {
      result.count = 0;
      if (shown !== lap) show(lap);
      spots.forEach((s, i) => {
        if (s.taken === lap || !present({ laps: s.laps }, lap + 1)) return;
        const dy = s.at.y - at.y - 0.6;
        if ((s.at.x - at.x) ** 2 + (s.at.z - at.z) ** 2 + dy * dy > reach * reach) return;
        s.taken = lap;
        gone.setX(i, time);
        gone.needsUpdate = true;
        const follows = time - last.time < coinRest && s.d - last.d < coinChain * 1.6 && s.d - last.d > -4;
        last = { d: s.d, time, note: follows ? last.note + 1 : 0 };
        result.count++;
        result.note = last.note;
        result.at.copy(s.at);
      });
      return result;
    },
    frame(time, lap) {
      if (shown !== lap) show(lap);
      mat.uniforms.time.value = time;
    },
    reset() {
      for (const s of spots) s.taken = -1;
      last = { d: -99, time: -99, note: 0 };
      shown = -1;
    },
  };
}
