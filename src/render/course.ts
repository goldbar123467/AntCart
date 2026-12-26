import * as THREE from "three";

// The offline Blender exporter selects an environment variable. Browser routes
// are immutable through a race, so collision and render data always agree.
const requested =
  typeof window === "undefined"
    ? (globalThis as { process?: { env?: { ANTCARTS_TRACK?: string } } }).process?.env?.ANTCARTS_TRACK
    : new URLSearchParams(window.location.search).get("track");
export const trackId =
  requested === "roof" || requested === "metro" || requested === "yuzu" || requested === "onsen" || requested === "press" ||
  requested === "ice" || requested === "loom" || requested === "tilt" || requested === "maki"
    ? requested
    : "tokyo";
export const width = { tokyo: 24, roof: 26, metro: 28, yuzu: 26, onsen: 25, press: 24, ice: 26, loom: 26, tilt: 28, maki: 26 }[trackId],
  divisions = 512;
// A triple-fold kaiten belt. The express chord bypasses the eastern
// roller. The western rinse bath feeds two counter-rotating return drums.
const maki = [
  [-95, 0],
  [-31, 0],
  [35, 0],
  [95, 0],
  [148, 0],
  [190, -13],
  [206, -55],
  [188, -96],
  [146, -113],
  [92, -115],
  [38, -115],
  [-15, -115],
  [-70, -115],
  [-123, -115],
  [-177, -110],
  [-213, -75],
  [-219, -19],
  [-213, 30],
  [-216, 81],
  [-194, 129],
  [-150, 147],
  [-107, 147],
  [-69, 147],
  [-50.5, 142],
  [-37, 128.5],
  [-32, 110],
  [-37, 91.5],
  [-50.5, 78],
  [-69, 73],
  [-99, 73],
  [-124, 73],
  [-142.25, 68.11],
  [-155.61, 54.75],
  [-160.5, 36.5],
  [-155.61, 18.25],
  [-142.25, 4.89],
  [-124, 0],
  [-109, 0],
];
// The pool's flat 3-lane run feeds a sunken coin return. Drain Cut takes
// the return wire under the lip of the brass turn before the plunger.
const tilt = [
  [-168, 0],
  [-100, 0],
  [-44, 0],
  [20, 0],
  [84, 0],
  [145, 0],
  [198, 0],
  [240, -23],
  [247, -69],
  [214, -105],
  [165, -140],
  [156, -196],
  [127, -251],
  [74, -274],
  [23, -252],
  [4, -208],
  [-34, -170],
  [-86, -164],
  [-140, -171],
  [-192, -180],
  [-235, -167],
  [-261, -128],
  [-262, -87],
  [-271, -42],
  [-249, -8],
  [-210, 0],
];
// A free end unwinds from a narrow spindle. Follow the taut warp to
// the south ridge, turn around the vat and wrap the eastern bobbin.
const loom = [
  [-93, 0],
  [-44, 0],
  [1, 14],
  [25, 60],
  [25, 100],
  [25, 155],
  [25, 220],
  [25, 270],
  [43, 319],
  [93, 339],
  [145, 317],
  [167, 266],
  [152, 211],
  [138, 164],
  [165, 124],
  [203, 90],
  [205, 43],
  [170, 8],
  [116, -12],
  [77, -59],
  [39, -96],
  [-16, -95],
  [-71, -78],
  [-117, -92],
  [-159, -76],
  [-169, -32],
  [-137, 0],
];
// Broken ice-saw teeth. The first slalom runs up the spine. The east
// hairpin feeds a left-hand cut along a shaved edge below the summit.
const ice = [
  [-93, 0],
  [-39, 0],
  [9, -24],
  [51, -20],
  [95, 13],
  [141, 16],
  [177, -24],
  [207, -70],
  [249, -98],
  [260, -148],
  [225, -184],
  [177, -181],
  [141, -157],
  [96, -159],
  [67, -198],
  [64, -249],
  [28, -286],
  [-32, -294],
  [-96, -282],
  [-169, -303],
  [-231, -285],
  [-256, -230],
  [-231, -178],
  [-180, -146],
  [-168, -102],
  [-188, -57],
  [-172, -16],
  [-130, 0],
];
// Trace a folded speech balloon. The long flat feed runs under the print
// heads, then a dog-ear climbs over the inside of the eastern return.
const press = [
  [-93, 0],
  [-37, 0],
  [24, 0],
  [87, 0],
  [144, 0],
  [185, 0],
  [231, -14],
  [254, -62],
  [236, -108],
  [187, -125],
  [148, -151],
  [142, -199],
  [154, -251],
  [133, -300],
  [73, -312],
  [9, -285],
  [-58, -252],
  [-122, -248],
  [-184, -273],
  [-238, -270],
  [-259, -221],
  [-236, -177],
  [-215, -136],
  [-231, -91],
  [-244, -50],
  [-220, -12],
  [-179, 0],
  [-132, 0],
];
// A curled carp. Dive in the eastern head pool, turn back inside the
// crescent for the bamboo run, then climb the tail toward the kiln.
const onsen = [
  [-93, 0],
  [-40, 0],
  [22, 0],
  [84, 0],
  [141, 11],
  [180, 50],
  [181, 103],
  [135, 137],
  [80, 133],
  [30, 96],
  [-15, 82],
  [-57, 106],
  [-61, 153],
  [-22, 196],
  [7, 246],
  [-15, 296],
  [-77, 312],
  [-146, 294],
  [-196, 251],
  [-205, 194],
  [-192, 140],
  [-204, 93],
  [-221, 51],
  [-208, 15],
  [-175, 0],
  [-132, 0],
];
// Trace a bent pull tab. A wide eastern hook unwinds into the launch, the
// northern crown has a lift bridge inside it, and the west curl cools the cans.
const yuzu = [
  [-93, 0],
  [-42, 0],
  [22, 0],
  [75, 22],
  [129, 52],
  [190, 47],
  [229, 4],
  [219, -49],
  [178, -95],
  [135, -142],
  [122, -200],
  [98, -254],
  [39, -285],
  [-13, -272],
  [-60, -224],
  [-108, -186],
  [-159, -191],
  [-220, -232],
  [-279, -219],
  [-304, -165],
  [-276, -114],
  [-219, -92],
  [-182, -62],
  [-156, -16],
  [-132, 0],
];
const roof = [
  [-93, 0],
  [-38, 0],
  [35, 0],
  [99, 0],
  [150, -15],
  [182, -65],
  [180, -125],
  [146, -151],
  [96, -153],
  [64, -180],
  [49, -241],
  [4, -280],
  [-53, -267],
  [-101, -213],
  [-155, -183],
  [-222, -193],
  [-266, -164],
  [-272, -115],
  [-230, -75],
  [-212, -26],
  [-168, 0],
  [-131, 0],
];
const metro = [
  [-93, 0],
  [-50, 0],
  [27, 0],
  [97, 0],
  [158, -24],
  [225, -4],
  [250, 46],
  [225, 112],
  [171, 154],
  [104, 128],
  [39, 124],
  [-42, 124],
  [-108, 128],
  [-186, 155],
  [-227, 199],
  [-280, 201],
  [-315, 160],
  [-308, 119],
  [-256, 84],
  [-220, 67],
  [-204, 29],
  [-180, 6],
  [-141, 0],
  [-118, 0],
];
const tokyo = [
  [-93, 0],
  [-42, 0],
  [0, 0],
  [59, 0],
  [126, 0],
  [167, 16],
  [184, 59],
  [163, 102],
  [119, 118],
  [52, 117],
  [13, 92],
  [0, 52],
  [0, 0],
  [0, -43],
  [29, -102],
  [14, -157],
  [-33, -182],
  [-81, -166],
  [-133, -115],
  [-189, -112],
  [-232, -90],
  [-236, -41],
  [-200, -5],
  [-150, 0],
];
// Match Three's finite difference, reusing the endpoints when callers
// supply a target. The stock Curve.getTangent makes two vectors per sample.
class Circuit extends THREE.CatmullRomCurve3 {
  private readonly prev = new THREE.Vector3();
  override getTangent(t: number, out = new THREE.Vector3()) {
    this.getPoint(Math.max(0, t - 0.0001), this.prev);
    return this.getPoint(Math.min(1, t + 0.0001), out)
      .sub(this.prev)
      .normalize();
  }
}
export const curve = new Circuit(
  { roof, metro, tokyo, yuzu, onsen, press, ice, loom, tilt, maki }[trackId].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true,
  "centripetal",
);
curve.arcLengthDivisions = 4096;
const total = curve.getLength();
export const routeLength = () => total;
const at = (i: number) => curve.getLengths(4096)[Math.round((i * 4096) / curve.points.length)] / total;
const bridge = at(12);
// Entry and exit use control-point indices. The handles are world-space
// XZ coordinates, and the rise is in meters relative to the road mouths.
const fork = {
  maki: { entry: 4.46, exit: 7.92, a: [187, -34], b: [179, -82], rise: 10 },
  tilt: { entry: 11.73, exit: 15.14, a: [108, -249], b: [61, -224], rise: 9 },
  loom: { entry: 14.31, exit: 17.91, a: [202, 66], b: [143, 38], rise: 7 },
  ice: { entry: 7.4, exit: 11.51, a: [266, -130], b: [204, -177], rise: 12 },
  press: { entry: 5.48, exit: 9.23, a: [233, -37], b: [218, -76], rise: 14 },
  tokyo: { entry: 13, exit: 18.72, a: [-15, -114], b: [-99, -74], rise: 5 },
  roof: { entry: 7, exit: 14, a: [39, -113], b: [-54, -179], rise: 10 },
  metro: { entry: 8, exit: 13, a: [48, 209], b: [-108, 206], rise: -5 },
  yuzu: { entry: 11, exit: 15, a: [34, -258], b: [-50, -173], rise: 8 },
  onsen: { entry: 9, exit: 12.5, a: [-20, 108], b: [-49, 128], rise: -1.8 },
}[trackId];
export const cutIn = at(fork.entry),
  cutOut = at(fork.exit);
const step = (t: number, a: number, b: number) => THREE.MathUtils.smootherstep(t, a, b);

// Physical section seams are snapped to Blender ribbon samples. Flight, water
// and trigger distances are local lap metres. All heights are absolute world Y.
const snap = (metres: number) => (Math.round((metres * divisions) / total) * total) / divisions;
const [ramp, start, end, merge, entry, exit, surface, launchY, landingY] = {
  maki: [500, 528, 664, 727, 853, 1037, 0, 25, 18],
  tilt: [922, 950, 1080, 1148, 486, 636, 0, 24, 17],
  loom: [161, 190, 346, 422, 501, 663, 8, 25, 30],
  ice: [789, 817, 938, 1004, 1089, 1249, -3, 36, 16],
  press: [764, 792, 915, 981, 1080, 1269, 2, 26, 15],
  onsen: [1026, 1053, 1174, 1241, 134, 318, 1, 26, 12],
  yuzu: [414, 439, 560, 629, 1080, 1260, 0, 15, 13],
  tokyo: [355, 380, 500, 585, 1027, 1195, 0, 27, 15],
  roof: [106, 132, 248, 332, 855, 1040, 7, 8.2, 14],
  metro: [1082, 1110, 1236, 1320, 266, 466, 4, 4.5, 6],
}[trackId];
export const flight = { ramp: snap(ramp), start: snap(start), end: snap(end) };
export const water = { start: snap(entry), end: snap(exit), surface, exitRamp: snap(exit - (trackId === "ice" ? 28 : 19)) };
export const highLanding = { lane: 6.5, halfWidth: 4, end: snap(merge) };
export const upperOffset = (d: number) =>
  5.2 *
  THREE.MathUtils.smoothstep(d, THREE.MathUtils.lerp(flight.start, flight.end, 0.69), flight.end) *
  (1 - THREE.MathUtils.smoothstep(d, flight.end + 24, highLanding.end));
export function glideY(d: number) {
  const u = THREE.MathUtils.clamp((d - flight.start) / (flight.end - flight.start), 0, 1);
  return THREE.MathUtils.lerp(launchY, landingY, u) + 36 * u * (1 - u);
}
export const rings = [0.28, 0.63].map((u, i) => {
  const distance = THREE.MathUtils.lerp(flight.start, flight.end, u);
  return { distance, lane: [-1.5, 2.5][i], height: glideY(distance) + 2.1, radius: 4.6 };
});
function dryWeight(d: number) {
  return 1 - step(d, water.start - 33, water.start - 3) + step(d, water.end + 3, water.end + 33);
}
export function elevation(t: number) {
  t = THREE.MathUtils.euclideanModulo(t, 1);
  const d = t * total;
  if (d >= flight.start && d <= flight.end) return glideY(d);
  const original = baseElevation(t);
  if (trackId === "tokyo" && d >= 205 && d < flight.ramp) return 21 * step(d, 205, flight.ramp);
  if (d >= flight.ramp && d < flight.start) {
    const u = (d - flight.ramp) / (flight.start - flight.ramp);
    const y = trackId === "tokyo" ? 21 : baseElevation(flight.ramp / total);
    return THREE.MathUtils.lerp(y, launchY, u * (0.2 + 0.8 * u));
  }
  if (d > flight.end && d < highLanding.end) {
    return THREE.MathUtils.lerp(landingY, original, step(d, flight.end + 14, highLanding.end));
  }
  if (d >= water.start && d <= water.end) {
    const drop = trackId === "metro" ? 12 : 10;
    if (d > water.exitRamp) {
      const u = (d - water.exitRamp) / (water.end - water.exitRamp);
      return surface - 5.36 * (1 - u * u);
    }
    return (
      surface -
      drop * step(d, water.start, water.start + 56) +
      (drop - 5.36) * step(d, water.end - 61, water.exitRamp)
    );
  }
  if (d < water.start && d > water.start - 29)
    return THREE.MathUtils.lerp(original, surface, step(d, water.start - 29, water.start));
  if (d > water.end && d < water.end + 32)
    return THREE.MathUtils.lerp(surface, original, step(d, water.end, water.end + 32));
  return original;
}

// Ramp and landing boundaries coincide exactly with exported road sections.
export const jumps = trackId === "roof" ? [Math.round(at(12) * divisions)] : [];
export function jumpAt(t: number) {
  for (let i = 0; i < jumps.length; i++) {
    const j = jumps[i];
    const u = (t * divisions - j) / 11;
    if (u >= 0 && u <= 1) return 3.9 * 4 * u * (1 - u);
  }
  return 0;
}
function baseElevation(t: number) {
  t = THREE.MathUtils.euclideanModulo(t, 1);
  if (trackId === "maki") {
    const d = t * total;
    return (
      10 * step(d, 285, 400) +
      9 * step(d, 429, 498) -
      step(d, 544, 650) -
      18 * step(d, 723, 845) +
      12 * step(d, 1053, 1148) +
      7 * step(d, 1160, 1248) -
      11 * step(d, 1264, 1347) -
      8 * step(d, 1351, 1425)
    );
  }
  if (trackId === "tilt") {
    const d = t * total;
    return (
      5 * (step(d, 365, 421) - step(d, 421, 484)) +
      5 * step(d, 636, 673) +
      9 * step(d, 715, 824) +
      4 * step(d, 868, 921) -
      step(d, 952, 1070) -
      14 * step(d, 1115, 1234) -
      3 * step(d, 1253, 1322)
    );
  }
  if (trackId === "loom") {
    const d = t * total;
    return (
      19 * step(d, 22, 155) +
      11 * step(d, 188, 339) -
      22 * step(d, 374, 495) +
      4 * step(d, 675, 727) +
      7 * step(d, 797, 892) -
      16 * step(d, 953, 1090) +
      9 * sweep(t, 20.85, 22.43, 23.19, 24.99) -
      3 * step(d, 1307, 1370)
    );
  }
  if (trackId === "ice") {
    const d = t * total;
    return (
      16 * step(d, 47, 252) -
      10 * step(d, 257, 360) +
      12 * step(d, 418, 553) +
      12 * step(d, 616, 766) -
      14 * step(d, 821, 929) -
      19 * step(d, 955, 1080) +
      9 * step(d, 1277, 1360) -
      6 * step(d, 1371, 1454)
    );
  }
  if (trackId === "press") {
    const d = t * total;
    return (
      10 * step(d, 334, 461) +
      12 * step(d, 530, 743) -
      7 * step(d, 783, 915) -
      13 * step(d, 942, 1063) +
      4 * step(d, 1286, 1351) -
      6 * step(d, 1368, 1470)
    );
  }
  if (trackId === "onsen") {
    const d = t * total;
    return (
      step(d, 39, 121) +
      11 * step(d, 331, 498) +
      6 * step(d, 549, 672) +
      8 * sweep(t, 12.93, 14.8, 16.05, 17.47) +
      2 * step(d, 841, 1013) -
      8 * step(d, 1050, 1164) -
      12 * step(d, 1205, 1358)
    );
  }
  if (trackId === "yuzu") {
    const d = t * total;
    return (
      9 * step(d, 194, 393) -
      3 * step(d, 550, 639) +
      5 * sweep(t, 11.14, 12.23, 13.18, 14.86) -
      6 * step(d, 919, 1030) +
      3.8 * sweep(t, 21, 22, 22.42, 23.82)
    );
  }
  if (trackId === "roof") {
    let y = 14 * sweep(t, 3, 5.7, 7.8, 10) + 18 * sweep(t, 9, 11.1, 14, 16) + 8 * sweep(t, 16, 17, 18, 19.75);
    for (let i = 0; i < jumps.length; i++) {
      const j = jumps[i];
      const x = t * divisions - j;
      if (x >= -9 && x <= 0) y += 4.3 * Math.pow((x + 9) / 9, 2);
      else if (x > 0 && x < 11) y += 4.3 * (1 - x / 11) + jumpAt(t);
    }
    return y;
  }
  if (trackId === "metro")
    return (
      13 * sweep(t, 2.9, 5.7, 6.1, 8) - 12 * sweep(t, 13, 15, 16, 18.6) + 8 * sweep(t, 17.65, 19, 19.15, 21)
    );
  return (
    15 * (step(t, at(7), bridge - 0.035) - step(t, cutIn + 0.02, at(15))) +
    3.8 * (step(t, at(16), at(17)) - step(t, at(17), at(18)))
  );
}
function sweep(t: number, a: number, b: number, c: number, d: number) {
  return step(t, at(a), at(b)) - step(t, at(c), at(d));
}
export function bank(t: number) {
  const d = THREE.MathUtils.euclideanModulo(t, 1) * total;
  const weight = 1 - step(d, flight.ramp - 36, flight.ramp) + step(d, flight.end + 18, flight.end + 64);
  return baseBank(t) * weight * dryWeight(d);
}
function baseBank(t: number) {
  t = THREE.MathUtils.euclideanModulo(t, 1);
  if (trackId === "maki")
    return THREE.MathUtils.degToRad(
      22 * sweep(t, 4.85, 5.79, 6.44, 7.5) +
      18 * sweep(t, 13.32, 14.43, 15.04, 16.04) +
      14 * sweep(t, 19.36, 20.49, 20.81, 21.72) +
      24 * sweep(t, 21.85, 23.79, 26.35, 28.68) -
      22 * sweep(t, 29.28, 31.72, 33.95, 35.89),
    );
  if (trackId === "tilt")
    return THREE.MathUtils.degToRad(
      20 * sweep(t, 6, 6.96, 7.24, 8.33) +
      23 * sweep(t, 11.82, 12.81, 13.89, 15.01) -
      12 * sweep(t, 15.19, 15.86, 16.11, 16.83) +
      14 * sweep(t, 19.43, 20.51, 21.08, 21.96) +
      22 * sweep(t, 22.02, 23.38, 23.91, 25.34),
    );
  if (trackId === "loom")
    return THREE.MathUtils.degToRad(
      -18 * sweep(t, 0.57, 1.87, 2.6, 3.43) +
      15 * sweep(t, 7.66, 8.59, 8.77, 9.64) -
      14 * sweep(t, 12.34, 13, 13.28, 14.09) +
      23 * sweep(t, 14.92, 15.83, 16.48, 17.26) -
      13 * sweep(t, 18.13, 18.75, 19.02, 19.72) +
      18 * sweep(t, 19.36, 20.21, 20.92, 21.72) -
      14 * sweep(t, 21.61, 22.1, 22.35, 23.07) +
      22 * sweep(t, 22.89, 24.14, 25.15, 26.42),
    );
  if (trackId === "ice")
    return THREE.MathUtils.degToRad(
      14 * sweep(t, 0.24, 0.97, 1.09, 1.8) -
      18 * sweep(t, 1.41, 2.23, 2.9, 3.77) +
      21 * sweep(t, 3.26, 4.23, 5.02, 5.97) -
      12 * sweep(t, 5.68, 6.54, 6.71, 7.27) +
      23 * sweep(t, 8.05, 8.97, 10.07, 10.86) -
      19 * sweep(t, 11.83, 12.81, 14.05, 15.01) +
      12 * sweep(t, 14.57, 15.26, 15.63, 16.21) +
      13 * sweep(t, 18.81, 19.60, 19.73, 20.49) -
      15 * sweep(t, 23.11, 23.69, 23.93, 24.63) +
      19 * sweep(t, 24.42, 25.15, 25.93, 26.95),
    );
  if (trackId === "press")
    return THREE.MathUtils.degToRad(
      21 * sweep(t, 5.65, 6.64, 7.83, 9.01) -
        15 * sweep(t, 9.41, 10.22, 10.87, 11.53) +
        19 * sweep(t, 11.61, 12.56, 13.42, 14.34) +
        13 * sweep(t, 17.8, 18.5, 19.47, 20.85) +
        18 * sweep(t, 23.32, 24.26, 24.82, 26.12),
    );
  if (trackId === "onsen")
    return THREE.MathUtils.degToRad(
      -20 * sweep(t, 5.34, 6.41, 7.14, 8.51) +
        16 * sweep(t, 9.46, 10.32, 11.14, 12.04) -
        22 * sweep(t, 12.97, 14.13, 15.48, 16.52) -
        11 * sweep(t, 16.44, 17.48, 18.16, 19.7) -
        18 * sweep(t, 20.9, 22.1, 23.17, 24.25),
    );
  if (trackId === "yuzu")
    return THREE.MathUtils.degToRad(
      -12 * sweep(t, 1.52, 2.27, 2.86, 3.36) +
        21 * sweep(t, 3.41, 4.92, 6.52, 7.33) +
        17 * sweep(t, 11.36, 11.95, 12.83, 13.79) -
        14 * sweep(t, 15.13, 15.9, 16.48, 16.92) +
        18 * sweep(t, 16.95, 17.54, 19.72, 20.55) -
        11 * sweep(t, 21.17, 21.97, 22.24, 22.65) +
        12 * sweep(t, 22.65, 23.21, 23.55, 24.45),
    );
  if (trackId === "roof")
    return THREE.MathUtils.degToRad(
      23 * sweep(t, 3, 4.6, 6.4, 7) -
        17 * sweep(t, 7.4, 8.7, 9, 9.8) +
        19 * sweep(t, 9.7, 10.7, 11.1, 11.45) +
        22 * sweep(t, 14.5, 15.9, 17.3, 18.7),
    );
  if (trackId === "metro")
    return THREE.MathUtils.degToRad(
      16 * sweep(t, 2, 3.5, 3.9, 4.35) -
        18 * sweep(t, 4.3, 5.35, 6.75, 7.82) +
        18 * sweep(t, 13, 13.8, 14.1, 14.36) -
        19 * sweep(t, 14.4, 15.7, 16.7, 18) -
        17 * sweep(t, 18.2, 19.7, 20.1, 21.5),
    );
  return THREE.MathUtils.degToRad(
    -22 * sweep(t, 3, 5, 7, 9) -
      17 * sweep(t, 9, 10, 10.4, 11.6) +
      19 * sweep(t, 13.7, 15, 16.6, 17.7) -
      16 * sweep(t, 17.22, 17.62, 17.7, 18.03) +
      21 * sweep(t, 19, 20.1, 21.1, 22.7),
  );
}
// Canal walls steepen outside the centre lanes, capped at 25 degrees.
export function pipeAt(t: number) {
  return trackId === "metro"
    ? (sweep(t, 3.65, 4.9, 7.1, 7.94) + sweep(t, 13.2, 14.6, 17.5, 18.7)) *
        (1 - step(t * total, flight.ramp - 30, flight.ramp)) *
        dryWeight(t * total)
    : 0;
}
export function laneHeight(t: number, lane = 0) {
  const a = Math.tan(bank(t));
  return (
    elevation(t) +
    lane * a +
    (pipeAt(t) * (Math.tan((Math.PI * 25) / 180) - Math.abs(a)) * lane * lane) / width
  );
}
export function laneTilt(t: number, lane = 0) {
  const a = Math.tan(bank(t));
  return Math.atan(a + (pipeAt(t) * (Math.tan((Math.PI * 25) / 180) - Math.abs(a)) * 2 * lane) / width);
}
export function centerline() {
  return Array.from({ length: divisions }, (_, i) =>
    curve.getPointAt(i / divisions).setY(elevation(i / divisions)),
  );
}
function junction(t: number) {
  const p = curve.getPointAt(t),
    v = curve.getTangentAt(t);
  return p.addScaledVector(new THREE.Vector3(-v.z, 0, v.x), -7.6);
}
// The service lane peels left and rejoins inside the chicane.
const service = new THREE.CubicBezierCurve3(
  junction(cutIn),
  new THREE.Vector3(fork.a[0], 0, fork.a[1]),
  new THREE.Vector3(fork.b[0], 0, fork.b[1]),
  junction(cutOut),
);
export const cutLength = service.getLength();
export function shortcutHeight(u: number) {
  if (trackId === "maki") return fork.rise * step(u, 0.17, 0.83);
  if (trackId === "tilt") {
    // Drop just beneath the brass turn, then kick up to the launcher.
    return 5 - 3 * step(u, 0.17, 0.37) + (fork.rise + 3) * step(u, 0.37, 0.92);
  }
  if (trackId === "loom") {
    // Climb the spindle's first turn and then drop gently onto the backstretch.
    return 12 + (fork.rise + 2) * step(u, 0.20, 0.65) - 2 * step(u, 0.65, 0.79);
  }
  if (trackId === "ice") {
    // Leave both mouths level until the two ribbons have peeled apart.
    return 6 + fork.rise * step(u, 0.21, 0.79);
  }
  // Level seams leave room for a clean merge at both ends of the dog-ear.
  if (trackId === "press") {
    // Broader shoulders keep the chase camera below the horizon on ascent.
    return (
      fork.rise * THREE.MathUtils.smoothstep(u, 0.12, 0.635) -
      4 * THREE.MathUtils.smoothstep(u, 0.635, 0.84)
    );
  }
  if (trackId === "onsen") {
    // Drop a shallow trough between level mouths. Both railings are
    // clear of the main deck before the chute starts changing height.
    return 12 + fork.rise * step(u, 0.17, 0.4) + (6 - fork.rise) * step(u, 0.41, 0.845);
  }
  if (trackId !== "tokyo")
    return (
      THREE.MathUtils.lerp(laneHeight(cutIn, -7.6), laneHeight(cutOut, -7.6), step(u, 0.14, 0.84)) +
      fork.rise * (step(u, 0.04, 0.42) - step(u, 0.52, 0.9))
    );
  return (
    15 +
    fork.rise * step(u, 0.09, 0.34) -
    (20 - elevation(cutOut)) * step(u, 0.34, 0.813) -
    7.6 * Math.tan(bank(cutOut)) * step(u, 0.7, 1)
  );
}
export function shortcutPoint(u: number, out?: THREE.Vector3) {
  u = THREE.MathUtils.clamp(u, 0, 1);
  return service.getPointAt(u, out).setY(shortcutHeight(u));
}
export function padDistances(length: number) {
  if (trackId === "maki") return [315, 477, 765, 831, 1097, 1235, 1387];
  if (trackId === "tilt") return [375, 463, 663, 777, 906, 1162, 1286];
  if (trackId === "loom") return [140, 445, 713, 837, 1005, 1158, 1340];
  if (trackId === "ice") return [462, 631, 765, 1037, 1337, 1438];
  if (trackId === "press") return [277, 412, 603, 742, 1031, 1379];
  if (trackId === "onsen") return [94, 432, 602, 844, 1005, 1326];
  if (trackId === "yuzu") return [182, 397, 750, 1002, 1312];
  if (trackId === "roof") return [97, 370, at(11.5) * length, at(17.8) * length];
  if (trackId === "metro") return [at(4), at(6.44), at(11.48), at(14.5)].map((t) => t * length);
  return [0.113, 0.24, 0.477, 0.816].map((t) => t * length);
}
export const padLanes = {
  maki: [-1.8, 0, 3.1, -4.8, 1.7, -3.2, 3.7],
  tilt: [-2.3, 1.4, -3.7, 2.8, 1.1, 4, -3.1],
  loom: [0, -2.7, 3.5, 1.6, -3.8, 4.3, -2.4],
  ice: [-2.8, 4.1, 0, -2.4, 3.5, -2.1],
  press: [2.4, -2.8, 4.2, 0, 3.8, -2.4],
  onsen: [-2.6, 3, -2.5, 4.5, 0, -3],
  yuzu: [2.8, 0, -4.5, 4.5, -2],
  metro: [-3, 5, -6, 3],
  tokyo: [-4, 4, 0, -3],
  roof: [-4, 4, 0, -3],
}[trackId];
export function hazards(length: number) {
  if (trackId === "maki")
    return [
      [364, 5.7],
      [366, 4],
      [797, -5.1],
      [1121, -4.7],
      [1177, 4.8],
      [1294, -6.2],
      [1296, -4.5],
      [1362, 5.7],
    ].map(([distance, lane]) => ({ distance, lane }));
  if (trackId === "tilt")
    return [
      [412, -4.7],
      [447, 4.7],
      [738, 4.8],
      [793, -3.9],
      [795, -5.9],
      [1178, 1.8],
      [1238, 4.5],
      [1308, -4.9],
    ].map(([distance, lane]) => ({ distance, lane }));
  if (trackId === "loom")
    return [
      [476, 5.2],
      [806, -4.3],
      [883, 5.5],
      [885, 3.8],
      [1032, 4.8],
      [1114, -4.4],
      [1266, 4.5],
      [1269, 6.2],
    ].map(([distance, lane]) => ({ distance, lane }));
  if (trackId === "ice")
    return [
      [428, 4.5],
      [510, -4.9],
      [684, 4.6],
      [686, 6.4],
      [731, -5.8],
      [1059, 5.4],
      [1374, -4.8],
    ].map(([distance, lane]) => ({ distance, lane }));
  if (trackId === "press")
    return [
      [367, 3.9],
      [369, 5.6],
      [560, -4.6],
      [665, 5.4],
      [667, 3.7],
      [1007, -5.2],
      [1310, 5.4],
      [1434, -4.3],
    ].map(([distance, lane]) => ({ distance, lane }));
  if (trackId === "onsen")
    return [
      [386, -4.7],
      [388, -6.3],
      [567, 5.6],
      [731, -5.6],
      [755, 4.2],
      [919, -3.4],
      [921, -5.2],
      [1283, 5.1],
    ].map(([distance, lane]) => ({ distance, lane }));
  if (trackId === "yuzu")
    return [
      [270, 4.8],
      [273, 6.35],
      [329, -4.2],
      [783, 3.8],
      [785, 5.5],
      [1355, -5],
    ].map(([distance, lane]) => ({ distance, lane }));
  if (trackId !== "tokyo")
    return (
      trackId === "roof"
        ? [
            [6.23, 4.1],
            [6.29, 5.2],
            [9, -4.9],
            [10.62, 5.6],
            [16, 4.1],
            [16.06, 5.7],
            [18.9, -3.6],
          ]
        : [
            [5.62, 7],
            [5.68, 5.48],
            [7.2, -4.4],
            [15.63, 6],
            [15.7, 7.3],
            [14.92, -5],
          ]
    ).map(([i, lane]) => ({ distance: length * at(i), lane }));
  return [
    [0.164, 3.6],
    [0.166, 5.5],
    [0.218, -3.8],
    [0.22, -5.6],
    [0.663, 2.2],
    [0.665, 4],
    [0.878, -2.8],
  ].map(([t, lane]) => ({ distance: length * t, lane }));
}

export const itemRows = {
  maki: [296, 448, 743, 817, 1076, 1201, 1322].map((d) => d / total),
  tilt: [355, 456, 654, 755, 885, 1153, 1267].map((d) => d / total),
  loom: [86, 426, 693, 858, 972, 1182, 1314].map((d) => d / total),
  // Keep the first three apexes clear of opening item strikes.
  ice: [272, 404, 538, 653, 743, 1017, 1304, 1410].map((d) => d / total),
  press: [263, 445, 534, 700, 1061, 1330, 1463].map((d) => d / total),
  onsen: [58, 362, 476, 648, 804, 974, 1260].map((d) => d / total),
  yuzu: [84, 219, 359, 815, 968, 1288].map((d) => d / total),
  tokyo: [0.125, 0.248, 0.626, 0.869],
  roof: [80 / total, 343 / total, at(6.5), at(10.55), at(15.2), at(19)],
  metro: [80 / total, 200 / total, at(7), at(12.6), at(15.5), at(16.8)],
}[trackId];
export const tunnel = [at(8.75), at(12.25)];
export function trainAt(seconds: number, lap = 1, target = { head: 0, tail: 0, lane: 0 }) {
  if (trackId !== "metro") return null;
  const nose = tunnel[1] * total + 32 - THREE.MathUtils.euclideanModulo(seconds + 2, 10) * 54;
  const head = Math.max(tunnel[0] * total, nose),
    tail = Math.min(tunnel[1] * total, nose + 73.6);
  if (head >= tail) return null;
  target.head = head;
  target.tail = tail;
  target.lane = lap >= 3 ? 6.5 : 0;
  return target;
}
export const trainNose = (seconds: number) =>
  tunnel[1] * total + 32 - THREE.MathUtils.euclideanModulo(seconds + 2, 10) * 54;
