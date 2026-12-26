import { bathTiles } from "./onsenPrint";
import { slushTray } from "./icePrint";
import { dyeVat } from "./silkPrint";
import { coinPool } from "./poolPrint";
import * as T from "three";
import { trackId } from "./course";
import { mulberry32 } from "../game/random";

function paint(channel: string) {
  const el = document.createElement("canvas");
  el.width = 1024;
  el.height = 2048;
  const c = el.getContext("2d")!;
  const rand = mulberry32(725);
  const ramp = channel === "Launch",
    exit = channel === "Eject",
    high = channel === "Upper",
    steel = channel === "Escape";
  const light = exit || high ? "#ffe835" : steel ? "#fe8057" : "#28f6f9";
  c.fillStyle = steel ? "#673440" : high ? "#183361" : "#0d3550";
  c.fillRect(0, 0, 1024, 2048);
  const dx = steel ? 32 : 64,
    dy = steel ? 16 : ramp || exit ? 64 : 49;
  for (let x = 0; x < 1024; x += dx)
    for (let y = 0; y < 2048; y += dy) {
      c.fillStyle = steel ? (rand() > 0.36 ? "#553341" : "#774955") : rand() > 0.5 ? "#325779" : "#26486b";
      c.fillRect(x + 1, y + 1, dx - 3, dy - 3);
      if (steel) {
        c.fillStyle = "#1c1629";
        c.fillRect(x + 5, y + 5, dx - 10, dy - 10);
      }
      if (ramp || exit) {
        c.strokeStyle = "#59c9dc";
        c.strokeRect(x, y, dx, dy);
      }
    }
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(1024, 0);
      c.scale(-1, 1);
    }
    c.fillStyle = "#191633";
    c.fillRect(0, 0, 63, 2048);
    c.fillStyle = light;
    c.fillRect(24, 0, 16, 2048);
    for (let y = 0; y < 2048; y += 64) {
      c.fillStyle = light;
      c.fillRect(55, y, 24, 46);
      c.fillStyle = "#122337";
      c.fillRect(22, y, 21, 7);
      if (!ramp && !exit) {
        c.fillStyle = "#b0ccde";
        c.fillRect(293, y, 5, 33);
      }
    }
    c.restore();
  }
  if (ramp || exit || high) {
    const stride = high ? 114 : 128;
    for (let y = -56; y <= 2104; y += stride) {
      c.beginPath();
      c.moveTo(102, y);
      c.lineTo(512, y + 64);
      c.lineTo(922, y);
      c.lineJoin = "bevel";
      c.strokeStyle = "#060f24";
      c.lineWidth = 42;
      c.stroke();
      c.strokeStyle = light;
      c.lineWidth = 26;
      c.stroke();
    }
  } else {
    c.fillStyle = light;
    for (let y = 0; y < 2048; y += 64) {
      c.fillRect(504, y, 16, 41);
    }
    for (let j = 0; j < 420; j++) {
      c.fillStyle = "#82d4eb30";
      c.fillRect(rand() * 1024, rand() * 2048, rand() * 46, rand() * 2.6);
    }
  }
  if (trackId === "onsen" && channel === "Tiles") bathTiles(c);
  if (trackId === "ice" && channel === "Tiles") slushTray(c);
  if (trackId === "loom" && channel === "Tiles") dyeVat(c);
  if (trackId === "tilt" && channel === "Tiles") coinPool(c);
  if (trackId === "press" && channel === "Tiles") {
    // A calibration chart submerged in the turquoise roller bath.
    c.fillStyle = "#283965";
    c.fillRect(0, 0, 1024, 2048);
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 8; i++) {
        const edge = Math.min(i, 7 - i);
        const bright = ["#07dfff", "#fe4883", "#ffff4c", "#271f49"][j % 4];
        c.fillStyle = !edge ? bright : edge === 1 ? "#3c8c93" : (i + j) % 2 ? "#38788c" : "#285c7b";
        c.fillRect(128 * i + 2, 128 * j + 2, 124, 124);
        if (edge === 1 && j % 2 === 0) {
          c.fillStyle = "#d4ffff";
          c.fillRect(i * 128 + 28, j * 128 + 60, 72, 8);
          c.fillRect(i * 128 + 60, j * 128 + 28, 8, 72);
        }
      }
    }
  }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  map.wrapT = T.RepeatWrapping;
  return map;
}

const waterVertex = `
 varying vec3 p;varying vec2 tex;
 void main(){
 p=(modelMatrix*vec4(position,1.)).xyz;tex=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
function waterMaterial(mesh: T.Mesh, glass: boolean) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      refractScene: { value: false },
      sceneColor: { value: null as T.FramebufferTexture | null },
      size: { value: new T.Vector2(1, 1) },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: waterVertex,
    fragmentShader: `
   uniform float time;
   uniform bool refractScene; uniform sampler2D sceneColor;uniform vec2 size;
   varying vec3 p;varying vec2 tex;
   void main(){
    float line=sin(p.x*.77+time*.96+p.z*.44)+sin(p.z*1.64-time*.79)+cos(p.x*.84+p.z*1.24+time*.52);
    float band=step(1.83,line);
    float d=distance(p,cameraPosition);
    float alpha=(1.-smoothstep(38.,132.,d))*smoothstep(.36,2.8,d);
    ${
      glass
        ? `
     if(!refractScene){
       float wave=step(.92,fract(.27*p.y+.08*line-time*.35));
       gl_FragColor=vec4(.07,.62,.84,alpha*(.13+.14*wave+.12*band));
       return;
     }
     vec2 st=gl_FragCoord.xy/size;
     vec2 off=vec2(sin(p.y*1.48+time+sin(p.z)),cos(p.x*.6+time*.84+line))*.010;
     vec3 refraction=texture2D(sceneColor,clamp(st+off,vec2(.001),vec2(.999))).rgb;
     float seam=step(.963,fract(tex.y*9.+tex.x*9.));
     gl_FragColor=vec4(refraction*vec3(.78,.93,1.)+vec3(.02,.107,.158)+seam*.132,alpha*.84);
    `
        : `
     float rim=1.-abs(dot(normalize(cameraPosition-p),vec3(0.,1.,0.)));
     vec3 c=mix(vec3(.03,.49,.65),vec3(.56,.99,1.),band);
     gl_FragColor=vec4(c,alpha*(.092+rim*.19+band*.16));
    `
    }
   }`,
  });
  mat.forceSinglePass = true;
  mesh.onBeforeRender = (renderer) => {
    const u = mat.uniforms;
    u.time.value = performance.now() * 0.001;
    if (!glass) return;
    u.refractScene.value = renderer.shadowMap.enabled;
    if (!u.refractScene.value) {
      if (u.sceneColor.value) {
        u.sceneColor.value.dispose();
        u.sceneColor.value = null;
      }
      return;
    }
    const target = renderer.getRenderTarget();
    const size = target
      ? u.size.value.set(target.width, target.height)
      : renderer.getDrawingBufferSize(u.size.value);
    let tex = u.sceneColor.value as T.FramebufferTexture | null;
    const colorSpace = target?.texture.colorSpace ?? T.NoColorSpace;
    if (!tex || tex.image.width !== size.x || tex.image.height !== size.y || tex.colorSpace !== colorSpace) {
      tex?.dispose();
      tex = new T.FramebufferTexture(size.x, size.y);
      tex.colorSpace = colorSpace;
      u.sceneColor.value = tex;
    }
    renderer.copyFramebufferToTexture(tex);
  };
  return mat;
}

export function specialMaterial(id: string, mesh: T.Mesh) {
  if (id === "Waterline" || id === "Tank") return waterMaterial(mesh, id === "Tank");
  if (["Launch", "Upper", "Tiles", "Escape", "Eject"].includes(id)) {
    mesh.receiveShadow = true;
    return new T.MeshBasicMaterial({ map: paint(id), side: T.DoubleSide, toneMapped: false });
  }
  return null;
}

/** Thin overhead pennant marking the wing deployment gate. */
export function sail() {
  const el = document.createElement("canvas");
  el.width = 1536;
  el.height = 256;
  const c = el.getContext("2d")!;
  c.fillStyle = "#0c122d";
  c.fillRect(0, 0, 1536, 256);
  c.fillStyle = "#34ffee";
  c.fillRect(0, 0, 1536, 14);
  c.fillRect(0, 242, 1536, 14);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s === -1 ? 398 : 1138, 0);
    c.scale(s, 1);
    for (let i = 0; i < 3; i++) {
      const x = i * 32,
        y = 51 + i * 54;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(298 - x, y);
      c.lineTo(234 - x, y + 41);
      c.lineTo(31, y + 41);
      c.fill();
    }
    c.restore();
  }
  c.fillStyle = "#fffcec";
  c.font = 'italic 900 181px "Barlow Condensed", sans-serif';
  c.textAlign = "center";
  c.fillText(
    trackId === "tilt" ? "PLUNGER" : trackId === "loom" ? "↑ SILK RAID" : trackId === "ice" ? "SHAVE OFF" : trackId === "press"
      ? "PAGE FLIP"
      : trackId === "onsen"
        ? "KITE RISE"
        : trackId === "yuzu"
          ? "JUICE LIFT"
          : trackId === "metro"
            ? "VENT LAUNCH"
            : trackId === "roof"
              ? "SKY GLIDE"
              : "WING OUT",
    768,
    190,
    676,
  );
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
