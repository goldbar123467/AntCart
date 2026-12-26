import type { CupId } from "../../game/simulation/cups";

// A splice of the cassette reels becomes the skull's second eye.
// As on the kart, the other crew flies a manta folded from a sun print.
const pirate = `
<path fill="#fa206f" d="M7 40 57 18 41 17 81 13 140 2 125 21 177 4 151 34 193 22 167 45 196 39 164 73 110 96 136 89 96 117 59 101 6 115 27 93 0 97 29 69 13 56Z"/>
<path fill="#110825" d="M22 49 97 10 87 19 138 6 122 24 163 14 133 38 178 27 148 51 177 47 142 69 163 53 100 97 75 88 29 106 43 88 9 93 37 65Z"/>
<path d="M43 50 123 85M124 29 54 99" stroke="#26efff" stroke-width="7"/>
<path fill="#26efff" d="M37 43 45 41 49 47 44 58 33 58 31 51 37 47ZM115 29 118 19 124 19 126 25 134 27 131 35 121 35ZM117 87 122 77 130 78 130 86 125 88 124 95 117 94ZM49 94 57 98 57 105 49 107 47 100 39 100 41 93Z"/>
<g transform="rotate(-12 87 53)">
<path fill="#fdf0d5" stroke="#110825" stroke-width="4" d="M57 52 61 32 83 20 102 24 118 40 114 67 102 72 98 86 73 86 70 72 58 66Z"/>
<path fill="#110825" d="M61 44 83 53 81 59 65 57ZM86 59 91 67H81ZM78 78H81V86H78ZM85 75H88V86H85ZM92 78H95V86H92Z"/>
<path fill="#110825" d="M72 28 61 8 39 1 61 3 79 26ZM92 25 103 5 121 0 107 11 99 27Z"/>
<circle fill="#110825" cx="102" cy="49" r="15"/>
<circle fill="none" stroke="#fa206f" stroke-width="6" stroke-dasharray="4 4.38" cx="102" cy="49" r="9.3"/>
<circle fill="#ffc8cf" cx="102" cy="49" r="3.4"/></g>
<path fill="#26efff" d="M111 104 144 75 192 60 166 75 175 74ZM14 19 31 28 7 27 25 35 41 29Z"/>`;

const fold = `
<g transform="rotate(-10 105 60)">
<circle fill="#f22b27" cx="103" cy="54" r="51"/>
<path fill="#ffb114" d="M68 83H150L156 79H65ZM64 92H144L148 88H69ZM81 99H129L138 96H76Z"/>
<path fill="#fae8bf" stroke="#181234" stroke-width="4" d="M3 16 80 39 93 16 101 26 110 16 120 40 194 14 166 49 171 61 128 70 101 88 71 70 23 61 31 49Z"/>
<path fill="#d2222e" d="M13 23 80 44 90 64 36 47ZM186 20 120 44 110 64 165 45ZM99 41 118 45 101 84 81 45Z"/>
<path fill="#181234" d="M13 23 62 49 39 46ZM184 22 136 50 163 45ZM101 84 100 51 115 45ZM101 78 112 65 163 46 127 66ZM96 80 74 68 36 47 86 65ZM85 36 96 40 88 42ZM114 36 105 40 113 42Z"/>
<path fill="#ffbc24" d="M34 50 59 63 26 60ZM164 49 142 63 168 59Z"/>
<path fill="#190f30" d="M99 81 128 88 152 81 141 96 184 94 147 105 166 96 133 100 141 88 124 93 102 87 85 107 42 110 77 103Z"/>
<circle cx="100" cy="53" r="9.5" stroke="#191032" stroke-width="3" fill="#ffc121"/>
<path fill="#fff6e1" d="M94 53 101 48 107 53 101 58Z"/>
</g>`;

// Shaved ice folded into a shark mask. Its split tail becomes the pair
// of flippers from the final leg, held together by woven kite streamers.
const rip = `
<path fill="#ff3544" d="M14 29 53 23 31 17 86 18 78 28 56 34 24 39 33 53 4 58 19 45ZM158 65 194 76 166 79 179 96 154 90 149 113 133 95 91 104 110 92Z"/>
<path fill="#ffde3e" d="M32 23 21 16 57 18 76 23 42 24 19 32ZM126 81 187 87 165 91 171 101 154 94 141 98Z"/>
<g transform="rotate(-8 102 60)">
  <path fill="#2052cf" stroke="#091032" stroke-width="4" d="M74 40 94 15 122 3 112 27 127 40Z"/>
  <path fill="#eefeff" d="M79 38 95 17 116 8 103 25 96 40Z"/>
  <path fill="#42e6ff" stroke="#091032" stroke-width="4" d="M61 39 5 23 12 50 28 57 8 61 17 72 62 74ZM138 41 196 24 188 48 166 58 193 61 179 74 135 73Z"/>
  <path fill="#2052cf" d="M14 37 61 49 48 60 19 49ZM54 63 19 64 24 70 51 70ZM186 37 139 49 149 60 181 49ZM149 63 183 64 176 70 151 69Z"/>
  <path fill="#eefeff" d="M8 27 58 42 44 45 21 37ZM191 27 143 43 156 45 182 37Z"/>
  <path fill="#071232" d="M36 45 72 23 114 23 152 34 168 68 139 101 99 109 60 98 34 71Z"/>
  <g class="rip-jaw">
    <path fill="#2052cf" stroke="#091032" stroke-width="4" d="M43 64 70 88 98 95 132 87 157 64 143 94 102 115 56 99Z"/>
    <path fill="#eefeff" d="M48 72 65 80 66 67 77 84 84 72 94 90 100 74 109 89 117 71 123 85 137 68 136 82 151 71 127 94 98 100 71 93Z"/>
    <path fill="#42e6ff" d="M57 89 98 101 141 90 102 112 66 98Z"/>
  </g>
  <path fill="#42e6ff" stroke="#091032" stroke-width="4" d="M34 44 74 24 95 31 117 25 149 33 164 56 143 51 116 64 93 60 75 65 47 54 29 60Z"/>
  <path fill="#2052cf" d="M41 43 89 47 94 59 78 60 53 53ZM106 45 154 39 141 51 113 60 101 54Z"/>
  <path fill="#eefeff" d="M46 41 73 27 92 34 81 46ZM99 36 117 28 148 36 110 42ZM47 55 63 61 63 79ZM67 63 84 60 78 80ZM88 61 103 60 96 73ZM107 61 123 61 114 81ZM129 59 146 53 135 78Z"/>
  <path fill="#071232" d="M41 36 91 48 84 59 58 51ZM111 47 149 35 134 52 113 58Z"/>
  <path fill="#ff3544" d="M56 42 87 50 83 56 66 51ZM113 49 140 41 132 50 115 55Z"/>
  <path fill="#fcf3ce" d="M71 47 81 50 80 54 73 52ZM117 50 126 47 124 52 118 54Z"/>
  <path fill="#2052cf" d="M88 33 104 35 99 55 94 50Z"/>
  <circle fill="#2052cf" stroke="#091032" stroke-width="3" cx="46" cy="62" r="9"/>
  <circle fill="#2052cf" stroke="#091032" stroke-width="3" cx="154" cy="61" r="9"/>
  <path stroke="#eefeff" stroke-width="3" d="M43 68 49 56M151 67 157 55"/>
</g>`;

const art = { pirate, fold, rip } satisfies Record<CupId, string>;
const foilPalette: Record<string, string> = {
  "#fa206f": "#eb8a12",
  "#fdf0d5": "#fffada",
  "#26efff": "#ffcb16",
  "#ffc8cf": "#ffffff",
  "#f22b27": "#d06a0a",
  "#fae8bf": "#fff8cf",
  "#d2222e": "#ffc012",
  "#ffb114": "#fff8ce",
  "#42e6ff": "#ffcc17",
  "#eefeff": "#fff9d7",
  "#2052cf": "#ac5316",
  "#ffde3e": "#fff9d7",
};
export function gearArt(id: CupId, foil = false) {
  const image = foil ? art[id].replace(/#[0-9a-f]{6}/g, (color) => foilPalette[color] ?? color) : art[id];
  return `<svg viewBox="0 0 200 120" aria-hidden="true" class="cup-gear">${image}</svg>`;
}

// A crushed soda pull tab worked into a two-handled cup.
export const tabCup = `<svg viewBox="0 0 42 42" fill="currentColor" aria-hidden="true">
<path fill-rule="evenodd" d="M9 2H33V7H41L38 20 29 24 24 28V33H31L33 39H9L11 33H18V28L13 24 4 20 1 7H9ZM9 11H6L8 17 12 19ZM33 11H36L34 17 30 19ZM21 7C13 7 13 17 21 17S29 7 21 7ZM16 19L18 23H24L26 19Z"/>
</svg>`;
