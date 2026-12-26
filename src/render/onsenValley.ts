import * as T from "three";
import { mulberry32 } from "../game/random";
import { curve, routeLength, shortcutPoint, elevation } from "./course";
import { pose } from "./alleyGeometry";
import { installDistrict } from "./alleyBatches";
import { onsenVista } from "./onsenVista";
import { cableFleet } from "./onsenKites";
import {
  bathhouse,
  Banners,
  Kit,
  ink,
  paper,
  vermilion,
  clay,
  wood,
  indigo,
  saffron,
  yellow,
} from "./onsenBaths";

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const local = (m: T.Matrix4, x: number, y: number, z: number, turn = 0) =>
  m.clone().multiply(pose(x, y, z, turn));
const pt = (m: T.Matrix4, x: number, y: number, z: number) => v(x, y, z).applyMatrix4(m);
const drum = new T.CylinderGeometry(1, 1, 1, 20),
  cone = new T.CylinderGeometry(0.78, 1, 1, 9);
const sides = [-1, 1],
  tau = 2 * Math.PI;
function sunsetPaint() {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide });
  mat.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <color_vertex>",
      `
      #include <color_vertex>
      vec3 n=normal;
      #ifdef USE_INSTANCING
       n=mat3(instanceMatrix)*n;
      #endif
      if(dot(n,n)>.03){
        float light=dot(normalize(n),vec3(.63,.62,-.46));
        if(light<.08) vColor=vColor*vec3(.45,.39,.62)+vec3(.02,.007,.045);
        else vColor=vColor*vec3(1.15,.93,.92);
      }`,
    );
  };
  return mat;
}

function steam(scene: T.Scene, chimneys: T.Vector3[]) {
  const clock = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock },
    vertexShader: `uniform float clock;
 varying vec2 u;
 varying float opacity;
 void main(){
   vec3 origin=instanceMatrix[3].xyz;
   float t=fract(clock*.114+instanceMatrix[0].x);
   float r=1.6+t*6.7;
   vec4 p=viewMatrix*vec4(origin+vec3(8.*t*t,19.*t,0.),1.);
   p.xy+=position.xy*r;
   opacity=(1.-t)*(1.-smoothstep(120.,270.,-p.z));
   gl_Position=projectionMatrix*p;u=2.*uv-1.;
 }`,
    fragmentShader: `varying vec2 u; varying float opacity;
 void main(){
   vec2 d=u+vec2(.29,.09);
   vec2 q=u-vec2(.17,.28);
   vec2 e=u-vec2(.44,-.13);
   float a=min(min(dot(d,d)*2.45,dot(q,q)*2.9),dot(e,e)*4.2);
   if(a>.94)discard;
   gl_FragColor=vec4(mix(vec3(.98,.58,.43),vec3(1.,.89,.77),step(.64,1.-a*.5+u.y*.53)),opacity*.82);
   #include <colorspace_fragment>
 }`,
  });
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(2, 2), mat, chimneys.length * 5);
  mesh.name = "Kiln steam";
  mesh.frustumCulled = false;
  const m = new T.Matrix4();
  for (let i = 0; i < chimneys.length; i++)
    for (let j = 0; j < 5; j++) {
      m.identity().setPosition(chimneys[i]);
      m.elements[0] = (j + i * 0.42) / 5;
      mesh.setMatrixAt(i * 5 + j, m);
    }
  scene.add(mesh);
  return clock;
}

export function kilnValley(scene: T.Scene, points: T.Vector3[], width: number) {
  const sky = onsenVista(scene),
    b = new Kit(),
    rng = mulberry32(929);
  const traces = new Banners(),
    mat = sunsetPaint(),
    length = routeLength();
  const cablePoses: T.Matrix4[] = [],
    steamVents: T.Vector3[] = [];
  const sites: { p: T.Vector3; r: number }[] = [];
  const service = Array.from({ length: 112 }, (_, i) => shortcutPoint(i / 111));
  function clear(p: T.Vector3, r: number) {
    const over = (q: T.Vector3, d: number) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < (r + d) ** 2;
    return (
      !points.some((q) => over(q, width * 0.5 + 4.35)) &&
      !service.some((q) => over(q, 7.9)) &&
      !sites.some((q) => over(q.p, q.r + 0.31))
    );
  }
  function anchor(d: number, lane: number, y: number) {
    const t = T.MathUtils.euclideanModulo(d / length, 1),
      f = curve.getTangentAt(t),
      p = curve.getPointAt(t);
    return pose(p.x - f.z * lane, y, p.z + f.x * lane, Math.atan2(-f.x, -f.z));
  }
  function terrace(d: number, lane: number, r: number, turn: number, y = -15.8) {
    const m = local(anchor(d, lane, y), 0, 0, 0, turn),
      p = pt(m, 0, 0, 0);
    if (!clear(p, r)) return null;
    sites.push({ p, r });
    return m;
  }
  function cable(d: number) {
    const h = elevation(d / length) + 21.9,
      m = anchor(d, 0, h);
    const span = 35;
    const ps = sides.map((s) => pt(m, s * span, 0, 0));
    if (!ps.every((p) => clear(p, 7.22))) return;
    cablePoses.push(m);
    for (const p of ps) sites.push({ p, r: 7.22 });
    for (const s of sides) {
      const x = s * span,
        len = h + 16;
      for (const a of sides) {
        b.part(m, wood, x, -len / 2, a * 3.14, 2.42, len + 6, 2.33);
        b.part(m, vermilion, x, -len / 2, a * 3.14 + 1.16, 1.97, len + 6, 0.46);
        for (let j = 0; j < 3; j++) b.part(m, yellow, x, 1 - j * 8, a * 3.14, 2.65, 0.48, 2.94, true);
        b.beam(m, [x - 4 * a, -len, 0], [x, -17, 0], 1.26, wood);
      }
      b.part(m, vermilion, x, -1, 0, 7.9, 2.34, 10.64);
      b.part(m, ink, x, 2, 0, 8.4, 1.67, 9.24);
      b.part(m, yellow, x, 1.34, 0, 8.56, 0.44, 9.41, true);
      b.part(m, ink, x, 3.36, 0, 5.9, 1.43, 8.6);
      b.part(m, yellow, x, 4.38, 0, 1.46, 1.66, 9.01, true);
      for (let j = 0; j < 4; j++) {
        b.part(m, vermilion, x, -3.6 - j * 5.7, 0, 2, 1.2, 7.61);
        b.beam(m, [x, -4.22 - j * 5.7, -3], [x, -9.21 - j * 5.7, 3], 0.74, wood);
      }
    }
    b.part(m, ink, 0, 0.19, 0, span * 2, 0.24, 0.24);
    b.part(m, ink, 0, 1.93, -1.47, span * 2, 0.14, 0.17);
  }
  cable(99);
  cable(437);
  cable(864);
  const inns = [[], [], []] as T.Matrix4[][];
  function inn(d: number, s: number, stories: number, offset = 42) {
    const h = Math.max(0, elevation(d / length));
    const m = terrace(d, s * offset, 19.73, -s * (0.34 + rng() * 0.46), -10 + h * 0.6);
    if (!m) return;
    inns[stories - 2].push(m);
    traces.attach(b, m, s);
    b.part(m, 0x453469, 0, -12, 0, 12.43, 26, 9.36, false, cone);
    for (const side of sides) {
      b.part(m, ink, side * 12, -10.2, 9, 1.91, 20.53, 1.91);
      b.part(m, clay, side * 12, -10.2, 9.55, 1.72, 20.46, 1.19);
      for (const y of [-3, -9, -15]) b.part(m, yellow, side * 12, y, 9, 2.21, 0.71, 2.34, true);
      b.beam(m, [side * 12, -10.3, 8.86], [side * 3, -0.9, 8.86], 1.17, wood);
    }
    b.part(m, wood, 0, -4.11, 0, 25.3, 1.26, 19.77);
    b.part(m, ink, 0, -2.1, 0, 26.56, 0.87, 19.54);
    b.part(m, ink, 0, -0.51, 0, 28, 1.08, 20);
    b.part(m, clay, 0, 0, 0, 27.38, 0.37, 20.32);
  }
  for (const [d, s, n] of [
    [32, -1, 3],
    [49, 1, 2],
    [145, 1, 4],
    [175, -1, 2],
    [319, -1, 4],
    [401, 1, 3],
    [538, -1, 3],
    [649, 1, 4],
    [761, -1, 3],
    [823, 1, 4],
    [935, 1, 3],
    [983, -1, 2],
    [1097, 1, 4],
    [1185, -1, 3],
    [1279, 1, 2],
    [1345, -1, 4],
  ])
    inn(d, s, n);
  function kiln(d: number, s: number, height: number) {
    const m = terrace(d, s * 32, 13.64, -s * 0.42);
    if (!m) return;
    b.part(m, ink, 0, 3.76, 0, 15, 8.42, 14.4);
    b.part(m, vermilion, 0, 8.2, 0, 16.76, 1.59, 15.14);
    for (const j of [-1, 1]) {
      const h = height + j * 6,
        x = j * 4,
        z = j * 2;
      b.part(m, wood, x, h / 2, z, 3.73, h, 3.73, false, cone);
      b.part(m, clay, x, h * 0.61, z, 3.11, h * 0.65, 3.12, false, drum);
      for (let i = 0; i < 5; i++) {
        const r = 3.72 - i * 0.126;
        b.part(m, i % 2 ? paper : vermilion, x, h - 2.5 - i * 5, z, r, 1.26, r, false, drum);
        b.part(m, ink, x, h - 3.26 - i * 5, z, r, 0.47, r, false, drum);
      }
      b.part(m, ink, x, h, z, 3.72, 1.53, 3.72, false, drum);
      b.part(m, yellow, x, h + 0.86, z, 3.97, 0.58, 3.97, true, drum);
      b.part(m, ink, x, h + 1.15, z, 3.38, 0.27, 3.38, true, drum);
      steamVents.push(pt(m, x, h + 1.22, z));
    }
  }
  for (const [d, s, h] of [
    [3, 1, 31],
    [118, -1, 38],
    [263, -1, 46],
    [375, -1, 33],
    [490, 1, 48],
    [604, 1, 47],
    [712, -1, 31],
    [885, -1, 56],
    [1026, 1, 39],
    [1160, 1, 48],
    [1290, -1, 36],
  ])
    kiln(d, s, h);
  const falls = new Kit();
  function tub(d: number, s: number, high: boolean) {
    const m = terrace(d, s * 34, 16.01, -s * 0.69);
    if (!m) return;
    const h = high ? 28 : 17;
    b.part(m, indigo, 0, h / 2 - 2, 0, 13.21, h + 2, 12.51, false, cone);
    b.part(m, wood, 0, h - 2, 0, 11.9, 8.2, 11.9, false, drum);
    for (let i = 0; i < 24; i++) {
      const p = local(m, 0, 0, 0, (tau * i) / 24);
      b.part(p, i % 2 ? saffron : 0xd85b2d, 0, h - 2, 11.89, 2.91, 8.61, 0.63);
    }
    for (const j of sides) {
      b.part(m, ink, 0, h - 2 + 2.96 * j, 0, 12.68, 0.91, 12.68, false, drum);
      b.part(m, yellow, 0, h - 2.27 + 2.96 * j, 0, 12.76, 0.23, 12.76, true, drum);
    }
    b.part(m, 0x26ceb9, 0, h + 2.41, 0, 11.94, 0.26, 11.94, true, drum);
    b.part(m, 0xb8fff5, 0, h + 2.57, 8.21, 7.71, 0.28, 10.64, true);
    falls.part(m, 0x22ccc6, 0, h / 2 + 1.1, 13.09, 7.48, h + 2.82, 1.13, true);
    for (const a of sides) {
      b.part(m, 0xe5ffef, a * 3.46, h * 0.5 + 1.36, 13.62, 0.6, h + 2.3, 0.49, true);
      b.part(m, paper, a * 2.62, 0.67, 13.53, 2.12, 1.57, 2.09, true, cone);
    }
    steamVents.push(pt(m, -2, h + 2.68, -3.54));
  }
  for (const [d, s] of [
    [197, 1],
    [231, -1],
    [278, 1],
    [347, 1],
    [470, -1],
    [565, 1],
    [667, -1],
    [796, 1],
    [911, 1],
    [1041, -1],
    [1100, -1],
    [1212, 1],
    [1322, 1],
  ])
    tub(d, s, d > 750 && d < 1220);
  for (let d = 0; d < length; d += 39)
    for (const s of sides) {
      if (rng() < 0.67) continue;
      inn(d, s, rng() > 0.7 ? 3 : 2, 70 + rng() * 45);
    }
  const headlands = new Kit();
  // Broken spines bend away from one another. The four terraces of each
  // spire follow the folds in the ridge rather than forming parallel drums.
  const pineCap = new T.DodecahedronGeometry(1, 0);
  function pine(b: Kit, m: T.Matrix4, s: number, leaf: number) {
    const stem = m.clone().scale(v(s, s, s));
    b.beam(stem, [0, -2, 0], [0.7, 4, 0], 0.79, ink);
    b.beam(stem, [0.7, 4, 0], [-0.6, 6.4, 0], 0.62, ink);
    b.beam(stem, [-0.6, 6.4, 0], [0.29, 9.6, 0], 0.51, ink);
    for (let j = 0; j < 3; j++) {
      const x = j === 0 ? -3.5 : j === 1 ? 2.34 : 0.74,
        y = 4.95 + j * 2.28;
      b.beam(stem, [0, y - 1.71, 0], [x, y, 0], 0.41, ink);
      b.part(stem, ink, x, y, 0, 4.62 - j * 0.6, 1.54, 2.94, false, pineCap);
      b.part(stem, leaf, x, y + 0.58, 0, 4.42 - j * 0.6, 1.33, 2.68, true, pineCap);
    }
  }
  const prairie = mulberry32(121);
  for (let d = 0; d < length; d += 21) {
    for (const s of sides) {
      if (prairie() < 0.51) continue;
      const m = terrace(d, s * (30 + prairie() * 29), 12.3, -s * 0.37);
      if (!m) continue;
      const h = 13 + Math.max(0, elevation(d / length)) + prairie() * 6;
      b.part(m, 0x393458, 0, h * 0.48, 0, 11, h * 1.17, 8.94, false, cone);
      b.part(m, 0x4c5663, 0, h, 0, 8.5, 4, 7.74, false, pineCap);
      pine(b, local(m, 0, h + 2, 0), 1.13, prairie() > 0.46 ? 0xc5372d : 0x095d62);
      pine(b, local(m, -4, h + 1, -4, 0.78), 0.72, 0xeb651b);
    }
  }
  const faults = [1, 0.76, 0.48, 0.16];
  for (let j = 0; j < 96; j++) {
    const x = 1100 * rng() - 557,
      z = rng() * 913 - 293,
      r = 29 + rng() * 73;
    const p = v(x, -16, z);
    if (!clear(p, r + 36)) continue;
    const height = 23 + rng() * 84;
    const m = pose(x, -16, z, rng() * tau);
    const xTop = (rng() - 0.5) * r * 0.92;
    const edges = 8;
    const seam = Array.from({ length: edges }, () => 0.57 + 0.44 * rng());
    const positions: number[] = [],
      index: number[] = [];
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < edges; k++) {
        const a = (k * tau) / edges,
          radius = r * faults[i] * seam[k] * (1 + 0.23 * rng()),
          offset = i / 3;
        const lift = height * ([-0.09, 0.36, 0.81, 1][i] - (i === 3 ? 0.048 : 0.23) * rng());
        positions.push(radius * Math.sin(a) + xTop * offset, lift, radius * Math.cos(a) * 0.64);
        if (i) {
          const n = i * edges + k,
            next = i * edges + ((k + 1) % edges);
          index.push(n - edges, next - edges, n, n, next - edges, next);
        }
      }
    for (let i = 2; i < edges; i++) index.push(24, 24 + i - 1, 24 + i);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setIndex(index);
    const rock = g.toNonIndexed();
    rock.computeVertexNormals();
    headlands.append(rock, m, new T.Color(0x362656));
    // Sparse inky incisions follow the faces rather than being tiled in screen space.
    const at = (i: number) => positions.slice(i * 3, i * 3 + 3);
    for (let k = 0; k < 8; k += 2) {
      const p = at(24 + k),
        q = at(16 + k),
        r = at(8 + k);
      headlands.beam(m, p, q, 0.76, 0xfd8663, true);
      headlands.beam(m, q, r, 0.92, 0x150e35, true);
    }
    if (j % 4 === 0) continue;
    pine(headlands, local(m, xTop, height - 2, 0), 1.41, 0x1a5260);
    if (j % 2 === 0) pine(headlands, local(m, xTop + 3, height - 5, 2, 1.17), 0.81, 0xa32829);
  }
  const relief = new T.Mesh(
    headlands.finish(),
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  );
  relief.name = "Cedar ridges";
  // Hold a cool violet shape in the distance even when lower terraces fade
  // fully into the valley fog. The ridge is a single low-poly panorama.
  relief.material.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <color_vertex>",
      `
     #include <color_vertex>
     if(dot(normal,normal)>.01){
        float face=dot(normal,vec3(.6,.43,-.67));
        if(face>.46)vColor=vec3(.59,.10,.17);
        else if(face>.08)vColor=vec3(.21,.063,.18);
        else if(face<-.3)vColor*=.61;
     }`,
    );
    p.fragmentShader = p.fragmentShader.replace(
      "#include <fog_fragment>",
      `
      #ifdef USE_FOG
       gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.55*smoothstep(130.,492.,vFogDepth));
      #endif`,
    );
  };
  relief.geometry.setDrawRange(0, relief.geometry.index!.count);
  scene.add(relief);
  const mesh = new T.Mesh(b.finish(), mat);
  mesh.name = "Vermilion valley";
  scene.add(mesh);
  traces.install(scene);
  installDistrict(
    scene,
    mat,
    inns.map((poses, i) => ({
      name: "Tiled inn " + i,
      poses,
      geometry: bathhouse(i + 2),
      far: bathhouse(i + 2, true),
    })),
  );
  const vapor = steam(scene, steamVents);
  const ferry = cableFleet(scene, cablePoses, mat);
  const waterMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  waterMat.onBeforeCompile = (p) => {
    p.uniforms.flow = vapor;
    p.vertexShader =
      "varying vec2 pFlow;\n" +
      p.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n pFlow=vec2(position.x+position.z,position.y);",
      );
    p.fragmentShader =
      "uniform float flow;varying vec2 pFlow;\n" +
      p.fragmentShader.replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    float x=floor(pFlow.x*3.);
    float u=fract(pFlow.y*.14+flow*1.6+sin(x*6.7));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.98,.92),step(.82,u));`,
      );
  };
  const flume = new T.Mesh(falls.finish(), waterMat);
  flume.name = "Spillways";
  scene.add(flume);
  let t = 0;
  const tick = (dt: number, _p: T.Vector3, _seconds?: number, _lap?: number) => {
    t += dt;
    sky(t);
    vapor.value = t;
    ferry(t);
  };
  tick(0, points[0]);
  return tick;
}
