import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mulberry32 } from "../game/random";
import { inkPaint, toonify } from "./toon";
import { elevation, bank, hazards, padDistances } from "./course";

const TAU = Math.PI * 2;
const ink = "#10102b";
const paper = "#fff8df";
const red = "#ff1965";
const mango = "#c1fc16";
const aqua = "#24ede8";

function art(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  draw(c);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function polygon(c: CanvasRenderingContext2D, color: string, ...xy: number[]) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fill();
}

// A wraparound print with three value planes. Far towers stay outline-free.

// Thin horizontal reflections are quantized by distance so they read as
// hand-painted strokes. Only the ripples move, the skyline stays stationary.
function dockWater() {
  return new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec3 world;
      void main() {
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 world;
      float hash(vec2 p){return fract(sin(dot(p,vec2(73.23,129.13)))*5912.15);}
      void main() {
        vec2 ray=world.xz-cameraPosition.xz;
        float dist=length(ray);
        float v=floor(dist*1.6+time);
        float x=atan(ray.x,ray.y)*40.+hash(vec2(12.,v))*.6;
        float r=hash(vec2(floor(x),v));
        vec3 blue=vec3(.047,.013,.102);
        vec3 lit=mix(vec3(.141,.032,.173),vec3(.622,.068,.198),step(.94,r));
        vec3 col=mix(blue,lit,step(.6,r));
        gl_FragColor=vec4(mix(col,vec3(.204,.039,.16),smoothstep(16.,130.,dist)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

function landmarks(scene: T.Scene, kit: T.Group, points: T.Vector3[], sunset: boolean, industrial: boolean) {
  const poses: T.Matrix4[] = [];
  if (!sunset && !industrial) {
    for (const t of [0.041, 0.052, 0.063, 0.38, 0.393, 0.406, 0.787, 0.801, 0.815, 0.893, 0.905, 0.917]) {
      const arch = frame(points, t);
      arch.rotation.x = 0;
      arch.updateMatrix();
      poses.push(arch.matrix);
    }
    return batch(scene, kit, "LanternGate", poses);
  }
  const kind = sunset ? "Crane" : "Stack";
  const count = sunset ? 9 : 12;
  for (let j = 0; j < count; j++) {
    for (let i = 0; i < (industrial ? 3 : 1); i++) {
      const t = ((j + 0.2) / count + i * 0.008) % 1;
      const s = j % 2 ? 1 : -1;
      const f = frame(points, t, s * (sunset ? 34 : 22 + 3 * i));
      if (points.some((p) => p.distanceTo(f.position) < (sunset ? 15 : 11))) continue;
      f.position.y = -0.416;
      f.rotation.set(0, f.rotation.y + (s > 0 ? Math.PI : 0) + (i - 1) * 0.23, 0);
      f.scale.setScalar(sunset ? 1.5 : 1.57 - 0.32 * i);
      f.updateMatrix();
      poses.push(f.matrix);
    }
  }
  return batch(scene, kit, kind, poses);
}

function sky(scene: T.Scene, sunset: boolean, industrial: boolean) {
  const rand = mulberry32(industrial ? 34 : 451);
  const night = industrial ? ["#050e25", "#064663", "#1fb598"] : ["#0e1034", "#323192", "#da56a4"];
  const tones = sunset ? ["#26134b", "#c1336f", "#ff9553"] : night;
  const texture = art(6144, 1536, (c) => {
    c.scale(1.5, 1.5);
    const sky = c.createLinearGradient(0, 345, 0, 950);
    sky.addColorStop(0, tones[0]);
    sky.addColorStop(0.59, tones[1]);
    sky.addColorStop(1, tones[2]);
    c.fillStyle = sky;
    c.fillRect(0, 0, 4096, 1024);
    for (let i = 0; i < 850; i++) {
      c.fillStyle = i % 3 ? "#eeeeff99" : "#ddccff55";
      const x = rand() * 4096,
        y = rand() * 818;
      c.fillRect(x, y, 1.3, 1.3);
      if (i % 31 === 0) {
        c.fillRect(x - 3, y + 0.4, 7, 0.6);
        c.fillRect(x + 0.2, y - 3, 0.6, 8);
      }
    }
    for (const cx of [704, 2752]) {
      const cy = 578,
        r = sunset ? 113 : 71;
      const glow = c.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 3);
      glow.addColorStop(0, sunset ? "#ffdc6699" : "#6db5ff99");
      glow.addColorStop(1, "#9978ff00");
      c.fillStyle = glow;
      c.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6);
      c.fillStyle = sunset ? "#fff08c" : "#d6f4ff";
      c.beginPath();
      c.arc(cx, cy, r, 0, TAU);
      c.fill();
      if (!sunset) {
        c.fillStyle = "#a6bdf7";
        c.beginPath();
        c.arc(cx + 20, cy + 22, 12, 0, TAU);
        c.arc(cx + 36, cy + 12, 6, 0, TAU);
        c.fill();
      }
    }
    // Slashed clouds in two paint values, with a hard lower highlight.
    for (let i = 0; i < 22; i++) {
      const x = rand() * 4096,
        y = 412 + rand() * 360,
        s = 0.58 + rand() * 1.15;
      for (const offset of [-4096, 0, 4096]) {
        c.save();
        c.translate(x + offset, y);
        c.scale(s, s);
        polygon(
          c,
          industrial ? "#143252" : "#262057",
          -55,
          4,
          61,
          -14,
          71,
          -9,
          92,
          -24,
          131,
          -17,
          140,
          -28,
          186,
          -23,
          224,
          -46,
          268,
          -54,
          277,
          -46,
          308,
          -47,
          390,
          -11,
          481,
          -6,
          295,
          6,
          331,
          9,
          127,
          16,
        );
        polygon(
          c,
          sunset ? "#fe8882" : industrial ? "#147caf" : "#6d5bce",
          -55,
          3,
          239,
          7,
          340,
          10,
          120,
          17,
          69,
          9,
          -81,
          13,
        );
        c.restore();
      }
    }
    for (let layer = 0; layer < 3; layer++) {
      const swatch = industrial
        ? ["#1a5983", "#163763", "#101c39"]
        : sunset
          ? ["#a64172", "#65285f", "#291b59"]
          : ["#593e99", "#282678", "#141642"];
      for (let i = 0; i < 4096; ) {
        const w = 23 + Math.floor(rand() * 66);
        const h = 38 + rand() ** 2 * 194 + layer * 7;
        const y = 862 + layer * 49 - h;
        for (const shift of [-4096, 0]) {
          const x = i + shift;
          c.fillStyle = swatch[layer];
          c.fillRect(x, y, w + 1, 1024 - y);
          c.fillRect(x + w * 0.17, y - 13, w * 0.43, 14);
          c.fillRect(x + w * 0.18, y - h * 0.22, 2, h * 0.22);
          c.fillStyle = "#fb4387";
          c.fillRect(x + w * 0.18, y - h * 0.22, 2, 3);
          c.fillStyle = "#05042755";
          c.fillRect(x + w * 0.71, y, w * 0.29, 1024 - y);
          c.fillStyle = industrial ? "#45f8d0" : "#f27cdf";
          if (i % 4 === 0) c.fillRect(x, y + 5, w * 0.7, 2);
          if (i % 7 === 0) c.fillRect(x + w * 0.72, y, 2, h);
          c.fillStyle = ["#6ccaff88", "#ff8bdaaa", "#7c71ffcc", "#ffdf7caa"][i % 4];
          const spacing = 6 + layer * 2;
          for (let j = 12; j < 1024 - y; j += spacing) {
            for (let px = 3; px < w - 5; px += spacing) {
              if (rand() > 0.67) c.fillRect(x + px, y + j, spacing * 0.69, 3);
            }
          }
        }
        i += w;
      }
    }
  });
  texture.wrapS = T.RepeatWrapping;
  const dome = new T.Mesh(
    new T.SphereGeometry(415, 64, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      toneMapped: false,
      uniforms: { paint: { value: texture } },
      vertexShader: `
      varying vec2 skyUv;
      void main(){
        skyUv = uv;
        gl_Position = projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);
      }`,
      fragmentShader: `
      uniform sampler2D paint;
      varying vec2 skyUv;
      void main(){
        gl_FragColor = texture2D(paint,vec2(skyUv.x,clamp((skyUv.y-.469)*2.94,0.,1.)));
        #include <colorspace_fragment>
      }`,
    }),
  );
  dome.renderOrder = -20;
  dome.frustumCulled = false;
  scene.add(dome);
  scene.fog = new T.Fog(sunset ? 0x9c3e75 : industrial ? 0x155578 : 0x393374, 17, 151);
  const water = sunset ? dockWater() : null;
  const lawn = new T.Mesh(new T.PlaneGeometry(1250, 1250), water ?? inkPaint(0x122146));
  lawn.receiveShadow = true;
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.32;
  scene.add(lawn);
  dome.rotation.y = industrial ? 2.5 : 0.09;
  return water;
}

/** Banked local frame. X points right, -Z points down the course. */
function frame(points: T.Vector3[], t: number, lane = 0, raised = true) {
  const n = points.length;
  const f = T.MathUtils.euclideanModulo(t, 1) * n;
  const i = Math.floor(f);
  const prev = points[(i + n - 1) % n],
    curr = points[i],
    next = points[(i + 1) % n];
  const tangent = next
    .clone()
    .sub(prev)
    .setY(0)
    .normalize()
    .lerp(points[(i + 2) % n].clone().sub(curr).setY(0).normalize(), f - i)
    .normalize();
  const pose = new T.Object3D();
  const slope = raised ? bank(t) : 0;
  pose.position.copy(curr).lerp(next, f - i);
  pose.position.x -= lane * tangent.z;
  pose.position.z += lane * tangent.x;
  pose.position.y = 0.055 + (raised ? elevation(t) + lane * Math.tan(slope) : 0);
  const pitch = raised ? Math.atan2(elevation(t + 1 / n) - elevation(t - 1 / n), prev.distanceTo(next)) : 0;
  pose.rotation.set(pitch, Math.atan2(-tangent.x, -tangent.z), slope, "YXZ");
  return pose;
}

function sign(w: number, h: number, map: T.Texture) {
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map,
      side: T.DoubleSide,
      toneMapped: false,
      alphaTest: 0.4,
    }),
  );
}

function gate(scene: T.Scene, points: T.Vector3[], width: number) {
  const host = frame(points, 0);
  const banner = art(1536, 280, (c) => {
    polygon(c, ink, 0, 10, 1536, 10, 1480, 250, 56, 250);
    polygon(c, aqua, 12, 20, 1524, 20, 1471, 238, 65, 238);
    polygon(c, ink, 351, 30, 1212, 30, 1167, 222, 303, 222);
    for (const x of [76, 1226]) {
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          c.fillStyle = (i + j) % 2 ? mango : ink;
          c.fillRect(x + i * 46, 35 + j * 46, 46, 46);
        }
    }
    c.textAlign = "center";
    c.font = "italic 1000 145px Arial Black, Arial";
    c.lineWidth = 3;
    c.fillStyle = c.strokeStyle = paper;
    c.fillText("ANTCARTS", 760, 180, 727);
    c.strokeText("ANTCARTS", 760, 180, 727);
    polygon(c, mango, 344, 207, 1135, 195, 1088, 213);
  });
  const front = sign(width + 3.4, 2.8, banner);
  front.position.y = 6.2;
  host.add(front);
  const back = front.clone();
  back.rotation.y = Math.PI;
  back.position.z = -0.041;
  (back.material as T.Material).side = T.FrontSide;
  host.add(back);
  for (const side of [-1, 1]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.28, 0.42, 7, 8), inkPaint(ink));
    post.position.set((width / 2 + 0.93) * side, 3.5, 0);
    post.castShadow = true;
    host.add(post);
    for (let n = 0; n < 4; n++) {
      const band = new T.Mesh(
        new T.CylinderGeometry(0.43, 0.45, 0.59, 8),
        new T.MeshBasicMaterial({ color: n % 2 ? ink : aqua, toneMapped: false }),
      );
      band.position.set(post.position.x, 0.35 + n * 0.61, 0);
      host.add(band);
    }
  }
  scene.add(host);
}

const propsURL = "/assets/props/grove.glb";
async function props() {
  const kit = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(propsURL)).scene;
  toonify(kit);
  kit.updateMatrixWorld();
  return kit;
}

function batch(scene: T.Scene, kit: T.Group, name: string, matrices: T.Matrix4[], outlined = true) {
  const root = kit.getObjectByName(name);
  const cull: ((player: T.Vector3) => void)[] = [];
  if (!root) throw Error("Missing garden asset " + name);
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return;
    const line = mesh.material.name.startsWith("Outline");
    if (line && !outlined) return;
    const all = new T.InstancedMesh(mesh.geometry, mesh.material, matrices.length);
    const m = new T.Matrix4();
    matrices.forEach((pose, i) => all.setMatrixAt(i, m.multiplyMatrices(pose, mesh.matrixWorld)));
    all.castShadow = outlined && !line && name !== "Crane";
    all.name = "Field." + name;
    if (name !== "Cone") {
      // Compact nearby instance transforms into the front of the GPU buffer.
      // Outline passes terminate earlier than the color pass.
      const limit = line ? 70 : 189;
      const transforms = matrices.map((p) => p.clone().multiply(mesh.matrixWorld));
      all.instanceMatrix.setUsage(T.DynamicDrawUsage);
      all.frustumCulled = false;
      cull.push((player) => {
        let count = 0;
        for (const transform of transforms) {
          const dx = transform.elements[12] - player.x,
            dz = transform.elements[14] - player.z;
          if (dx * dx + dz * dz < limit * limit) all.setMatrixAt(count++, transform);
        }
        all.count = count;
        all.instanceMatrix.needsUpdate = true;
      });
    }
    scene.add(all);
  });
  return cull;
}

export async function createCourseFurniture(
  scene: T.Scene,
  points: T.Vector3[],
  width: number,
  length: number,
  raised = true,
) {
  const kit = await props();
  gate(scene, points, width);
  const pad = art(512, 384, (c) => {
    c.fillStyle = ink;
    c.fillRect(0, 0, 512, 384);
    c.fillStyle = "#116de0";
    c.fillRect(8, 8, 496, 368);
    for (let i = 0; i < 3; i++) {
      const y = 15 + 109 * i;
      polygon(c, aqua, 18, y + 62, 256, y, 494, y + 62, 494, y + 138, 256, y + 76, 18, y + 138);
      polygon(c, paper, 25, y + 80, 256, y + 18, 487, y + 80, 487, y + 115, 256, y + 55, 25, y + 115);
    }
  });
  for (const d of padDistances(length)) {
    const root = frame(points, d / length, 0, raised);
    const face = sign(5.8, 4.6, pad);
    face.rotation.x = -Math.PI / 2;
    face.position.y = 0.066;
    root.add(face);
    scene.add(root);
  }
  batch(
    scene,
    kit,
    "Cone",
    hazards(length).map(({ distance, lane }) => {
      const pose = frame(points, distance / length, lane, raised);
      pose.updateMatrix();
      return pose.matrix;
    }),
  );
  return kit;
}

// Sloped verges stitch the banked tabletop to the lawn. The dark lip keeps
// the edge legible even on the shaded side of a climb.
function verges(scene: T.Scene, points: T.Vector3[], width: number, sunset: boolean) {
  const pos: number[] = [],
    colors: number[] = [],
    index: number[] = [];
  const steps = [-0.12, 0.21, 0.29, 0.78, 1.4, 3.2, 6.2, 8.15];
  const shades = sunset
    ? [0x19182e, 0x28224f, 0xf12084, 0xff7355, 0x42123a, 0x491847, 0x381239, 0x3c1555]
    : [0x19182e, 0x172148, 0x1143ae, 0x0e98ea, 0x1e163c, 0x201945, 0x153366, 0x19213e];
  for (const side of [-1, 1]) {
    for (let i = 0; i <= points.length; i++) {
      const root = frame(points, i / points.length, width * 0.5 * side);
      const base = root.position;
      const right = new T.Vector3(1, 0, 0).applyAxisAngle(new T.Vector3(0, 1, 0), root.rotation.y);
      for (let j = 0; j < steps.length; j++) {
        const p = base.clone().addScaledVector(right, side * steps[j]);
        p.y -= 0.048;
        if (j > 3) p.y = T.MathUtils.lerp(p.y, -0.42, ((j - 3) / 4) ** 1.7);
        pos.push(p.x, p.y, p.z);
        const color = new T.Color(shades[j]);
        colors.push(color.r, color.g, color.b);
        if (j && i) {
          const a = pos.length / 3 - 1,
            b = a - steps.length;
          index.push(a, b, a - 1, b, b - 1, a - 1);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const grass = inkPaint(0xffffff);
  grass.vertexColors = true;
  grass.side = T.DoubleSide;
  const bankMesh = new T.Mesh(geo, grass);
  bankMesh.receiveShadow = true;
  scene.add(bankMesh);
}

function roadside(scene: T.Scene, points: T.Vector3[], width: number, kit: T.Group) {
  const boards: T.Matrix4[] = [];
  const flags: T.Matrix4[] = [];
  const poles: T.Matrix4[] = [];
  const flag = art(144, 432, (c) => {
    polygon(c, ink, 0, 0, 144, 36, 144, 432, 0, 358);
    polygon(c, red, 7, 7, 137, 42, 137, 420, 7, 352);
    for (const y of [82, 171, 260])
      polygon(c, paper, 27, y + 81, 73, y + 36, 119, y + 81, 119, y + 44, 73, y, 27, y + 44);
  });
  function capture(o: T.Object3D, arr: T.Matrix4[]) {
    o.updateMatrix();
    arr.push(o.matrix.clone());
  }
  const n = points.length;
  for (let i = 0; i < n; i += 4) {
    const a = points[(i + n - 5) % n],
      b = points[i],
      c = points[(i + 5) % n];
    const turn = b.clone().sub(a).normalize().cross(c.clone().sub(b).normalize()).y;
    if (Math.abs(turn) > 0.19 && i > 9 && i < n - 9) {
      const side = Math.sign(turn);
      const o = frame(points, i / n, side * (width * 0.5 + 2.74));
      o.rotation.x = 0;
      o.rotation.z = 0;
      o.rotation.y -= side * 0.78;
      // Use the opposite face for left turns to keep transforms right-handed.
      if (side > 0) o.rotation.y += Math.PI;
      capture(o, boards);
    } else if (i % 20 === 0 || i === n - 8 || i === n - 16 || i === 8) {
      for (const side of [-1, 1]) {
        const o = frame(points, i / n, (width * 0.5 + 2.3) * side);
        o.rotation.x = o.rotation.z = 0;
        o.rotation.y -= side * 0.56;
        o.position.y += 1.83;
        capture(o, poles);
        o.translateX(side * 0.55);
        o.position.y += 0.39;
        capture(o, flags);
      }
    }
  }
  for (const [shape, poses] of [
    [sign(1.1, 3.04, flag), flags],
    [new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 3.95, 6), inkPaint(ink)), poles],
  ] as const) {
    const instances = new T.InstancedMesh(shape.geometry, shape.material, poses.length);
    poses.forEach((m, i) => instances.setMatrixAt(i, m));
    scene.add(instances);
  }
  return batch(scene, kit, "Guard", boards);
}

// Hollow steel pylons line the route. One batched shell per material,
// plus a transparent strip of light around the emissive tubes.
function pylons(scene: T.Scene, points: T.Vector3[], width: number, sunset: boolean, industrial: boolean) {
  const frameColor = 0x100d26;
  const tubeColor = industrial ? 0xc1fe19 : sunset ? 0xff547c : 0x1af6ff;
  const bars: T.Matrix4[] = [],
    braces: T.Matrix4[] = [],
    lights: T.Matrix4[] = [],
    beams: T.Matrix4[] = [];
  const up = new T.Vector3(0, 1, 0);
  function rod(root: T.Object3D, group: T.Matrix4[], a: number[], b: number[], radius: number) {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b);
    const delta = q.clone().sub(p);
    const bar = new T.Matrix4().compose(
      p.lerp(q, 0.5),
      new T.Quaternion().setFromUnitVectors(up, delta.clone().normalize()),
      new T.Vector3(radius, delta.length(), radius),
    );
    group.push(bar.premultiply(root.matrix));
  }
  const halo = art(256, 96, (c) => {
    for (const [w, color] of [
      [43, "#18d5ff0a"],
      [22, "#a5fffb26"],
      [11, "#b3ffff88"],
    ] as const) {
      c.shadowColor = color;
      c.shadowBlur = w;
      c.fillStyle = color;
      c.fillRect(58, 46, 140, 4);
    }
    c.fillStyle = "#feffff";
    c.fillRect(57, 46, 142, 4);
  });
  const locations: number[] = [0.936, 0.965, 0.015];
  for (let i = 1; i <= 26; i++) locations.push(i * 0.035);
  if (industrial) {
    for (let i = 0; i < 13; i++) locations.push(0.16 + i * 0.008, 0.682 + i * 0.008);
  }
  for (const [j, t] of locations.entries()) {
    const arch = industrial && j >= 29;
    const pair = arch || j <= 2 || j % 5 === 0;
    for (const s of [-1, 1]) {
      if (!pair && s !== (j % 2) * 2 - 1) continue;
      const f = frame(points, t, 0);
      f.rotation.x = 0;
      if (s === 1) f.rotation.y += Math.PI;
      f.rotation.z *= -s;
      f.updateMatrix();
      const x = -width / 2 - 1.62;
      rod(f, bars, [x, -0.55, 0], [x, 6, 0], arch ? 0.39 : 0.126);
      rod(f, braces, [x + 0.117, 0.24, 0], [x + 0.117, 2.1, 0], 0.045);
      rod(f, bars, [x, 5.9, 0], [x + 1.32, 7.4, 0], 0.16);
      rod(f, bars, [x + 1.23, 7.35, 0], [arch ? 0.16 : x + 4.8, 7.35, 0], 0.19);
      rod(f, lights, [x + 1.58, 7.185, 0], [arch ? 0.018 : x + 4.64, 7.185, 0], 0.072);
      beams.push(f.matrix.clone().multiply(new T.Matrix4().makeTranslation(x + 3.1, 7.195, 0)));
      if (arch) {
        rod(f, braces, [x + 0.388, 0.42, 0], [x + 0.388, 5.12, 0], 0.07);
        rod(f, bars, [x, 6.45, 0], [x, 6.45, 6.88], 0.24);
      }
    }
  }
  for (const [group, color] of [
    [bars, frameColor],
    [braces, industrial ? 0xff5138 : 0xf63382],
    [lights, tubeColor],
  ] as const) {
    const shaft = new T.InstancedMesh(
      new T.CylinderGeometry(1, 1, 1, 6),
      new T.MeshBasicMaterial({
        color,
        toneMapped: false,
      }),
      group.length,
    );
    group.forEach((m, i) => shaft.setMatrixAt(i, m));
    scene.add(shaft);
  }
  const lamps = new T.InstancedMesh(
    new T.PlaneGeometry(5.72, 2.16),
    new T.MeshBasicMaterial({
      map: halo,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      toneMapped: false,
      forceSinglePass: true,
    }),
    beams.length,
  );
  beams.forEach((m, i) => lamps.setMatrixAt(i, m));
  scene.add(lamps);
}

export async function createWorld(
  scene: T.Scene,
  points: T.Vector3[],
  width: number,
  seed: number,
  sunset: boolean,
) {
  const rand = mulberry32(seed + 18);
  const length =
    Math.round(points.reduce((sum, p, i) => sum + p.distanceTo(points[(i + 1) % points.length]), 0) / 10) *
    10;
  const kit = await createCourseFurniture(scene, points, width, length);
  const industrial = seed === 4 && !sunset;
  const water = sky(scene, sunset, industrial);
  const palette: Record<string, number> = {
    Chevron: 0xbffb11,
    Brick: industrial ? 0xec472e : 0x84255d,
    Lantern: 0xff2d58,
    Neon: industrial ? 0xc1fa22 : 0xffc656,
    Jade: 0x145789,
    Peridot: 0x1fcaaa,
    Fern: 0x12859a,
    Petal: sunset ? 0xff9356 : 0x32deea,
    PetalPink: 0xf02c88,
    Pollen: 0xf6ef3a,
    Honey: 0xe7238a,
    Ferrule: 0x2c88b5,
  };
  const changed = new Set<T.Material>();
  kit.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return;
    const mat = mesh.material;
    if (changed.has(mat) || !palette[mat.name]) return;
    changed.add(mat);
    mat.color.setHex(palette[mat.name]);
    if (mat.name === "Neon" || mat.name === "Lantern" || mat.name === "Chevron") {
      mat.emissive.copy(mat.color).multiplyScalar(0.63);
    } else if (mat.name.startsWith("Petal") || mat.name === "Pollen") {
      mat.emissive.copy(mat.color).multiplyScalar(0.15);
    }
  });
  verges(scene, points, width, sunset);
  const guards = roadside(scene, points, width, kit);
  pylons(scene, points, width, sunset, industrial);
  const plants = new Map<string, T.Matrix4[]>();
  function place(name: string, t: number, lane: number, scale: number, lean = 0, far = false) {
    const o = frame(points, t, lane);
    const clearance = width / 2 + Math.max(1, scale * (name === "Clover" ? 1.48 : 1));
    if (points.some((p) => (p.x - o.position.x) ** 2 + (p.z - o.position.z) ** 2 < clearance ** 2)) return;
    const distance = Math.abs(lane) - width / 2;
    o.position.y =
      T.MathUtils.lerp(o.position.y, -0.36, T.MathUtils.clamp((distance - 1.2) / 6.8, 0, 1)) - 0.09;
    o.scale.setScalar(scale);
    o.rotation.set(0, o.rotation.y - Math.sign(lane) * 0.81 + rand() * 0.92 - 0.46, lean, "YXZ");
    o.updateMatrix();
    const key = (far ? "far:" : "") + name;
    if (!plants.has(key)) plants.set(key, []);
    plants.get(key)!.push(o.matrix);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < points.length; i++) {
      const t = i / points.length;
      if (i % 2 === 0) place("Sprout", t, s * (7.7 + rand() * 1.7), 0.82 + rand() * 0.85);
      if (i % 5 === 0 && !sunset && (s < 0 || t < 0.92))
        place("Clover", t, s * (11 + rand() * 6), 0.98 + rand() * 1.5, 0, true);
      if (i % (industrial || sunset ? 23 : 12) === 0 && i > 0 && t < 0.913) {
        const r = rand();
        const species = r < 0.28 ? "Toadstool" : r < (sunset ? 0.75 : 0.54) ? "Cosmos" : "Daisy";
        place(species, t, s * (10 + rand() * (sunset ? 2 : 4)), 1.4 + rand() * 0.98, (rand() - 0.5) * 0.55);
      }
      if (i % 14 === 0 && !sunset && (s < 0 || t < 0.92))
        place("Sprout", t, s * (24 + rand() * 18), 5 + rand() * 6, 0, true);
      if (i % 16 === 0 && !sunset && (s < 0 || t < 0.92))
        place("Clover", t, s * (48 + rand() * 8), 3 + rand() * 4, 0, true);
      if (i % 50 === 0 && t < 0.865 && !industrial && !sunset)
        place("Daisy", t, s * (29 + rand() * 8), 2 + rand() * 1.6, (rand() - 0.5) * 0.46, true);
      if (i % 111 === 0 && t < 0.865 && !sunset) place("Pencil", t + 0.047, 21 * s, 1.64, 0.21 * s);
    }
  }
  if (!sunset) place("Pencil", 0.918, -25, 1.5, -0.22);
  place("Cosmos", 0.938, -13, 1.69, 0.19);
  const updates = Array.from(plants).flatMap(([key, poses]) =>
    batch(scene, kit, key.replace(/^far:/, ""), poses, !key.startsWith("far:")),
  );
  updates.push(...guards, ...landmarks(scene, kit, points, sunset, industrial));
  const last = new T.Vector3(Infinity, 0, 0);
  function refresh(player: T.Vector3) {
    if (last.distanceToSquared(player) < 9) return;
    last.copy(player);
    for (const update of updates) update(player);
  }
  refresh(points[0]);

  const moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (dt: number, player: T.Vector3) => {
    if (water && moving) water.uniforms.time.value += dt * 0.85;
    refresh(player);
  };
}
