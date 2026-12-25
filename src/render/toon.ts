import * as THREE from "three";

// WebGL2's minimum vertex uniform budget is 256 vec4s. Even the largest kit
// fits in 16 rigid joints (64 vectors) and 48 independent paint controls.
export const MAX_JOINTS = 16;
export const MAX_PAINTS = 48;
export interface RigidPalette {
  matrices: THREE.Matrix4[];
  paints: THREE.Vector4[];
  atlas: THREE.Texture;
}

const RIG_DECL = /* glsl */ `
  attribute vec4 jointPaint;
  uniform highp mat4 joints[${MAX_JOINTS}];
`;

const PAINT_DECL = /* glsl */ `
  uniform mediump vec4 inks[${MAX_PAINTS}];
  varying mediump vec4 vInk;
  varying highp vec2 vAtlas;
  varying mediump vec2 vStyle;
`;

const RIG_NORMAL = /* glsl */ `
  mat4 joint = joints[int(jointPaint.x)];
  vec3 objectNormal = mat3(joint) * normal;
  vInk = inks[int(jointPaint.y)];
  vStyle = jointPaint.zw;
  float cell = max(0., jointPaint.w - 1.);
  vec2 tile = vec2(mod(cell, 3.), floor(cell / 3.));
  vAtlas = (tile + clamp(uv, vec2(.003), vec2(.997))) / vec2(3., 2.);
`;

// Retain the renderer's light direction, PCF receiver, fog, color-space and
// instancing contracts. No BRDF, indirect-light loop or environment pass.
// Keep world-space, atlas and shadow coordinates highp. Bound the mobile
// color/light math to mediump after position derivatives have been evaluated.
const FRAGMENT = /* glsl */ `
  uniform vec3 diffuse;
  uniform vec3 emissive;
  uniform float opacity;
  varying vec3 vViewPosition;
  #include <common>
  #include <packing>
  #include <uv_pars_fragment>
  #include <map_pars_fragment>
  #include <color_pars_fragment>
  #include <alphatest_pars_fragment>
  #include <fog_pars_fragment>
  #include <normal_pars_fragment>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  #ifdef RIGGED
    varying mediump vec4 vInk;
    varying highp vec2 vAtlas;
    varying mediump vec2 vStyle;
    uniform sampler2D inkAtlas;
  #endif

  #ifdef ARMORY
    varying mediump float vMask;
  #endif

  precision mediump float;
  void main() {
    vec4 diffuseColor = vec4(diffuse, opacity);
    #include <map_fragment>
    #include <color_fragment>
    #include <alphatest_fragment>
    #include <normal_fragment_begin>
    vec3 base = diffuseColor.rgb;
    float ink = 0.;
    float rimWeight = 1.;
    #ifdef ARMORY
      ink = step(1.5, vMask);
      rimWeight = step(.5, vMask) - ink;
    #endif
    #ifdef RIGGED
      // Style 2 is unlit ink or a graphic lamp, 1 has rim highlights.
      ink = step(1.5, vStyle.x);
      rimWeight = step(.5, vStyle.x) - ink;
      if (vStyle.y > .5) {
        vec3 texel = texture2D(inkAtlas, vAtlas).rgb;
        // Recolor the lime print only. White decals, scuffs and tape survive.
        float recolor = vInk.a * step(.35,texel.g) * step(.1,texel.r) * (1.-step(.164,texel.b));
        base *= mix(texel, vInk.rgb * texel.g, recolor);
      } else {
        base *= vInk.rgb;
      }
    #endif
    #if NUM_DIR_LIGHTS > 0
      vec3 L = directionalLights[0].direction;
    #else
      vec3 L = vec3(.424, .848, .318);
    #endif
    float nl = dot(normal,L);
    float lit = step(.23,nl) * step(.5, getShadowMask());
    float warm = max(0., base.r - max(base.g,base.b));
    vec3 shade = base * vec3(.21,.16,.42) + warm * vec3(0.,.001,.088);
    vec3 outgoingLight = mix(shade,base,max(lit,ink)) + emissive;
    #ifdef INK_HIGHLIGHTS
      vec3 V = normalize(vViewPosition);
      float rim = step(dot(V,normal), .1754) * step(-.26,nl);
      float glint = step(.995, dot(normal,normalize(L+V))) * lit;
      outgoingLight = mix(outgoingLight, vec3(.02,1.,1.), .74*rim*rimWeight);
      outgoingLight = mix(outgoingLight, vec3(.58,.97,1.), .58*glint*rimWeight);
    #endif
    #include <opaque_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function inkPaint(color: THREE.ColorRepresentation, accents = false, rig?: RigidPalette, armory = false) {
  const mat = new THREE.MeshLambertMaterial({ color, toneMapped: false });
  mat.customProgramCacheKey = () => armory ? (accents ? "ink-item-rim-v3" : "ink-item-v3") : rig ? "ink-rig-v3" : accents ? "ink-rim-v3" : "ink-surface-v3";
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = (rig ? "#define RIGGED\n" : "")
      + (accents ? "#define INK_HIGHLIGHTS\n" : "") + FRAGMENT;
    if (armory) {
      shader.fragmentShader = "#define ARMORY\n" + shader.fragmentShader;
      shader.vertexShader = "attribute float styleMask; varying mediump float vMask;\n"
        + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vMask = styleMask;");
    }
    if (!rig) return;
    shader.uniforms.joints = { value: rig.matrices };
    shader.uniforms.inks = { value: rig.paints };
    shader.uniforms.inkAtlas = { value: rig.atlas };
    shader.vertexShader = RIG_DECL + PAINT_DECL + shader.vertexShader
      .replace("#include <beginnormal_vertex>", RIG_NORMAL)
      .replace("#include <begin_vertex>", "vec3 transformed = (joint * vec4(position,1.)).xyz;");
  };
  return mat;
}

// High quality renders use the same joint palette for the sun's depth pass.
// The expanded ink shell must not cast a second, inflated shadow.
export function rigidDepth(palette: RigidPalette) {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.customProgramCacheKey = () => "ink-depth-v3";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.joints = { value: palette.matrices };
    shader.vertexShader = RIG_DECL + shader.vertexShader.replace("#include <begin_vertex>", `
      vec3 transformed = (joints[int(jointPaint.x)] * vec4(position, 1.)).xyz;
      if (jointPaint.z > 2.5) transformed = vec3(0.);
    `);
  };
  return mat;
}

export const unlit = /^(Outline|Iris|Lamp|Stop|Badge|Spark|Axle)(\.|$)/;
export const polished = /^(Ink|Wing|Candy|Fairing|Vents|Gold|Shell|Chrome|Rim|Tip|Aqua|Rubber|Scarlet)(\.|$)/;

export function toonify(root: THREE.Object3D): void {
  const cache = new Map<THREE.Material, THREE.Material>();
  function convert(src: THREE.Material) {
    if (!(src instanceof THREE.MeshStandardMaterial || src instanceof THREE.MeshPhongMaterial)) return src;
    const old = cache.get(src);
    if (old) return old;
    const line = src.name.startsWith("Outline");
    const paint = unlit.test(src.name)
      ? new THREE.MeshBasicMaterial({ color: line ? 0x110c25 : src.color, toneMapped: false })
      : inkPaint(src.color, polished.test(src.name));
    paint.side = line ? THREE.FrontSide : src.side;
    paint.name = src.name;
    paint.map = src.map;
    paint.vertexColors = src.vertexColors;
    paint.transparent = src.transparent;
    paint.opacity = src.opacity;
    paint.depthWrite = src.depthWrite;
    paint.alphaTest = src.alphaTest;
    if (paint instanceof THREE.MeshLambertMaterial) paint.flatShading = src.flatShading;
    if (paint instanceof THREE.MeshLambertMaterial) {
      paint.emissive.copy(src.emissive).multiplyScalar(Math.min(0.3, src.emissiveIntensity));
    }
    cache.set(src, paint);
    return paint;
  }
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.material = Array.isArray(obj.material) ? obj.material.map(convert) : convert(obj.material);
    if (obj.material.name?.startsWith("Outline")) obj.castShadow = false;
  });
}
