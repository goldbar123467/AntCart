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

// Stencilled masks and running gear from the turntable, drawn for 32px print.
const masks = [
  `<path fill="#29234c" d="M17 18 13 6 5 3 16 3 22 17 35 17 44 3 56 2 46 7 40 20 56 17 48 27 44 40 30 47 16 40 12 27 4 17Z"/>
   <path fill="#14f1ff" d="M9 19 30 25 51 19 49 23 30 29 12 23ZM22 37 38 37 30 41Z"/>
   <path fill="#d8ff00" d="M14 26 30 31 46 26 44 32 30 35 16 32Z"/> `,
  `<path fill="#232144" d="M14 16 10 4 14 0 20 14H37L43 4 55 1 46 8 43 15 55 20 50 37 38 45 30 40 22 45 10 37 5 20Z"/>
   <path fill="#ff6534" d="M5 17 15 13 9 24 13 35 2 27ZM55 17 45 13 51 24 47 35 58 27Z"/>
   <path fill="#ffbb38" d="M14 21 27 27 26 33 15 30ZM46 21 33 27 34 33 45 30Z"/>
   <path fill="#edfbff" d="M12 33 18 34 26 40 24 46 14 41ZM48 33 42 34 34 40 36 46 46 41ZM38 13 23 36 28 35 42 14Z"/>`,
  `<path fill="#b4bfee" d="M13 21 21 11 33 2 46 1 26 11 22 16 34 14 46 5 60 3 48 9 43 16 48 22 57 18 40 37 30 46 18 34 4 19Z"/>
   <path fill="#070929" d="M10 19 30 25 50 19 45 32 30 39 15 32Z"/>
   <path fill="#03ffeb" d="M13 23 30 28 47 23 43 28 30 33 17 28Z"/>
   <path fill="white" d="M16 19 22 13 35 14 30 22Z"/>`,
  `<path fill="#ff542d" d="M15 18 12 2 16 0 21 14 35 16 41 4 47 1 43 12 41 16 49 25 45 37 30 46 14 36 10 26Z"/>
   <path fill="#0a0e36" d="M8 18 20 12 31 18 43 15 50 22 45 34 30 42 13 34Z"/>
   <path fill="#736dff" d="M11 20 21 15 27 20 23 26 13 24ZM31 21 42 18 47 22 42 28 32 26Z"/>
   <path fill="white" d="M13 28 27 33 23 36ZM46 29 33 33 36 37Z"/>
   <path fill="#ffc54b" d="M13 7H19V11H13ZM38 8H45V12H38Z"/>`,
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
