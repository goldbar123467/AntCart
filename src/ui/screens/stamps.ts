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

// Portraits of the four drivers and their running gear, for 32px print.
// Paints match PAINTS in scripts/racers.py.
const portrait = (feelers: string, tips: string, tip: string, stem: string, face: string) =>
  `<g stroke="#110922" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke">
   <path fill="none" stroke="#110922" stroke-width="7.4" stroke-linecap="round" d="${feelers}"/>
   <path fill="none" stroke="${stem}" stroke-width="4" stroke-linecap="round" d="${feelers}"/>
   <path fill="${tip}" d="${tips}"/>${face}</g>`;
const masks = [
  // Vex: the visor under a lime V with a cream edge.
  portrait(
    "M23 17 18 9M37 17 43 8",
    "M20 11 13 8 13 1 20 4ZM40 9 42 2 50 1 47 9Z",
    "#c6ff12",
    "#4a4080",
    `<path fill="#7f62f5" d="M9 29C9 18 18 13 30 13S51 18 51 29 42 46 30 46 9 40 9 29Z"/>
     <path fill="#fff1d8" stroke="none" d="M16 14 27 11.6 30 21 33 11.6 44 14 34 30H26Z"/>
     <path fill="#c6ff12" stroke="none" d="M19 14.6 25.4 13 30 26 34.6 13 41 14.6 32.6 29H27.4Z"/>
     <path fill="#110922" stroke="none" d="M8 24 30 28 52 24 50 37 30 40 10 37Z"/>
     <path fill="#d3ff35" stroke="none" d="M12 27 28 31V36L15 34.5ZM48 27 32 31V36L45 34.5Z"/>`,
  ),
  // Bruiser: false eyes on the back of the head, a monocle and a cocktail umbrella.
  portrait(
    "M23 17C19 13 18 9 19 6M41 17C46 13 47 9 46 6",
    "M15.5 9 17 1 24 0 22.5 9ZM49.5 9 48 1 41 0 42.5 9Z",
    "#ffa51e",
    "#4b327c",
    `<path fill="none" stroke="#e8b878" stroke-width="2.4" d="M9 13 13 36"/>
     <path fill="#ff6fa3" d="M0 14Q1 4 9 3 17 3 20 11L15 10 10.5 13 5.5 11Z"/>
     <path fill="#fff6e2" stroke="none" d="M8 4 10.5 12 6 10.500ZM10 4 17 9 14 9.500Z"/>
     <path fill="#4b2f86" d="M11 29C11 18 20 13 32 13S54 18 54 29 45 46 32 46 11 40 11 29Z"/>
     <circle cx="23" cy="29" r="6.5" fill="#fff6e2" stroke="none"/><circle cx="24" cy="29.5" r="3.2" fill="#110922" stroke="none"/>
     <circle cx="41" cy="29" r="8" fill="#fff6e2" stroke="#ffa51e" stroke-width="3.4"/><circle cx="40" cy="29.5" r="3.2" fill="#110922" stroke="none"/>
     <path fill="none" stroke="#ffa51e" stroke-width="2" d="M48 33Q51 39 47 45"/>
     <path fill="#110922" stroke="none" d="M15 20 28 23.5 27 26 14 23ZM50 17 35 20.5 36 23 50 20.500Z"/>`,
  ),
  // Phantom: three arrows up the back, swept ears and the stopwatch.
  portrait(
    "M24 15C20 9 15 7 9 8M36 15C40 9 45 7 51 8",
    "M13 4 2 7 3 14 14 11ZM47 4 58 7 57 14 46 11Z",
    "#35f0ff",
    "#2f58b8",
    `<path fill="#28a9e8" d="M12 25 1 17 16 16ZM48 25 59 17 44 16Z"/>
     <path fill="#eaf2ff" d="M9 28C10 18 19 14 30 14S50 18 51 28C49 37 39 46 30 47 21 46 11 37 9 28Z"/>
     <path fill="none" stroke="#28c8f2" stroke-width="4.2" stroke-linejoin="miter" d="M18 24 30 18 42 24M15.5 32.5 30 25.5 41 31M18 40 30 33.5 36 36.5"/>
     <path fill="#ffb52e" d="M44 25H49V29H44Z"/><circle cx="46.5" cy="37" r="9" fill="#fff6e2" stroke="#110922"/>
     <circle cx="46.5" cy="37" r="7.7" fill="none" stroke="#ffb52e" stroke-width="2.6"/><path fill="none" stroke="#ff2e52" stroke-width="2.6" stroke-linecap="round" d="M46 38 50 34"/>`,
  ),
  // Rebel: a paint brush for a mohawk, goggles, teeth and a warning badge.
  portrait(
    "M19 18 12 11M42 18 48 11",
    "M14 13 6 10 4 1 13 6ZM46 13 46 7 55 5 56 12 51 11Z",
    "#ffd23a",
    "#3a3566",
    `<path fill="#d81f52" d="M20 19 18 8H42L40 19Z"/>
     <path fill="#ffd23a" d="M18 10 17 3 21 5 24 0 27 4 30 0 33 4 36 0 39 5 43 3 42 10 38 12 34 9 30 12 26 9 22 12Z"/>
     <path fill="#ff6a24" d="M9 31C9 20 18 15 30 15S51 20 51 31 42 47 30 47 9 41 9 31Z"/>
     <path fill="#110922" stroke="none" d="M9.5 25H50.500V29H9.500Z"/>
     <g fill="#a996ff" stroke-width="4"><circle cx="21" cy="26" r="6.6"/><circle cx="38" cy="26" r="6.6"/></g>
     <path fill="#fff" stroke="none" d="M17 25 21 21 23 23 19 27ZM34 25 38 21 40 23 36 27Z"/>
     <path fill="#110922" stroke-width="2" d="M14 35Q29 40 41 36 40 44 29 44T14 35Z"/><path fill="#fff6e2" stroke="none" d="M18 37.2 23 38.300V42L19.5 40.500ZM25 38.500H30V41H25ZM32 38.3 37 37.4 36 41 32 41.500Z"/>
     <circle cx="49" cy="38" r="8" fill="#ffb52e"/><path fill="#110922" stroke="none" d="M47 32.500H51L50.3 39H47.700ZM47.5 40.500H50.500V43.500H47.500Z"/>`,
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
  // Smart Toaster: a round loaf, two slices on their way up and the bad reception.
  ["M4 27V17Q4 11 11 11H30Q36 11 36 17V20H60V28H20V31H4ZM9 17V24H19V17ZM40 14H60V17H40Z", "M9 9V4Q6 0 11 0H16Q20 0 18 4V9ZM22 9V3Q19 -1 24 -1H29Q33 -1 31 3V9ZM42 11Q51 1 60 11L57 13Q51 7 45 13ZM11 19H17V22H11Z"],
  // Wheel Clamp: one giant claw over the rear wheel, and what is left of a car.
  ["M2 24 7 20 33 11 36 24ZM0 19H4V31H0ZM24 10 28 5 31 15 25 15Z", "M30 26Q28 4 47 3 64 4 62 24L58 33 57 20Q56 13 47 13 40 13 38 26ZM34 13 40 17 42 14 37 9ZM46 4V12H49V4ZM54 6 51 13 54 14 58 9Z"],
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
