import * as THREE from "three";
import { PRINT } from "./kartPrint";

// WebGL2's minimum vertex uniform budget is 256 vec4s. 32 rigid joints take 128
// and 48 paints the same number again as vectors, which leaves Three its share.
export const MAX_JOINTS = 32;
export const MAX_PAINTS = 56;
/** Ink line half width in metres at one metre from the camera. */
const LINE = "0.0085";
/** Metres that the outer line stands behind the racer. */
const BEHIND = "1.6";
/** Above every antenna, so a shadow lookup from here only meets the scenery. */
const CLEAR_OF_ROOF = "2.3";
export interface RigidPalette {
  matrices: THREE.Matrix4[];
  paints: THREE.Vector4[];
  /** Body colour, and in w the index into `finishes` of kartParts.ts. */
  coat: { value: THREE.Vector4 };
  /** Numbers and decals, shared by all racers. See kartPrint.ts. Leave it out
   * when no part carries a print. */
  print?: PrintInks;
  /** A sheet somebody sprayed on, laid out by the `unwrap` in inkform.py. */
  spray?: { value: THREE.Texture };
}
export interface PrintInks {
  sheet: { value: THREE.Texture };
  /** Tens, ones, decal. -1 leaves the place empty. */
  pick: { value: THREE.Vector3 };
  /** Fill, second colour and outline. */
  inks: { value: THREE.Vector3[] };
}

/** How a vertex takes the light. The numbers travel in jointPaint.z. */
export const style = {
  cloth: 0, enamel: 1, flat: 2,
  /** 3 to 6 are ink. The sun's depth pass folds them away. */
  outline: 3, line: 4, outerLine: 5, innerLine: 6,
  rubber: 7, metal: 8, glass: 9, coat: 10, candy: 11,
} as const;
const rubber = /^(Tar|Lug|Rubber|Tread|Grip)(\.|$)/;
const metal = /^(Steel|Chrome|Copper|Brass|Tin|Gold|Block|Horn\.Copper)(\.|$)/;
const glass = /^(Glass|Lens|Visor)(\.|$)/;
/** Boiled-sweet plastic: horns, reflectors, thread, antenna tips. */
const candy = /^(Horn|Coil|Candy|Stop\.Kart|Tip)(\.|$)/;
export function styleOf(name: string): number {
  if (/^Body(\.|$)/.test(name)) return style.coat;
  if (unlit.test(name)) return style.flat;
  if (metal.test(name)) return style.metal;
  if (rubber.test(name)) return style.rubber;
  if (glass.test(name)) return style.glass;
  if (candy.test(name)) return style.candy;
  return polished.test(name) ? style.enamel : style.cloth;
}
/** What the uv of a vertex means, in jointPaint.w. */
export const sheet = { none: 0, legacy: 1, number: 2, side: 3, sideLeft: 4, small: 5, spray: 8 } as const;

const RIG_DECL = /* glsl */ `
  uniform highp vec4 coat;
  attribute vec4 jointPaint;
  uniform highp mat4 joints[${MAX_JOINTS}];
`;

const PAINT_DECL = /* glsl */ `
  uniform mediump vec4 inks[${MAX_PAINTS}];
  varying mediump vec4 vInk;
  varying highp vec2 vAtlas;
  varying mediump vec2 vStyle;
  varying highp vec3 vSpot;
  #ifdef SPRAYED
    varying highp vec2 vSheet;
  #endif
`;

const RIG_NORMAL = /* glsl */ `
  mat4 joint = joints[int(jointPaint.x)];
  vec3 objectNormal = mat3(joint) * normal;
  vInk = inks[int(jointPaint.y)];
  vStyle = jointPaint.zw;
  vAtlas = color.rg;
  #ifdef SPRAYED
    vSheet = uv;
  #endif
`;

// Styles 4 to 6 are a contour: the plain shape turned inside out, with welded
// normals and a line weight in its colour. The line is drawn out here instead of
// being baked into the model. Its world width follows the square root of distance:
// about 3 pixels on the player at 1080p, still over 1 on a rival 40 m ahead.
// A baked line of fixed width is thinner than a pixel there and flickers.
//
// Up close a racer has two of them in the same draw. The inner line (6) is thin and
// sits where the shape is. The outer line (5) is thick and stands behind the whole
// racer, so it only shows around the outside.
const RIG_POSITION = /* glsl */ `
  vec3 transformed = (joint * vec4(position, 1.)).xyz;
  if (jointPaint.z > 3.5 && jointPaint.z < 6.5) {
    float away = max(1., -(modelViewMatrix * vec4(transformed, 1.)).z);
    float heft = jointPaint.z > 5.5 ? .5 : jointPaint.z > 4.5 ? (coat.w == 5. ? 2.2 : 1.2) : 1.;
    transformed += normalize(objectNormal) * (color.r * 2. * heft * ${LINE} * sqrt(away));
    #ifdef USE_COLOR
      vColor = vec3(1.);
    #endif
  }
  #ifdef USE_COLOR
    // The colour of a print is its place on the picture.
    if (jointPaint.w > 1.5 && jointPaint.w < 7.5) vColor = vec3(1.);
  #endif
`;

// Moving a point along the view ray changes its depth and not its place on the
// screen. The outer line steps back until it would sink into the road. A print
// comes forward a centimetre, so it never fights with the panel below.
const RIG_DEPTH = /* glsl */ `
  #include <project_vertex>
  vSpot = mvPosition.xyz - modelViewMatrix[3].xyz;
  if (jointPaint.z > 4.5 && jointPaint.z < 5.5) {
    vec3 up = normalize((modelViewMatrix * vec4(0., 1., 0., 0.)).xyz);
    float height = dot(mvPosition.xyz - modelViewMatrix[3].xyz, up);
    float reach = length(mvPosition.xyz);
    float drop = -dot(mvPosition.xyz, up) / reach;
    float back = ${BEHIND};
    if (drop > .001) back = clamp((height - .02) / drop, 0., back);
    gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1. + back / reach), 1.);
  } else if (jointPaint.w > 1.5 && jointPaint.w < 7.5) {
    gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1. - .01 / length(mvPosition.xyz)), 1.);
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

// The light on a racer. Everything here is drawn the way a comic artist would ink
// a model kit: two flat tones and a coloured shade first, then one highlight whose
// SHAPE names the material. Paint shows a window with a bar in it, metal two hard
// bands of sky, rubber a wide soft sheen, sweets and lamps a round dot. They stay
// apart in a grey picture too.
//
// The highlights are mirror images of a studio lamp up to the left of the lens and
// of a horizon, so they glide over a turning kart instead of flashing on and off.
// Everything that depends on the eye fades with distance, where it would shimmer.
const RACER = /* glsl */ `
  varying mediump vec4 vInk;
  varying highp vec2 vAtlas;
  varying mediump vec2 vStyle;
  varying highp vec3 vSpot;
  uniform highp vec4 coat;
  #ifdef PRINTED
    uniform mediump sampler2D printSheet;
    uniform vec3 printPick;
    uniform vec3 printInks[3];
    ${PRINT}
  #endif
  #ifdef SPRAYED
    uniform mediump sampler2D sprayed;
    varying highp vec2 vSheet;
  #endif

  // Between two edges, as wide as a pixel at least, so that a thin streak grows
  // pale in the distance and does not break up into dots.
  float strip(highp float v, float from, float to) {
    highp float w = max(fwidth(v), .0005);
    return clamp((v - from) / w + .5, 0., 1.) - clamp((v - to) / w + .5, 0., 1.);
  }
  vec3 richer(vec3 c) {
    float value = max(max(c.r, c.g), max(c.b, .001));
    vec3 hue = c / value;
    return value * hue * sqrt(hue);
  }

  void main() {
    vec4 diffuseColor = vec4(diffuse, opacity);
    #include <color_fragment>
    #include <normal_fragment_begin>
    vec3 base = diffuseColor.rgb * vInk.rgb;
    float kind = floor(vStyle.x + .5);
    float sheetKind = floor(vStyle.y + .5);
    #if NUM_DIR_LIGHTS > 0
      vec3 L = directionalLights[0].direction;
    #else
      vec3 L = vec3(.424, .848, .318);
    #endif
    #if NUM_HEMI_LIGHTS > 0
      vec3 sky = hemisphereLights[0].skyColor;
    #else
      vec3 sky = vec3(.42,.55,.78);
    #endif
    highp vec3 eye = normalize(vViewPosition);
    highp vec3 up = viewMatrix[1].xyz;
    // The mirrored room is only a few metres wide. A flat panel then shows a piece
    // of it instead of flipping from one tone to the next as a whole.
    highp vec3 mirror = normalize(reflect(-eye, normal) * 1.25 + vSpot - up * .6);
    highp float facing = dot(eye, normal);
    highp float nl = dot(normal, L);
    highp float level = dot(mirror, up);
    float lit = band(nl, .14);
    float top = band(nl, .8);
    float open = getShadowMask();
    float detail = 1. - smoothstep(11., 19., vViewPosition.z);

    // The studio lamp. A flat pane seen in a mirror keeps its straight edges.
    const vec3 lamp = vec3(-.4082, .7348, .5416);
    const vec3 lampX = vec3(.7986, 0., .6019);
    const vec3 lampY = vec3(.4423, .6783, -.5868);
    highp float ahead = dot(mirror, lamp);
    highp vec2 pane = vec2(dot(mirror, lampX), dot(mirror, lampY)) / max(ahead, .15);
    float seen = smoothstep(.15, .3, ahead) * open;
    highp float slant = pane.x + .3 * pane.y;
    float window = strip(pane.y, -.3, .34) * (strip(slant, -.42, .1) + strip(slant, .2, .34)) * seen;

    float over = 0.;
    vec3 layer = base;
    #ifdef SPRAYED
      vec4 mist = texture2D(sprayed, vSheet);
      // Paint lies on the body and under the light. Finish and ink stay as they are.
      if (sheetKind > 1.5 && vSheet.x + vSheet.y > 0.) {
        layer = mist.rgb;
        over = mist.a;
      }
    #endif
    #ifdef PRINTED
      if (sheetKind > 1.5 && sheetKind < 7.5) {
        vec3 figure_ = base;
        float cover = 0.;
        printed(sheetKind, figure_, cover);
        #ifdef SPRAYED
          // The panel below knows its own paint better than a blank patch does.
          if (cover < .004) discard;
        #endif
        layer = mix(layer, figure_, over > 0. ? cover : 1.);
        over = 1. - (1. - over) * (1. - cover);
        // A number has to stay readable under the shine.
        window *= 1. - .8 * cover;
      }
    #endif

    // Which highlight a paint gets. A finish only changes the body.
    float finish = kind == 10. ? coat.w : -1.;
    float isMetal = kind == 8. || finish == 2. ? 1. : 0.;
    float gloss = kind == 1. || finish == 0. || finish == 3. ? 1. : 0.;

    vec3 paint = base;
    if (finish == 1.) paint = mix(base, vec3(dot(base, vec3(.3, .55, .15))), .24) * .74 + .015;
    if (finish == 2.) paint *= .66;
    if (finish == 3.) {
      // Pearl runs through the same four colours on every panel, whichever way it
      // looks, so that nose and pods belong together. They slide as the kart turns.
      // Halfway mixes of lime and pink are grey, so each step is nearly pure.
      vec3 cool = mix(base, vec3(.14, .76, 1.), .7), lilac = mix(base, vec3(.4, .3, 1.), .88), warm = mix(base, vec3(1., .26, .62), .9);
      highp float turn = fract(.8 * level + .45 * (1. - facing) + .22 * mirror.x + .12);
      paint = mix(base, cool, smoothstep(.36, .44, turn));
      paint = mix(paint, lilac, smoothstep(.56, .62, turn));
      paint = mix(paint, warm, smoothstep(.74, .8, turn));
      paint = mix(paint, base, smoothstep(.94, 1., turn));
      paint += .05;
    }
    if (over > 0. && finish > 1.5 && finish != 3.) paint = base;
    paint = finish > 1.5 && finish != 3. ? paint : mix(paint, layer, over);

    // Shade is a richer mix of the same paint in cool light, never black: yellow
    // turns to amber, lime to leaf, red to wine, white to lilac.
    #define SHADE(c) (richer(c) * vec3(.47,.44,.66) + vec3(.008,.005,.026))
    #define DUSK(c) ((c) * vec3(.66,.61,.86) + vec3(.004,.004,.014))
    // The underside is a step darker still. It plants the kart on the road.
    float under = band(-dot(normal, up), .5) * .3;
    // Under a bridge both bands drop together, so the form survives.
    #define LIGHT(c) (mix(mix(SHADE(c) * .8, DUSK(c), lit), mix(SHADE(c), c, lit), open) * (1. - under))
    vec3 tone = LIGHT(paint);

    if (kind != 0. && finish != 1.) tone += (paint * .1 + .025) * top * open;
    if (gloss > .5) {
      tone = mix(tone, vec3(1., .99, .96), window * (finish == 3. ? .22 : .5 + .2 * detail) * (.35 + .65 * lit));
    } else if (kind == 11.) {
      // A round dot and a small one beside it.
      highp float dot1 = length(pane - vec2(-.05, .05));
      highp float dot2 = length(pane - vec2(.36, -.3));
      tone = mix(tone, vec3(1., .97, .88), max(1. - band(dot1, .3), 1. - band(dot2, .1)) * seen * .88);
      tone += paint * .2 * (1. - band(facing, .45)) * (1. - lit);
    } else if (isMetal > .5) {
      // Sky above the horizon, dark ground right below it, a thin echo higher up.
      float bright = strip(level, .1, .36), echo = strip(level, .47, .55), ground = strip(level, -.34, .02);
      // Metal paint was brushed on, in streaks. They tell it from gloss on a flat panel.
      if (finish == 2.) {
        bright = strip(level, .06, .15) + strip(level, .2, .24) + strip(level, .4, .58);
        echo = strip(level, .27, .29) + strip(level, .63, .67) + strip(level, .84, .92) + strip(level, -.3, -.26);
        paint = base;
      }
      float hold = .55 + .45 * max(lit, open * .3);
      tone = mix(tone, SHADE(paint) * .82, ground * .8);
      tone = mix(tone, mix(paint, vec3(1.), .78) * hold, max(bright, echo * .7) * (.55 + .45 * open));
    } else if (kind == 7.) {
      highp float sheen = dot(normal, normalize(lamp + .6 * up));
      tone += (base * .5 + sky * .1) * smoothstep(.4, 1., sheen) * open;
      tone += (base + sky * .18) * .55 * smoothstep(.62, .12, facing) * smoothstep(-.3, .5, normal.y) * detail;
    } else if (kind == 9.) {
      // Glass is dark where it shows the ground and clears towards the sky.
      vec3 deep = SHADE(base);
      tone = mix(deep, base, band(level, -.05));
      tone = mix(tone, base * .6 + sky * .5, band(level, .45));
      tone = mix(tone, vec3(1.), window * .92);
      tone = mix(tone, base * .5 + .55, (1. - band(facing, .24)) * detail * .8);
    } else if (finish == 1.) {
      // Powder coat: no shine at all, only a soft bloom along the edges.
      tone += (paint * .3 + .03) * smoothstep(.6, .1, facing) * detail;
      tone += paint * .12 * smoothstep(.35, .95, nl) * open;
    }
    if (finish == 4.) {
      // Chrome shows a skyline. It is fixed to the world, so it slides round the
      // body as the kart turns.
      highp vec3 out_ = (vec4(mirror, 0.) * viewMatrix).xyz;
      highp float round_ = atan(out_.x, out_.z);
      float calm = 1. - smoothstep(.12, .5, fwidth(level));
      highp float line = level - calm * (.07 * sin(round_ * 3.) + .045 * sin(round_ * 7. + 1.));
      vec3 tint = mix(vec3(1.), base / max(max(base.r, base.g), max(base.b, .001)), .4);
      vec3 view = vec3(.1, .07, .24);
      view = mix(view, vec3(.42, .3, .62), band(line, -.78));
      view = mix(view, vec3(.2, .14, .4), band(line, -.42));
      view = mix(view, vec3(.055, .035, .15), band(line, -.16));
      view = mix(view, vec3(1.), band(line, .0));
      view = mix(view, vec3(.74, .88, 1.), band(line, .16));
      view = mix(view, vec3(.4, .62, .95), band(line, .42));
      view = mix(view, vec3(.22, .36, .8), band(line, .74));
      tone = view * mix(tint, vec3(1.), band(line, 0.) * .25) * (.62 + .38 * open) * (.86 + .14 * lit);
      tone = mix(tone, vec3(1.), window * .9);
    } else if (finish == 5.) {
      // A lamp under coloured film: pale where it faces you, deep at the edges.
      // It does not care about the sun or a bridge.
      vec3 film = base / max(max(base.r, base.g), max(base.b, .001));
      tone = mix(film, vec3(1.), .5 * band(facing, .5));
      tone = mix(tone, vec3(1.), .55 * strip(level, .02, .5) * band(facing, .5));
      tone *= 1. - .16 * (1. - lit);
    }
    if (over > 0. && (finish == 2. || finish > 3.5)) {
      vec3 flat_ = LIGHT(layer);
      tone = mix(tone, finish == 5. ? layer : flat_, over);
    }

    // Sky along the upper edges separates dark paint from dark asphalt. A flat side
    // seen edge-on, or a tube a few pixels wide, has no room for a rim. It would
    // break into a row of dots next to the ink.
    float room = smoothstep(.05, .16, facing) * (1. - smoothstep(.1, .24, fwidth(facing)));
    float edge = (1. - band(facing, .32)) * room * smoothstep(-.1, .35, normal.y) * detail;
    float rim = kind == 7. || finish == 1. ? .12 : finish > 3.5 ? .1 : kind == 0. ? .22 : .55;
    // The side away from the sun gets the stronger one, as a second lamp would.
    tone += sky * edge * rim * (1.25 - .5 * lit);

    float ink = step(1.5, kind) * step(kind, 6.5);
    // A glowing body lights up the line around the racer as well.
    if (kind == 5. && coat.w == 5.) base = coat.rgb / max(max(coat.r, coat.g), max(coat.b, .001));
    vec3 outgoingLight = mix(tone, base, ink) + emissive;
    #include <opaque_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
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
#ifdef RIGGED
  ${RACER}
#else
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
#endif
`;

export function inkPaint(color: THREE.ColorRepresentation, accents = false, rig?: RigidPalette, armory = false) {
  const mat = new THREE.MeshLambertMaterial({ color, toneMapped: false });
  mat.customProgramCacheKey = () => armory ? (accents ? "ink-item-rim-v4" : "ink-item-v4")
    : rig ? "ink-rig-v5" + (rig.print ? "-print" : "") + (rig.spray ? "-spray" : "") : accents ? "ink-rim-v4" : "ink-surface-v4";
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = (rig || armory ? "#define ACTOR\n" : "") + (rig ? "#define RIGGED\n" : "") + (rig?.print ? "#define PRINTED\n" : "") + (rig?.spray ? "#define SPRAYED\n" : "")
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
    shader.uniforms.coat = rig.coat;
    if (rig.print) {
      shader.uniforms.printSheet = rig.print.sheet;
      shader.uniforms.printPick = rig.print.pick;
      shader.uniforms.printInks = rig.print.inks;
    }
    if (rig.spray) shader.uniforms.sprayed = rig.spray;
    shader.vertexShader = (rig.spray ? "#define SPRAYED\n" : "") + RIG_DECL + PAINT_DECL + shader.vertexShader
      .replace("#include <beginnormal_vertex>", RIG_NORMAL)
      .replace("#include <begin_vertex>", RIG_POSITION)
      .replace("#include <project_vertex>", RIG_DEPTH);
  };
  return mat;
}

// High quality renders use the same joint palette for the sun's depth pass.
// The expanded ink shell must not cast a second, inflated shadow.
export function rigidDepth(palette: RigidPalette) {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.customProgramCacheKey = () => "ink-depth-v5";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.joints = { value: palette.matrices };
    shader.vertexShader = RIG_DECL + shader.vertexShader.replace("#include <begin_vertex>", `
      vec3 transformed = (joints[int(jointPaint.x)] * vec4(position, 1.)).xyz;
      if (jointPaint.z > 2.5 && jointPaint.z < 6.5) transformed = vec3(0.);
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
