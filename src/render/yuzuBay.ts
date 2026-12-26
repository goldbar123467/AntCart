import * as T from "three";
import { mulberry32 } from "../game/random";

function skyPrint() {
  const el = document.createElement("canvas");
  el.width = 2048;
  el.height = 1024;
  const c = el.getContext("2d")!;
  const blue = c.createLinearGradient(0, 250, 0, 526);
  blue.addColorStop(0, "#0577c6");
  blue.addColorStop(0.57, "#22c2f3");
  blue.addColorStop(1, "#c6f8ec");
  c.fillStyle = blue;
  c.fillRect(0, 0, 2048, 1024);
  const random = mulberry32(671);
  function ellipse(x: number, y: number, w: number, h: number, col: string) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 112; i++) {
    const x = random() * 2048,
      y = 330 + random() * 168;
    ellipse(x, y, 8 + random() * 98, 0.45 + random() * 1.3, "#d3fffaac");
  }
  for (let n = 0; n < 23; n++) {
    const x = n * 91 + random() * 71,
      y = 431 + random() * 65,
      r = 18 + random() * 55;
    const lobes = Array.from({ length: 13 }, () => ({ u: random() * 2 - 1, v: random() * 0.35 + 0.16 }));
    for (const shift of [-2048, 0, 2048]) {
      for (const [lift, col] of [
        [0.03, "#8cdefc"],
        [-0.14, "#fbfff2"],
      ] as const) {
        for (const { u, v } of lobes) {
          const size = (1 - 0.74 * Math.abs(u)) * v * r;
          ellipse(x + shift + u * r * 1.24, y + lift * r - size, size * 1.34, size * 1.28, col);
        }
        ellipse(x + shift, y + r * lift, r * 1.81, r * 0.076, col);
      }
      for (let j = 0; j < 3; j++)
        ellipse(x + shift - r * 0.83, y + r * (0.16 + j * 0.105), r * (0.95 - 0.18 * j), 0.91, "#f3fff7");
    }
  }
  const map = new T.CanvasTexture(el);
  map.wrapS = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function bay(scene: T.Scene) {
  scene.background = new T.Color(0xc6f8ec);
  scene.fog = new T.Fog(0xb5eff0, 88, 430);
  const sky = new T.Mesh(
    new T.SphereGeometry(320, 64, 30),
    new T.MeshBasicMaterial({
      map: skyPrint(),
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  sky.material.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <project_vertex>",
      "gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;",
    );
  };
  // A camera-relative sky cannot use static world-sector culling.
  sky.geometry.setDrawRange(0, sky.geometry.index!.count);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  sky.name = "Trade winds";
  scene.add(sky);

  const sea = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `varying vec3 world;
 void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float clock;varying vec3 world;
 void main(){
   vec2 p=world.xz;
   float d=length(cameraPosition-world);
   float z=.44*p.y+sin(.09*p.x+.5*clock)+clock;
   float a=sin(z)+.77*sin(.32*p.x+.25*z-.5*clock)+.37*sin(4.2*z+.7*p.x);
   float b=sin(.15*p.x+sin(z*.3))+.61*cos(z*.7+.28*clock);
   vec3 c=mix(vec3(.008,.30,.51),vec3(.006,.63,.66),step(-.37,b));
   c=mix(c,vec3(.09,.87,.77),step(1.12,b));
   float glints=1.-smoothstep(150.,300.,d);
   c=mix(c,vec3(.83,1.,.94),glints*step(1.71,a));
   c=mix(c,vec3(.52,.89,.9),smoothstep(150.,480.,d));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`,
  });
  const ocean = new T.Mesh(new T.PlaneGeometry(1480, 1480).rotateX(-Math.PI / 2).translate(0, -16, 0), sea);
  ocean.name = "Citrus Sound";
  scene.add(ocean);
  return (seconds: number) => {
    sea.uniforms.clock.value = seconds * 0.92;
  };
}
