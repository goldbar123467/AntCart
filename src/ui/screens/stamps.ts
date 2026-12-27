import type { circuits } from "../../game/simulation/roster";

type Track = (typeof circuits)[number]["id"];

// Pocket-size ink traces of the exported X/Z centerlines, in race minimap
// orientation. One stroke is the main road, the dashed one the service lane.
export const tickets = {
  tokyo: {
    length: 1279,
    start: "M42 46",
    road: "H79 Q102 43 102 59 Q102 72 84 72 Q62 73 62 54 V39 C62 32 70 28 68 18 Q66 6 54 6 C38 6 41 22 26 21 Q10 21 10 33 Q10 46 27 46 Z",
    lane: "M62 36 Q58 26 45 26 L25 22",
    tip: "Catch the fire escape, then dive left for the express cut.",
    color: "#ff6b90",
  },
  roof: {
    length: 1234,
    start: "M45 69",
    road: "H83 Q106 71 106 48 Q106 35 92 36 Q79 37 78 24 C75 2 56 5 47 20 C37 33 30 29 20 28 Q6 27 6 42 C7 51 14 48 18 60 Q21 70 34 69Z",
    lane: "M98 36 C84 46 54 32 32 30",
    tip: "Bank right after the first steam ring to catch the high deck.",
    color: "#28eefe",
  },
  metro: {
    length: 1374,
    start: "M45 23",
    road: "H76 C84 23 88 15 99 21 Q112 30 100 45 Q95 54 84 48 Q79 45 67 45 H48 C24 45 28 61 15 59 Q3 58 7 46 C9 37 22 41 25 30 Q27 23 38 23Z",
    lane: "M93 50 Q63 65 30 50",
    tip: "Take the left fork to dodge the midnight express.",
    color: "#ffba54",
  },
  yuzu: {
    length: 1448,
    start: "M45 61",
    road: "H65C76 60 80 72 92 72Q104 72 106 61C108 49 89 41 87 31C86 17 81 7 70 7C59 6 54 22 43 26C34 30 25 12 14 19C3 25 4 39 19 43C36 49 28 62 42 61Z",
    lane: "M80 14C66 13 55 27 43 27",
    tip: "Slip left after the citrus rings to cut the crown bend.",
    color: "#ff9d24",
  },
  onsen: {
    length: 1413,
    start: "M40 6",
    road: "H78Q100 5 100 23Q100 37 84 35C74 35 68 23 57 23Q46 23 46 34C46 43 62 47 62 58Q62 72 44 72C23 72 13 57 20 36C20 25 2 6 23 6Z",
    lane: "M70 28C64 32 55 36 53 44",
    tip: "Take the left bamboo chute after the hot spring.",
    color: "#ff6748",
  },
  press: {
    length: 1502,
    start: "M38 69",
    road: "H94Q106 69 106 57C106 44 90 48 86 41C80 33 89 21 84 13Q79 5 68 9C55 14 43 27 24 17Q7 11 6 26C7 33 16 37 14 45L10 56Q7 68 20 69Z",
    lane: "M97 67Q104 52 90 45",
    tip: "Print all three colors on the straight. Cut left into the folded gutter.",
    color: "#ff287e",
  },
  ice: {
    length: 1484,
    start: "M38 66",
    road: "C52 69 52 62 62 62C70 62 70 71 79 70C90 70 90 56 101 50Q112 40 100 32Q94 28 86 34C77 41 69 34 68 24Q67 5 42 11Q35 13 27 9C9 4 0 22 13 34Q28 40 20 53Q15 68 38 66Z",
    lane: "M98 49Q105 38 87 35",
    tip: "Slide twice on the opening ice. Stay left to take the chisel cut.",
    color: "#ff1961",
  },
  loom: {
    length: 1406,
    start: "M39 21",
    road: "H48Q57 21 57 32V61Q57 72 67 72Q79 71 78 60C78 52 70 46 79 39Q94 25 73 20C65 19 66 4 53 6Q45 10 36 7C25 5 25 22 35 21Z",
    lane: "M79 37Q82 29 71 21",
    tip: "Pitch up through the kites. Hook left after the indigo bath.",
    color: "#ffc52e",
  },
  tilt: {
    length: 1376,
    start: "M26 65",
    road: "H97Q108 65 106 52C103 45 94 44 90 38C86 32 90 13 73 13C59 13 62 28 52 33C39 37 29 27 13 33C7 36 9 42 6 57Q5 65 18 65Z",
    lane: "M83 17Q75 32 58 26",
    tip: "Graze two pinballs, then stay left out of the water for Drain Cut.",
    color: "#ff621f",
  },
  maki: {
    length: 1455,
    start: "M35 35",
    road: "H94Q106 35 106 22Q106 8 86 8H25Q4 8 7 35V53Q7 70 26 70H40Q50 70 50 61Q50 52 38 52H28Q20 52 20 44Q20 35 29 35Z",
    lane: "M97 33Q103 21 92 10",
    tip: "Switch left, right, left. Hold left for Wasabi Cut.",
    color: "#ff6145",
  },
} as const satisfies Record<
  Track,
  {
    length: number;
    start: string;
    road: string;
    lane: string;
    tip: string;
    color: string;
  }
>;

export function ticketMap(id: Track) {
  const { start, road, lane, color } = tickets[id];
  const loop = start + road;
  return `<svg class="ticket-map" viewBox="0 0 112 78" fill="none" stroke-linejoin="round" aria-hidden="true">
    <path d="${loop}" stroke="#0b071c" stroke-width="10"/>
    <path d="${lane}" stroke="${color}" stroke-width="4" stroke-dasharray="6 3"/>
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

const parts = [
  "M2 29 11 22 25 20 37 11 46 14 51 9H44V6H62V10H56L51 19 59 23V29H55L45 25 37 30H22L13 26 8 30Z",
  "M2 30 6 22 25 20 36 13 48 14 54 21 59 7H62L59 28H53L45 25 36 30H20L13 25 7 31ZM27 8V3H58V8H47V13H43V8Z",
  "M3 28 14 13 30 6 25 13 34 19 50 14 58 22 42 26 25 32 13 24ZM24 9 33 10 29 13Z",
  "M5 22 27 17 34 4H48L54 22H49L45 8H37L32 22 22 32H11V28H21L25 21 9 26ZM21 29H47V33H21Z",
  "M1 30V21H5L9 14 26 13 35 8H47L49 13H59V25L44 22 35 26H23L11 22 9 32ZM18 27H35V33H18Z",
];
export function patch(key: "driver" | "kart", i: number) {
  const mask = key === "driver";
  const glyph = mask
    ? masks[i]
    : `<path d="${parts[i]}" fill="currentColor"/>
    <g fill="#110922" stroke="currentColor" stroke-width="3"><circle cx="13" cy="28" r="7"/><circle cx="47" cy="27" r="${i === 2 ? 11 : 8}"/></g>
    <circle fill="currentColor" cx="47" cy="27" r="${i === 1 ? 5 : 3}"/>`;
  return `<svg class="g-patch" viewBox="${mask ? "0 0 60 48" : "0 0 64 40"}" aria-hidden="true">${glyph}</svg>`;
}
