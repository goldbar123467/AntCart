import * as THREE from "three";

// WebGL2's minimum vertex uniform budget is 256 vec4s. 28 rigid joints take 112
// and 48 paints the same number again as vectors, which leaves Three its share.
export const MAX_JOINTS = 28;
export const MAX_PAINTS = 48;
/** Ink line half width in metres at one metre from the camera. */
const LINE = "0.0085";
/** Above every antenna, so a shadow lookup from here only meets the scenery. */
const CLEAR_OF_ROOF = "2.3";
export interface RigidPalette {
  matrices: THREE.Matrix4[];
  paints: THREE.Vector4[];
  /** Six printed tiles, 3 x 2. Leave it out when no part carries a print. */
  atlas?: THREE.Texture;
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

// Style 4 is a contour: the plain shape turned inside out, with welded normals
// and a line weight in its colour. The line is drawn out here instead of being
// baked into the model. Its world width follows the square root of distance:
// about 3 pixels on the player at 1080p, still over 1 on a rival 40 m ahead.
// A baked line of fixed width is thinner than a pixel there and flickers.
const RIG_POSITION = /* glsl */ `
  vec3 transformed = (joint * vec4(position, 1.)).xyz;
  if (jointPaint.z > 3.5) {
    float away = max(1., -(modelViewMatrix * vec4(transformed, 1.)).z);
    transformed += normalize(objectNormal) * (color.r * 2. * ${LINE} * sqrt(away));
    #ifdef USE_COLOR
      vColor = vec3(1.);
    #endif
  }
`;

// A hard threshold turns every texel of self shadowing into a blotch. Look up
// the sun above the head instead. Bridges and tunnels still shade a racer, and
// their edge sweeps across it, but no racer ever shades itself.
const OVERHEAD = /* glsl */ `
  #ifdef USE_SHADOWMAP
    worldPosition.y += ${CLEAR_OF_ROOF};
  #endif
  #include <shadowmap_vertex>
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
    #ifdef INK_ATLAS
      uniform sampler2D inkAtlas;
    #endif
  #endif

  #ifdef ARMORY
    varying mediump float vMask;
  #endif

  // A band edge one pixel wide at any distance. step() leaves a staircase that
  // crawls as the kart turns.
  float band(highp float v, float at) {
    highp float w = max(fwidth(v), .0005);
    return clamp((v - at) / w + .5, 0., 1.);
  }

  precision mediump float;
  void main() {
    vec4 diffuseColor = vec4(diffuse, opacity);
    #include <map_fragment>
    #include <color_fragment>
    #include <alphatest_fragment>
    #include <normal_fragment_begin>
    vec3 base = diffuseColor.rgb;
    float ink = 0.;
    float gloss = 1.;
    #ifdef ARMORY
      ink = step(1.5, vMask);
      gloss = step(.5, vMask) - ink;
    #endif
    #ifdef RIGGED
      // Style 2 and up is unlit ink or a graphic lamp, 1 is enamel, 0 is cloth.
      ink = step(1.5, vStyle.x);
      gloss = step(.5, vStyle.x) - ink;
      vec3 pigment = vInk.rgb;
      #ifdef INK_ATLAS
        if (vStyle.y > .5) {
          vec3 texel = texture2D(inkAtlas, vAtlas).rgb;
          // Recolor the lime print only. White decals, scuffs and tape survive.
          float recolor = vInk.a * step(.35,texel.g) * step(.1,texel.r) * (1.-step(.164,texel.b));
          pigment = mix(texel, vInk.rgb * texel.g, recolor);
        }
      #endif
      base *= pigment;
    #endif
    #if NUM_DIR_LIGHTS > 0
      vec3 L = directionalLights[0].direction;
    #else
      vec3 L = vec3(.424, .848, .318);
    #endif
    highp float nl = dot(normal,L);
    float lit = band(nl, .14);
    float open = getShadowMask();
    // Shade is a richer mix of the same paint in cool light, never black: yellow
    // turns to amber, lime to leaf, red to wine, white to lilac.
    float value = max(max(base.r, base.g), max(base.b, .001));
    vec3 hue = base / value;
    vec3 rich = value * hue * sqrt(hue);
    #ifdef ACTOR
      // Under a bridge both bands drop together, so the form survives.
      vec3 shade = rich * vec3(.47,.44,.66) + vec3(.008,.005,.026);
      vec3 dusk = base * vec3(.66,.61,.86) + vec3(.004,.004,.014);
      vec3 tone = mix(mix(shade * .8, dusk, lit), mix(shade, base, lit), open);
    #else
      // On scenery a cast shadow and the side facing away are one flat tone.
      // It stays dark enough on asphalt to plant a kart on the road.
      vec3 tone = mix(rich * vec3(.32,.28,.5) + vec3(.001,.001,.008), base, lit * open);
    #endif
    #ifdef INK_HIGHLIGHTS
      // One flat catchlight where enamel faces the sun. It is tied to the light
      // and not the eye, so it does not flash as the camera swings.
      tone += (.16 + .34 * base) * band(nl, .93) * gloss * open;
      // Sky along the upper edges separates dark paint from dark asphalt. Fade
      // it out on distant racers, where whole roofs would turn pale.
      #if NUM_HEMI_LIGHTS > 0
        vec3 sky = hemisphereLights[0].skyColor;
      #else
        vec3 sky = vec3(.42,.55,.78);
      #endif
      highp float facing = dot(normalize(vViewPosition), normal);
      // A flat side seen edge-on, or a tube a few pixels wide, has no room for a
      // rim. It would break into a row of dots next to the ink.
      float room = smoothstep(.05, .16, facing) * (1. - smoothstep(.1, .24, fwidth(facing)));
      float rim = (1. - band(facing, .34)) * room * smoothstep(-.05, .3, normal.y)
        * (1. - smoothstep(10., 17., vViewPosition.z));
      tone += sky * rim * (.3 + .5 * gloss);
    #endif
    vec3 outgoingLight = mix(tone, base, ink) + emissive;
    #include <opaque_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function inkPaint(color: THREE.ColorRepresentation, accents = false, rig?: RigidPalette, armory = false) {
  const mat = new THREE.MeshLambertMaterial({ color, toneMapped: false });
  mat.customProgramCacheKey = () => armory ? (accents ? "ink-item-rim-v4" : "ink-item-v4") : rig ? (rig.atlas ? "ink-rig-print-v4" : "ink-rig-v4") : accents ? "ink-rim-v4" : "ink-surface-v4";
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = (rig || armory ? "#define ACTOR\n" : "") + (rig ? "#define RIGGED\n" : "") + (rig?.atlas ? "#define INK_ATLAS\n" : "")
      + (accents ? "#define INK_HIGHLIGHTS\n" : "") + FRAGMENT;
    if (rig || armory) shader.vertexShader = shader.vertexShader.replace("#include <shadowmap_vertex>", OVERHEAD);
    if (armory) {
      shader.fragmentShader = "#define ARMORY\n" + shader.fragmentShader;
      shader.vertexShader = "attribute float styleMask; varying mediump float vMask;\n"
        + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vMask = styleMask;");
    }
    if (!rig) return;
    shader.uniforms.joints = { value: rig.matrices };
    shader.uniforms.inks = { value: rig.paints };
    if (rig.atlas) shader.uniforms.inkAtlas = { value: rig.atlas };
    shader.vertexShader = RIG_DECL + PAINT_DECL + shader.vertexShader
      .replace("#include <beginnormal_vertex>", RIG_NORMAL)
      .replace("#include <begin_vertex>", RIG_POSITION);
  };
  return mat;
}

// High quality renders use the same joint palette for the sun's depth pass.
// The expanded ink shell must not cast a second, inflated shadow.
export function rigidDepth(palette: RigidPalette) {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.customProgramCacheKey = () => "ink-depth-v4";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.joints = { value: palette.matrices };
    shader.vertexShader = RIG_DECL + shader.vertexShader.replace("#include <begin_vertex>", `
      vec3 transformed = (joints[int(jointPaint.x)] * vec4(position, 1.)).xyz;
      if (jointPaint.z > 2.5) transformed = vec3(0.);
    `);
  };
  return mat;
}

export const unlit = /^(Contour|Outline|Iris|Lamp|Stop|Badge|Spark|Axle|Bore)(\.|$)/;
export const polished = /^(Ink|Wing|Candy|Fairing|Vents|Gold|Shell|Chrome|Rim|Tip|Aqua|Rubber|Scarlet|Body|Skin|Trim|Frame|Block|Steel|Horn|Lens)(\.|$)/;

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
