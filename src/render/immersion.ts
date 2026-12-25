import * as T from "three";
import type { Traversal, SurfacePlan } from "../game/simulation/surfaces";
import { ease } from "../game/simulation/surfaces";
import type { Tier } from "./quality";

const vertexShader = `varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const bright = `
uniform sampler2D source;
uniform vec2 pixel;
varying vec2 coord;
vec3 extract(vec2 p){
 vec3 c=texture2D(source,p).rgb;
 float peak=max(c.r,max(c.g,c.b));
 return c*smoothstep(.60,.98,peak)*(.15+.85*(peak-min(c.r,min(c.g,c.b))));
}
void main(){
 vec2 d=pixel*1.1;
 gl_FragColor=vec4(.25*(extract(coord+d)+extract(coord-d)+extract(coord+vec2(d.x,-d.y))+extract(coord+vec2(-d.x,d.y))),1.);
}`;
// One composite pass. World position reconstructed from a single depth fetch
// keeps caustics anchored to the bank, with no transparent sheet per surface.
const composite = `
uniform sampler2D source,glow;
uniform highp sampler2D depthMap;
uniform highp mat4 inverseView;
uniform vec2 pixel;
uniform float wet,clock,boost,power,line;
varying vec2 coord;
void main(){
 vec2 p=coord;
 vec3 c=texture2D(source,p).rgb;
 vec2 blur=pixel*3.15;
 vec3 halo=texture2D(glow,p+blur).rgb+texture2D(glow,p-blur).rgb+
   texture2D(glow,p+vec2(blur.x,-blur.y)).rgb+texture2D(glow,p+vec2(-blur.x,blur.y)).rgb;
 c+=halo*power;
 if(wet>.001){
   highp float z=texture2D(depthMap,p).x;
   highp vec4 hit=inverseView*vec4(p*2.-1.,z*2.-1.,1.);
   highp vec3 w=hit.xyz/max(hit.w,.00001);
   float fade=(1.-smoothstep(26.,80.,1./max(hit.w,.00001)))*smoothstep(.1,1.65,line-w.y);
   if(fade>.01){
     vec2 q=w.xz*vec2(.67,.45);
     q+=.47*sin(q.yx*vec2(1.54,1.23)+clock*vec2(1.28,.98));
     float a=sin(q.x+.86*q.y+.68*clock)+.49*cos(q.y*2.-q.x*.74+clock)+.33*sin(1.65*q.y-.76*clock);
     float b=cos(1.31*q.x-q.y+clock*.76)+.66*sin(1.28*q.y+.95*q.x);
     float ink=min(abs(a),abs(b));
     c+=vec3(.015,.19,.36)*wet*fade*(1.-smoothstep(.02,.115,ink));
   }
   float spread=p.x+.36*p.y+.03*sin(clock*.51);
   float shaft=smoothstep(.65,.83,sin(32.*spread+.7*sin(4.*spread+clock)))*p.y*p.y;
   float edge=smoothstep(.2,.72,length(p-.5));
   c=mix(c,mix(vec3(.004,.014,.15),vec3(.0,.28,.49),p.y),(.16+.29*edge)*wet);
   c+=vec3(.02,.14,.19)*shaft*wet;
 }
 if(boost>0.){
    vec2 v=(p-vec2(.5,.53))*vec2(1.,1.09);
    float r=length(v);
    float u=atan(v.y,v.x)*24.;
    float cut=fract(floor(u)*.618+.3*floor(11.*clock));
    float streak=step(fract(u),.035+.11*cut)*smoothstep(.31+cut*.19,.59,r);
    c+=boost*streak*vec3(.34,.78,1.);
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
export function installImmersion(scene: T.Scene, plan: SurfacePlan, reduced: boolean) {
  const input = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const glow = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const uniforms = {
    source: { value: input.texture },
    glow: { value: glow.texture },
    depthMap: { value: input.depthTexture },
    wet: { value: 0 },
    boost: { value: 0 },
    clock: { value: 0 },
    line: { value: plan.water.surface },
    power: { value: 0.08 },
    pixel: { value: new T.Vector2() },
    inverseView: { value: new T.Matrix4() },
  };
  function shader(fragmentShader: string) {
    return new T.ShaderMaterial({
      precision: "mediump",
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms,
      vertexShader,
      fragmentShader,
    });
  }
  const brightPass = shader(bright),
    finish = shader(composite);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), brightPass);
  quad.frustumCulled = false;
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fog = scene.fog instanceof T.Fog ? scene.fog : null,
    original = fog?.clone(),
    blue = new T.Color(0x104366);
  function resize(w: number, h: number, tier: Tier) {
    input.setSize(w, h);
    glow.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
    uniforms.pixel.value.set(1 / w, 1 / h);
    uniforms.power.value = tier === "low" ? 0.057 : 0.08;
  }
  function update(s: Traversal, dt: number, time: number, boost: number) {
    const level = s.mode === "water" ? 0.42 + 0.58 * ease(0, 3, s.depth) : 0;
    const v = T.MathUtils.damp(uniforms.wet.value, level, 12, dt);
    uniforms.wet.value = v < 0.001 ? 0 : v;
    uniforms.clock.value = reduced ? 0 : time;
    uniforms.boost.value = reduced ? 0 : Math.min(1, boost * 3);
    if (fog && original) {
      fog.color.copy(original.color).lerp(blue, uniforms.wet.value);
      fog.near = T.MathUtils.lerp(original.near, 8, uniforms.wet.value);
      fog.far = T.MathUtils.lerp(original.far, 88, uniforms.wet.value);
    }
  }
  // The world is drawn into an offscreen target. Warming up the canvas
  // variants instead would compile a second set on the first race frame.
  async function prepare(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(input);
      await renderer.compileAsync(scene, camera);
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
  function render(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
    renderer.setRenderTarget(input);
    renderer.render(scene, camera);
    uniforms.inverseView.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    quad.material = brightPass;
    renderer.setRenderTarget(glow);
    renderer.render(quad, lens);
    quad.material = finish;
    renderer.setRenderTarget(null);
    renderer.render(quad, lens);
  }
  function dispose() {
    input.dispose();
    glow.dispose();
    brightPass.dispose();
    finish.dispose();
    quad.geometry.dispose();
  }
  return { resize, update, prepare, render, dispose };
}
