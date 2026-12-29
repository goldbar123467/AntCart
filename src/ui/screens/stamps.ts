import { CatmullRomCurve3, Vector3 } from "three";
import type { circuits } from "../../game/simulation/roster";
import { layouts } from "../../render/courses";

type Track = (typeof circuits)[number]["id"];

export const tickets = {
  tokyo: {
    tip: "Catch the fire escape, then dive left for the express cut.",
    color: "#ff6b90",
  },
  roof: {
    tip: "Bank right after the first steam ring to catch the high deck.",
    color: "#28eefe",
  },
  metro: {
    tip: "Take the left fork to dodge the midnight express.",
    color: "#ffba54",
  },
  yuzu: {
    tip: "Slip left after the citrus rings to cut the crown bend.",
    color: "#ff9d24",
  },
  onsen: {
    tip: "Take the left bamboo chute after the hot spring.",
    color: "#ff6748",
  },
  press: {
    tip: "Print all three colors on the straight. Cut left into the folded gutter.",
    color: "#ff287e",
  },
  ice: {
    tip: "Slide twice on the opening ice. Stay left to take the chisel cut.",
    color: "#ff1961",
  },
  loom: {
    tip: "Pitch up through the kites. Hook left after the indigo bath.",
    color: "#ffc52e",
  },
  tilt: {
    tip: "Graze two pinballs, then stay left out of the water for Drain Cut.",
    color: "#ff621f",
  },
  maki: {
    tip: "Switch left, right, left. Hold left for Wasabi Cut.",
    color: "#ff6145",
  },
} as const satisfies Record<
  Track,
  {
    tip: string;
    color: string;
  }
>;

const traces = new Map<Track, { length: number; start: string; road: string; cuts: string[] }>();
/** Pocket-size ink trace of the live layout, in race minimap orientation. One
 * stroke is the main road, the dashed ones are its branches. */
export function trace(id: Track) {
  const known = traces.get(id);
  if (known) return known;
  const { points, forks } = layouts[id];
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)), true, "centripetal");
  curve.arcLengthDivisions = 1200;
  const length = curve.getLength();
  const loop = curve.getSpacedPoints(110).slice(0, -1);
  const cuts = forks.map((f) => [
    curve.getPointAt(f.entry / length),
    ...f.via.map(([x, z]) => new Vector3(x, 0, z)),
    curve.getPointAt(f.exit / length),
  ]);
  const all = [...loop, ...cuts.flat()];
  const span = (axis: "x" | "z") => [Math.min(...all.map((p) => p[axis])), Math.max(...all.map((p) => p[axis]))];
  const [x0, x1] = span("x"),
    [z0, z1] = span("z");
  const scale = Math.min(98 / (x1 - x0), 64 / (z1 - z0));
  const pen = (p: Vector3) =>
    `${(56 + (p.x - (x0 + x1) / 2) * scale).toFixed(1)} ${(39 + (p.z - (z0 + z1) / 2) * scale).toFixed(1)}`;
  const made = {
    length: Math.round(length),
    start: "M" + pen(loop[0]),
    road: "L" + loop.slice(1).map(pen).join(" ") + "Z",
    cuts: cuts.map((cut) => "M" + new CatmullRomCurve3(cut, false, "centripetal").getPoints(18).map(pen).join(" ")),
  };
  traces.set(id, made);
  return made;
}

export function ticketMap(id: Track) {
  const { start, road, cuts } = trace(id),
    { color } = tickets[id];
  const loop = start + road;
  return `<svg class="ticket-map" viewBox="0 0 112 78" fill="none" stroke-linejoin="round" aria-hidden="true">
    <path d="${loop}" stroke="#0b071c" stroke-width="10"/>
    <path d="${cuts.join("")}" stroke="${color}" stroke-width="4" stroke-dasharray="6 3"/>
    <path d="${loop}" stroke="currentColor" stroke-width="4.6"/>
    <path d="${start}m-6 -7 15 7 -15 7z" fill="${color}" stroke="#0b071c" stroke-width="2"/>
  </svg>`;
}

export const tapeIcon = `<svg class="tape" viewBox="0 0 44 30" fill="currentColor" aria-hidden="true">
  <path fill-rule="evenodd" d="M0 0H44V30H0ZM6 5H38V19H6ZM10 27L13 22H31L34 27Z"/>
  <path d="M18 11H26V13H18Z"/>
  <g fill="none" stroke="currentColor" stroke-width="3.4"><circle cx="13" cy="12" r="3.5"/><circle cx="31" cy="12" r="3.5"/></g>
</svg>`;

// Head-on portraits of the four drivers and their running gear, for 32px print.
// Paints match PAINTS in scripts/racers.py.
const portrait = (feelers: string, tips: string, tip: string, stem: string, face: string) =>
  `<g stroke="#110922" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke">
   <path fill="none" stroke="#110922" stroke-width="7.4" stroke-linecap="round" d="${feelers}"/>
   <path fill="none" stroke="${stem}" stroke-width="4" stroke-linecap="round" d="${feelers}"/>
   <path fill="${tip}" d="${tips}"/>${face}</g>`;
const masks = [
  portrait(
    "M23 17 18 9M37 17 43 8",
    "M20 11 13 8 13 1 20 4ZM40 9 42 2 50 1 47 9Z",
    "#c6ff12",
    "#6a5ab8",
    `<path fill="#7f62f5" d="M9 29C9 18 18 13 30 13S51 18 51 29 42 46 30 46 9 40 9 29Z"/>
     <path fill="#c6ff12" stroke="none" d="M26 14H34V23H26Z"/>
     <path fill="#110922" stroke="none" d="M8 23 30 27 52 23 50 36 30 39 10 36Z"/>
     <path fill="#d3ff35" stroke="none" d="M12 26 28 30V35L15 33.5ZM48 26 32 30V35L45 33.5Z"/>`,
  ),
  portrait(
    "M19 18C13 14 13 10 15 6M41 18C47 14 47 10 45 6",
    "M11.5 9 13 1 21 1 18.5 9ZM48.5 9 47 1 39 1 41.5 9Z",
    "#ffb52e",
    "#7554b0",
    `<path fill="#64479c" d="M8 28C8 17 18 13 30 13S52 17 52 28 42 45 30 45 8 39 8 28Z"/>
     <path fill="#ffb52e" stroke="none" d="M25 14H35L33 23H27Z"/>
     <path fill="#110922" stroke="none" d="M7 22 30 27 53 22 50 34 30 37 10 34Z"/>
     <path fill="#ffc52e" stroke="none" d="M11 24.5 28 29.5V34L15 32ZM49 24.5 32 29.5V34L45 32Z"/>
     <path fill="#fff6e2" d="M13 36C12 43 18 47 27 46 23 44 21 41 21 37ZM47 36C48 43 42 47 33 46 37 44 39 41 39 37Z"/>`,
  ),
  portrait(
    "M25 15C26 9 30 6 36 5M35 16C37 11 41 9 47 9",
    "M34 2 47 1 38 8ZM45 6 58 7 48 12Z",
    "#35f0ff",
    "#4a6fd6",
    `<path fill="#28a9e8" d="M12 24 3 14 17 17ZM48 24 57 14 43 17Z"/>
     <path fill="#eaf2ff" d="M9 27C10 18 19 14 30 14S50 18 51 27C49 37 39 46 30 47 21 46 11 37 9 27Z"/>
     <path fill="#28c8f2" stroke="none" d="M27.5 15H32.5L30 24Z"/>
     <path fill="#110922" stroke="none" d="M9 25 30 29 51 25C50 31 47 35 44 37L30 36 16 37C13 35 10 31 9 25Z"/>
     <path fill="#4df4ff" stroke="none" d="M13 28 30 31.5 47 28 44 33 30 34 16 33Z"/>`,
  ),
  portrait(
    "M22 17 17 9M38 17 43 8",
    "M11 3H20V11H11ZM40 9 43 1 51 0 47 9Z",
    "#ffe14a",
    "#5b5494",
    `<path fill="#d81f52" d="M22 17 25 7 30 13 36 6 39 17Z"/>
     <path fill="#ff6a24" d="M9 30C9 19 18 14 30 14S51 19 51 30 42 47 30 47 9 41 9 30Z"/>
     <g fill="#9b86ff" stroke-width="4"><circle cx="20.5" cy="25" r="7"/><circle cx="39.5" cy="25" r="7"/></g>
     <path fill="#fff" stroke="none" d="M16 24 20 20 22 22 18 26ZM35 24 39 20 41 22 37 26Z"/>
     <path fill="#fffdf4" stroke-width="2" d="M15 35.5C24 38.5 36 38.5 45 35.5 43 42 37 44 30 44S17 42 15 35.5Z"/>`,
  ),
];

// Side views, nose to the left: solid shapes, and shapes with holes in them.
const parts: readonly (readonly [solid: string, open?: string])[] = [
  ["M2 29 11 22 25 20 37 11 46 14 51 9H44V6H62V10H56L51 19 59 23V29H55L45 25 37 30H22L13 26 8 30Z"],
  // Tape Deck 90: a slab with two reels on the lid and a door that stands open.
  ["", "M1 19 4 16H31L35 9H39L37 16H43L46 3 58 6 55 16H62V28H1ZM11 3a6 6 0 1 0 .01 0ZM11 7.2a1.8 1.8 0 1 1-.01 0ZM25 3a6 6 0 1 0 .01 0ZM25 7.2a1.8 1.8 0 1 1-.01 0Z"],
  // Flint Trike: the matchbox, a very long match, and a paper flame.
  ["M4 16 26 8 30 17 9 25ZM20 28 23 16 19 5 22 4 27 15 41 19V29ZM19 6a3.4 3.4 0 1 0-.01 0ZM41 14Q46 9 52 12L49 5 54 8 56 0 59 8 63 4 62 17 57 18 50 16Z"],
  // Clip Rail: bent wire all round, a paper plane and the emergency exit.
  ["M0 24 12 18 9 27ZM17 27H60V31H15ZM41 17H45V28H41Z", "M9 26 29 6Q32 3 37 3H44V26ZM17 23H40V7H34ZM46 5H62V17H46ZM49 8H59V14H49ZM20 17H36V24H20ZM23 19.4H33V21.6H23Z"],
  // Staple Jaw: the jaw, its teeth, and a binder clip on the back.
  ["M1 13 7 7 27 6 37 14 45 11 56 13 61 19V29H19V20H3ZM3 19H22L20 25 17 20 14 25 11 20 8 25 6 20 4 24ZM45 10H63V14H45Z", "M47 1H53V11H47ZM49 3V9H51V3ZM55 1H61V11H55ZM57 3V9H59V3Z"],
  // Rug Pull: the card over the front axle, the rug, and the line that goes down.
  ["", "M4 11 25 6 26 12 5 17ZM1 27Q-1 19 3 18 4 24 8 26ZM21 15 27 13 31 22H40V29H20ZM25 29H35V36L33 33 31 36 29 33 27 36 25 33ZM32 10 38 2 45 8 50 3 58 11 61 8 62 18 52 17 55 14 50 9 45 14 38 8 35 12Z"],
];
export function patch(key: "driver" | "kart", i: number) {
  const mask = key === "driver";
  const glyph = mask
    ? masks[i]
    : `<g fill="currentColor"><path d="${(parts[i] ?? parts[0])[0]}"/><path fill-rule="evenodd" d="${(parts[i] ?? parts[0])[1] ?? ""}"/></g>
    <g fill="#110922" stroke="currentColor" stroke-width="3"><circle cx="13" cy="28" r="7"/><circle cx="47" cy="27" r="${i === 2 ? 11 : 8}"/></g>
    <circle fill="currentColor" cx="47" cy="27" r="${i === 1 ? 5 : 3}"/>`;
  return `<svg class="g-patch" viewBox="${mask ? "0 0 60 48" : "0 0 64 40"}" aria-hidden="true">${glyph}</svg>`;
}
