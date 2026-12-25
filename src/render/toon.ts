import * as THREE from "three";

// Keep Three's skinning, instancing, fog, texture decoding and light-space
// transforms. Replace the complete light integration with two inked values.
const CEL = /* glsl */ `
  vec3 L = directionalLights[0].direction;
  vec3 V = normalize(vViewPosition);
  float nl = dot(normal, L);
  float band = step(.23, nl) * step(.5, getShadowMask());
  vec3 base = diffuseColor.rgb;
  float warm = max(0.,base.r - max(base.g,base.b));
  vec3 shade = base * vec3(.21,.16,.42) + warm * vec3(0.,.001,.088);
  vec3 outgoingLight = mix(shade, base, band) + totalEmissiveRadiance;
  #ifdef INK_HIGHLIGHTS
    float edge = pow(1.0-clamp(dot(V,normal),0.0,1.0),2.);
    float rim = step(.68,edge) * step(-.26,nl);
    float glintWeight = step(.995, dot(normal,normalize(L+V))) * band;
    outgoingLight = mix(outgoingLight, vec3(.02,1.,1.), .74*rim);
    outgoingLight = mix(outgoingLight, vec3(.58,.97,1.), .58*glintWeight);
  #endif
`;

export function inkPaint(color: THREE.ColorRepresentation, accents = false) {
  const mat = new THREE.MeshLambertMaterial({ color, toneMapped: false });
  mat.customProgramCacheKey = () => (accents ? "ink-rim-v2" : "ink-surface-v2");
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <shadowmap_pars_fragment>",
        "#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>",
      )
      .replace(
        /#include <lights_lambert_fragment>[\s\S]*?#include <envmap_fragment>/,
        (accents ? "#define INK_HIGHLIGHTS\n" : "") + CEL,
      );
  };
  return mat;
}

const unlit = /^(Outline|Iris|Lamp|Stop|Badge|Spark|Axle)(\.|$)/;
const polished = /^(Ink|Wing|Candy|Fairing|Vents|Gold|Shell|Chrome|Rim|Tip|Aqua|Rubber|Scarlet)(\.|$)/;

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
