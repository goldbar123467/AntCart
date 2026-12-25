import * as T from "three";
import type { Traversal, SurfacePlan } from "../game/simulation/surfaces";
import { ease } from "../game/simulation/surfaces";

// Project moving ink ribbons in world coordinates onto the actual road triangles.
// This preserves banks, submerged tiles and shadow silhouettes without a second
// copy of the surface fighting the depth buffer.
const ribbons = /* glsl */ `
  vec2 tide = vFlood.xz * vec2(.67,.45);
  tide += .47 * sin(tide.yx * vec2(1.54,1.23) + uPhase * vec2(1.28,.98));
  float f = sin(tide.x + .86*tide.y + .68*uPhase)
        + .49*cos(tide.y*2.-tide.x*.74 + uPhase)
        + .33*sin(1.65*tide.y - .76*uPhase);
  float g = cos(1.31*tide.x - tide.y + uPhase*.76)+.66*sin(1.28*tide.y+.95*tide.x);
  float stripe = min(abs(f),abs(g));
  float flash = (1.-smoothstep(.018,.075,stripe))*.28 + (1.-smoothstep(.05,.25,stripe))*.087;
  float submerged = uFlood * smoothstep(0.,1.65,uLine-vFlood.y);
  gl_FragColor.rgb += vec3(.04,.74,.97) * flash * submerged;
`;

export function installImmersion(scene: T.Scene, road: T.Group, plan: SurfacePlan, reduced: boolean) {
  const clock = { value: 0 },
    wet = { value: 0 },
    line = { value: plan.water.surface };
  const seen = new Set<T.Material>();
  road.traverse((node) => {
    if (!(node instanceof T.Mesh) || !node.visible) return;
    const channel = String(node.userData.channel ?? node.name);
    if (!/asphalt|tile|road|submerged|tank|platform|glass|curb|pool|floor|ceramic|lane/i.test(channel))
      return;
    for (const mat of (Array.isArray(node.material) ? node.material : [node.material]) as T.Material[]) {
      if (seen.has(mat)) continue;
      seen.add(mat);
      const before = mat.onBeforeCompile.bind(mat);
      const key = mat.customProgramCacheKey();
      mat.customProgramCacheKey = () => key + "-flood-1";
      mat.onBeforeCompile = (program, renderer) => {
        before(program, renderer);
        Object.assign(program.uniforms, { uPhase: clock, uFlood: wet, uLine: line });
        program.vertexShader =
          "varying vec3 vFlood;\n" +
          program.vertexShader.replace(
            "#include <project_vertex>",
            "#include <project_vertex>\n vFlood=(modelMatrix*vec4(transformed,1.)).xyz;",
          );
        program.fragmentShader =
          "varying vec3 vFlood;uniform float uFlood,uPhase,uLine;\n" +
          program.fragmentShader.replace("#include <fog_fragment>", ribbons + "\n#include <fog_fragment>");
      };
    }
  });

  // A single NDC quad tints the scene before the HTML instruments. No color
  // buffer readback, extra camera or full-resolution render target.
  const lens = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { uPhase: clock, uFlood: wet },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
      vertexShader: `varying vec2 vUv;
      void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 vUv; uniform float uPhase,uFlood;
      void main(){
        vec2 p=vUv;
        float spread=p.x+.36*p.y+.03*sin(uPhase*.51);
        float rays=sin(32.*spread+.7*sin(4.*spread+uPhase*.52));
        float b=sin(spread*79.-uPhase*.21);
        float shaft=(smoothstep(.66,.73,rays)*.078+smoothstep(.84,.89,b)*.045)*p.y*p.y;
        float edge=smoothstep(.21,.73,length(p-.5));
        float crest=.904+.019*sin(p.x*18.-uPhase)+.012*cos(p.x*30.+uPhase*.74);
        float rim=smoothstep(crest,crest+.005,p.y)*.044;
        vec3 water=mix(vec3(.022,.038,.28),vec3(.00,.58,.79),p.y);
        gl_FragColor=vec4(water+vec3(.35,.85,.88)*(shaft+rim)*3.,uFlood*(.12+.23*edge+shaft+rim));
      }`,
    }),
  );
  lens.frustumCulled = false;
  lens.renderOrder = 1900;
  lens.visible = false;
  scene.add(lens);
  const fog = scene.fog instanceof T.Fog ? scene.fog : null;
  const original = fog?.clone(),
    blue = new T.Color(0x104366);
  return (s: Traversal, dt: number, time: number) => {
    const intensity = s.mode === "water" ? 0.42 + 0.58 * ease(0, 3, s.depth) : 0;
    const next = T.MathUtils.damp(wet.value, intensity, 12, dt);
    wet.value = next < 0.001 ? 0 : next;
    clock.value = reduced ? 0 : time;
    lens.visible = wet.value > 0;
    if (fog && original) {
      fog.color.copy(original.color).lerp(blue, wet.value);
      fog.near = T.MathUtils.lerp(original.near, 8, wet.value);
      fog.far = T.MathUtils.lerp(original.far, 88, wet.value);
    }
  };
}
