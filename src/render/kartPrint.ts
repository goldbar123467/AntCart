import * as T from "three";
import type { PrintInks } from "./toon";

// Start numbers and decals. A kart model has blank patches for them, made with
// `decal` in scripts/inkform.py. What a patch shows is decided here and drawn in
// the racer's own shader, so eight karts with eight numbers share one small sheet
// and still cost one draw each. The sheet holds distances to an edge instead of a
// picture (scripts/kart-prints.py), which keeps the edge sharp at any size.
// Technique: Chris Green, "Improved Alpha-Tested Magnification", SIGGRAPH 2007.

/** In the order of the sheet. */
export const decals = [
  { id: "checker", name: "Photo Finish" },
  { id: "flames", name: "Hot Head" },
  { id: "noodles", name: "Extra Noodles" },
  { id: "bolt", name: "Loose Wire" },
  { id: "stripes", name: "Go Faster" },
  { id: "kanji", name: "Ant 蟻" },
  { id: "moon", name: "Night Shift" },
  { id: "tape", name: "Quick Fix" },
] as const;
/** Nobody wants mirror writing. All other decals point backwards on both flanks. */
const upright = decals.findIndex((d) => d.id === "kanji");

let sheet: T.Texture | undefined;
/** Settles when the sheet can be drawn. A photographer has to wait for it. */
export let printsReady: Promise<void> = Promise.resolve();

/** One sheet for the whole game. It stays loaded, like the models. */
function printSheet(): T.Texture {
  if (sheet) return sheet;
  sheet = new T.Texture();
  sheet.name = "Kart prints";
  sheet.colorSpace = T.NoColorSpace;
  // The narrowest gap between two shapes survives four halvings.
  sheet.anisotropy = 8;
  if (typeof document !== "undefined") {
    const made = sheet;
    printsReady = new T.ImageLoader().loadAsync("/assets/karts/prints.png").then(
      (image) => {
        made.image = image;
        made.needsUpdate = true;
      },
      () => console.warn("Kart prints did not load. Karts race without numbers."),
    );
  }
  return sheet;
}

const paper = new T.Vector3(...new T.Color("#fff8e6").toArray());
const night = new T.Vector3(...new T.Color("#160f30").toArray());
const spare = ["#7f62f5", "#ff2a55", "#23d3ee", "#ffb02e"].map((c) => new T.Vector3(...new T.Color(c).toArray()));

/** How different two paints look, near enough. */
function apart(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
  return Math.hypot(Math.sqrt(a.x) - Math.sqrt(b.x), 1.4 * (Math.sqrt(a.y) - Math.sqrt(b.y)), 0.8 * (Math.sqrt(a.z) - Math.sqrt(b.z)));
}

/** What one racer has printed on it. It takes the colours of the kart itself, and
 * steps aside to another one where they would vanish on the body. */
export function racerPrint(body?: T.Vector4, trim?: T.Vector4, rim?: T.Vector4) {
  const inks = [paper.clone(), spare[0].clone(), night.clone()];
  const pick = new T.Vector3(-1, -1, -1);
  const palette: PrintInks = { sheet: { value: printSheet() }, pick: { value: pick }, inks: { value: inks } };
  let seen = "";
  return {
    palette,
    set(number: number | null, decal: string | null) {
      const ok = number !== null && Number.isInteger(number) && number >= 0 && number < 100;
      pick.x = ok && number > 9 ? Math.floor(number / 10) : -1;
      pick.y = ok ? number % 10 : -1;
      pick.z = decals.findIndex((d) => d.id === decal);
    },
    /** Follow the paint. Cheap enough for every frame. */
    match() {
      if (!body) return;
      const now = `${body.x},${body.y},${body.z},${trim?.x},${trim?.y},${trim?.z},${rim?.x},${rim?.y},${rim?.z}`;
      if (now === seen) return;
      seen = now;
      const [fill, second] = inks;
      if (trim && apart(trim, body) > 0.42 && apart(trim, night) > 0.6) fill.set(trim.x, trim.y, trim.z);
      else if (apart(paper, body) > 0.3) fill.copy(paper);
      else fill.copy(spare[1]);
      if (rim && apart(rim, body) > 0.42 && apart(rim, fill) > 0.42 && apart(rim, night) > 0.4) second.set(rim.x, rim.y, rim.z);
      else {
        const room = (c: T.Vector3) => Math.min(apart(c, body), apart(c, fill), 0.75);
        second.copy(spare.reduce((best, c) => (room(c) > room(best) + 0.05 ? c : best)));
      }
    },
  };
}

/** `printed` puts the print into `layer` and its cover into `over`. Lengths are in
 * heights of the patch. Without explicit gradients the texture unit would pick a
 * wrong mip level at the borders of a cell. */
export const PRINT = /* glsl */ `
  float printPixel;
  highp vec2 printDx, printDy;
  // Distances to the edges of the three shapes, at a point of a cell on the sheet.
  vec3 printAt(highp vec2 at, vec2 corner, vec2 size, float high) {
    if (at.x < 0. || at.y < 0. || at.x > size.x || at.y > size.y) return vec3(-.12);
    highp vec2 px = vec2(corner.x + at.x, 1024. - corner.y - size.y + at.y);
    return (textureGrad(printSheet, px / 1024., printDx * high / 1024., printDy * high / 1024.).rgb - .502) * .241;
  }
  float printEdge(float d) { return clamp(d / printPixel + .5, 0., 1.); }
  float figure(float n, highp vec2 at) {
    return printAt((at + vec2(.31875, .5)) * 160., vec2(n * 102., 0.), vec2(102., 160.), 160.).r;
  }
  float figures(highp vec2 at) {
    if (printPick.x < 0.) return figure(printPick.y, at);
    return max(figure(printPick.x, at + vec2(.262, 0.)), figure(printPick.y, at - vec2(.262, 0.)));
  }
  void printed(float kind, inout vec3 layer, inout float over) {
    float wide = kind < 2.5 ? 1.3 : kind < 4.5 ? 3.2 : 1.;
    highp vec2 at = vAtlas * vec2(wide, 1.);
    if (kind == 4. && printPick.z != ${upright}.) at.x = wide - at.x;
    printDx = dFdx(vAtlas) * vec2(wide, 1.);
    printDy = dFdy(vAtlas) * vec2(wide, 1.);
    printPixel = max(.0005, .72 * length(vec2(length(printDx), length(printDy))));
    if (kind < 2.5) {
      if (printPick.y < 0.) return;
      at -= vec2(wide * .5, .5);
      // Cut out of thick card: the figure, and its own edge down to the right.
      float d = figures(at + vec2(.018, -.02));
      float side = max(d, max(figures(at + vec2(-.012, .015)), figures(at + vec2(-.04, .05))));
      over = printEdge(side + .045);
      layer = mix(printInks[2], printInks[1], printEdge(side));
      layer = mix(layer, printInks[2], printEdge(d + .026));
      layer = mix(layer, printInks[0], printEdge(d));
      return;
    }
    if (printPick.z < 0.) return;
    vec3 d = kind < 4.5
      ? printAt(at * 160., vec2(mod(printPick.z, 2.) * 512., 160. + floor(printPick.z * .5) * 160.), vec2(512., 160.), 160.)
      : printAt(at * 128., vec2(printPick.z * 128., 800.), vec2(128.), 128.);
    over = printEdge(max(d.r, d.g) + .038);
    layer = mix(printInks[2], printInks[0], printEdge(d.r));
    layer = mix(layer, printInks[1], printEdge(d.g));
    layer = mix(layer, printInks[2], printEdge(d.b));
  }
`;
