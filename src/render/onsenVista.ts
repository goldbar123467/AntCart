import * as T from "three";
import { mulberry32 } from "../game/random";

function mountainPrint() {
  const el = document.createElement("canvas");
  el.width = 3072;
  el.height = 1536;
  const c = el.getContext("2d")!;
  c.scale(1.5, 1.5);
  const rand = mulberry32(717);
  const sunset = c.createLinearGradient(0, 206, 0, 540);
  sunset.addColorStop(0, "#421963");
  sunset.addColorStop(0.45, "#ba4570");
  sunset.addColorStop(0.68, "#fa7153");
  sunset.addColorStop(0.84, "#ffb451");
  sunset.addColorStop(1, "#fff1a0");
  c.fillStyle = sunset;
  c.fillRect(0, 0, 2048, 1024);
  function arc(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    c.fill();
  }
  function sash(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
    arc(x, y + h * 0.5, h * 0.5, h * 0.5, color);
    arc(x + w, y + h * 0.5, h * 0.5, h * 0.5, color);
  }
  for (let i = 7; i >= 0; i--) arc(978, 451, 63 + i * 4, 63 + i * 4, i ? "#ffeb5a39" : "#fff9bd");
  for (let i = 0; i < 95; i++) {
    const x = rand() * 2048,
      y = rand() * 148 + 326;
    arc(x, y, 16 + rand() * 88, 0.26 + rand() * 0.62, "#ffebb2aa");
  }
  // Long cloud ribbons end in a stepped curl like a carved printing block.
  for (let i = 0; i < 15; i++) {
    const x = 135 * i + rand() * 48,
      y = 348 + rand() * 102;
    const s = 0.55 + rand() * 0.54,
      w = 61 + rand() * 105;
    for (const n of [-2048, 0, 2048]) {
      c.save();
      c.translate(x + n, y);
      c.scale(s, s);
      for (const [lift, col] of [
        [2, "#ee7158"],
        [0, "#fff0a9"],
      ] as const) {
        sash(-32, lift, w, 6, col);
        sash(0, -5 + lift, w * 0.42, 7.5, col);
        sash(w * 0.21, -11 + lift, w * 0.36, 6.4, col);
        sash(16, 9 + lift, w * 0.91, 3.4, col);
      }
      c.restore();
    }
  }
  function shape(color: string, points: number[][]) {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fill();
  }
  // Two dominant snow caps. Broken shoulders and foothills interrupt their silhouettes.
  const mountainRand = mulberry32(465);
  for (let i = 0; i < 21; i++) {
    const x = i * 101 + mountainRand() * 85,
      y = 446 + mountainRand() * 51;
    const w = 111 + mountainRand() * 55;
    const h = 522 - y;
    const ridge = Array.from({ length: 29 }, (_, k) => {
      const t = k / 14 - 1;
      return [w * t, h * (Math.abs(t) * 0.8 + 0.13 * mountainRand() - 0.09 * Math.cos(t * 12))];
    });
    for (const n of [-2048, 0, 2048]) {
      c.save();
      c.translate(x + n, y);
      shape(i % 2 ? "#ae5f7a" : "#cf6877", [[-w, 100], ...ridge, [w, 100]]);
      for (let j = 2; j < 26; j += 2)
        shape(j % 3 ? "#82417263" : "#ffb35e99", [ridge[j], ridge[j + 1], [ridge[j][0] - 25, 98]]);
      c.restore();
    }
  }
  for (const [x, y, w] of [
    [245, 402, 272],
    [1094, 411, 209],
  ]) {
    for (const n of [-2048, 0, 2048]) {
      c.save();
      c.translate(x + n, y);
      const h = 534 - y;
      shape("#804479", [
        [-w, h],
        [-0.42 * w, 0.56 * h],
        [-0.08 * w, 0],
        [0.079 * w, 0],
        [0.39 * w, 0.51 * h],
        [w, h],
      ]);
      shape("#ca5361", [
        [-0.1 * w, 0.04 * h],
        [-0.42 * w, 0.56 * h],
        [-w, h],
        [-0.11 * w, 0.72 * h],
        [0.05 * w, 0.04 * h],
      ]);
      shape("#ffb666", [
        [-0.33 * w, 0.41 * h],
        [-0.08 * w, 0],
        [0.079 * w, 0],
        [0.28 * w, 0.34 * h],
        [0.094 * w, 0.2 * h],
        [0.14 * w, 0.48 * h],
        [0.012 * w, 0.21 * h],
        [-0.14 * w, 0.49 * h],
        [-0.096 * w, 0.21 * h],
      ]);
      shape("#fff2ae", [
        [-0.15 * w, 0.12 * h],
        [-0.08 * w, 0],
        [0.079 * w, 0],
        [0.12 * w, 0.075 * h],
        [0, 0.05 * h],
        [-0.028 * w, 0.17 * h],
        [-0.048 * w, 0.08 * h],
      ]);
      for (let i = 0; i < 18; i++) {
        const u = (i + 0.3) / 18 - 0.5;
        shape(i % 2 ? "#54285875" : "#ff79484a", [
          [u * w * 0.4, h * 0.26],
          [u * w * 1.46, h * 0.86],
          [u * w * 0.4 + 1.88, h * 0.33],
        ]);
      }
      c.restore();
    }
  }
  for (let j = 0; j < 118; j++) {
    const x = rand() * 2048,
      y = 422 + rand() * 70;
    arc(x, y, rand() * 46 + 8, 0.32 + rand() * 0.78, "#ffb562bb");
  }
  for (let j = 0; j < 122; j++) {
    const x = rand() * 2048,
      y = 477 + rand() * 60;
    arc(x, y, rand() * 109, rand() * 1.45 + 0.5, "#ffbc8b93");
  }
  c.fillStyle = "#c16a8c";
  c.fillRect(0, 517, 2048, 530);
  const map = new T.CanvasTexture(el);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  return map;
}

export function onsenVista(scene: T.Scene) {
  scene.fog = new T.Fog(0xf29b83, 58, 365);
  scene.background = new T.Color(0xf29b83);
  const sky = new T.Mesh(
    new T.SphereGeometry(370, 60, 26),
    new T.MeshBasicMaterial({
      map: mountainPrint(),
      depthWrite: false,
      side: T.BackSide,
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
  sky.name = "Saffron pass";
  sky.frustumCulled = false;
  sky.renderOrder = -8;
  sky.geometry.setDrawRange(0, sky.geometry.index!.count);
  scene.add(sky);

  // Woodblock combs travel across the surface in three fixed inks.
  const time = { value: 0 };
  const mat = new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;
    uniform float time;
    void main(){
      vec2 q=vec2(.11*p.x+.035*p.z,.23*p.z-.04*p.x);
      float dist=length(cameraPosition-p);
      float a=q.y+1.12*sin(q.x+time*.55)+.52*cos(.57*q.y-.09*p.x+time);
      float b=sin(a)+.91*cos(1.61*q.x+.62*a-time*.75);
      vec3 ink=mix(vec3(.012,.082,.19),vec3(.009,.31,.39),step(-1.,b));
      ink=mix(ink,vec3(.008,.58,.52),step(.22,b));
      ink=mix(ink,vec3(.28,.92,.78),step(.98,b));
      float foam=step(1.16,b)*step(.46,sin(a*9.+time));
      float sheen=step(.91,cos(a*5.4-.78*time))*step(.4,cos(q.x+2.*time));
      ink=mix(ink,vec3(1.,.91,.55),max(foam,sheen*.68)*(1.-smoothstep(96.,201.,dist)));
      gl_FragColor=vec4(mix(ink,vec3(.65,.19,.21),smoothstep(155.,412.,dist)),1.);
      #include <colorspace_fragment>
    }`,
  });
  const river = new T.Mesh(new T.PlaneGeometry(1480, 1480).rotateX(-Math.PI / 2).translate(0, -16, 117), mat);
  river.name = "Iron spring";
  scene.add(river);
  return (seconds: number) => (time.value = seconds);
}
