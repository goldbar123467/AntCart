import type { trails } from "../../game/economy/trails";

export type Trail = (typeof trails)[number];

// Hand-cut silhouettes. Each one carries the same markings as the stream
// from the kart: ribs, equalizer, ticket punches, rind, a carp windsock, offset panels and syrup shavings.
const impressions = {
  tokyo: `<g transform="rotate(-8 80 35)">
    <path d="M14 10L50 33 12 53 20 33Z" fill="var(--a)"/>
    <path d="M24 22 40 33 22 43 32 33Z" fill="var(--c)"/>
    <path d="M37 33H113M60 19 50 33 59 48M76 13 64 33 75 53M92 12 80 33 93 54M105 16 95 33 107 50" fill="none" stroke="var(--b)" stroke-width="5"/>
    <path d="M107 11Q134 14 146 32L128 33 141 41Q125 54 104 55Q116 34 107 11Z" fill="var(--a)"/>
    <circle cx="123" cy="26" r="9" fill="var(--b)"/>
    <path d="M119 22 127 30M119 30 127 22" stroke="#140c2a" stroke-width="3"/>
    <path d="M135 48 129 43 124 51 122 46 115 54Z" fill="var(--b)"/>
  </g>`,
  roof: `<g transform="skewX(-7)">
    <path stroke="var(--a)" stroke-width="7" d="M14 31V40M25 22V49M36 12V58M47 27V44M58 16V55M69 6V64M80 14V55M91 24V43"/>
    <path stroke="var(--b)" stroke-width="7" d="M14 31V34M25 22V27M36 12V19M47 27V32M58 16V21M69 6V12M80 14V20M91 24V28"/>
    <circle cx="120" cy="35" r="28" stroke="var(--c)" fill="#100b25" stroke-width="3"/>
    <path d="M100 46A23 23 0 0 1 123 12M140 25A23 23 0 0 1 119 58" fill="none" stroke="var(--a)" stroke-width="4"/>
    <circle cx="120" cy="35" r="14" fill="var(--b)"/>
    <path d="M116 28 128 35 116 42Z" fill="#0f0a22"/>
  </g>`,
  metro: `<g transform="rotate(-9 80 35)">
    <path fill="none" stroke="var(--a)" stroke-width="4" d="M9 18H98M23 48H95"/>
    <path stroke="var(--b)" stroke-width="5" d="M19 14 34 52M36 14 51 52M53 14 68 52"/>
    <path fill="var(--a)" stroke="#100b2a" stroke-width="3" d="M61 12H143V28Q131 36 143 43V59H61V43Q74 35 61 28Z"/>
    <path stroke="#110c2a" stroke-width="3" stroke-dasharray="4 4" d="M118 12V59"/>
    <path d="M74 31H96L91 22H97L110 35 96 49H89L96 39H74Z" fill="#120b27"/>
    <circle cx="127" cy="36" r="5" fill="#120b27"/>
  </g>`,
  yuzu: `<g transform="rotate(-5 80 35)">
    <path fill="var(--a)" d="M13 23Q72 7 75 28Q75 46 29 43Q14 42 15 54Q16 73 80 58L59 50Q105 41 96 23Q88 3 13 23Z"/>
    <path fill="var(--b)" d="M25 24Q86 12 81 32Q54 57 24 47Q41 58 67 54L81 58Q34 68 19 54Q14 46 30 44Q91 31 68 25Q51 19 25 24Z"/>
    <path fill="var(--c)" d="M87 12A35 35 0 1 0 145 49Z"/>
    <path fill="var(--b)" d="M89 19A29 29 0 1 0 137 50Z"/>
    <path stroke="var(--c)" stroke-width="3" d="M114 34 84 37M114 34 96 60M114 34 119 64"/>
    <path fill="var(--b)" d="M120 26Q125 7 147 9Q137 26 120 26Z"/>
    <circle cx="106" cy="14" r="4" fill="var(--a)"/>
  </g>`,
  onsen: `<g transform="rotate(-6 80 35)">
    <path fill="var(--a)" d="M7 6Q22 9 42 23Q97 0 139 16L140 52Q92 65 42 42Q17 56 3 53L27 33Z"/>
    <path fill="var(--b)" d="M22 18 45 29Q94 13 123 14L121 22Q76 19 44 35ZM13 50 38 37Q81 49 129 43L129 52Q79 55 39 41Z"/>
    <path fill="none" stroke="var(--c)" stroke-width="3.5" d="M60 25Q48 33 60 42M75 21Q62 27 75 34Q62 40 75 46M90 19Q77 25 90 33Q77 40 90 48M104 17Q90 24 104 33Q90 40 104 49"/>
    <circle cx="118" cy="28" r="11" fill="var(--c)"/>
    <circle cx="120" cy="28" r="7" fill="#11072a"/>
    <circle cx="122" cy="25" r="2.5" fill="white"/>
    <ellipse cx="140" cy="34" rx="5" ry="18" fill="#11072a" stroke="var(--c)" stroke-width="3"/>
  </g>`,
  press: `<g transform="rotate(-8 75 35)">
    <path d="M8 14H54L43 50H3Z" fill="var(--a)"/>
    <path d="M5 23H41L26 32H8ZM10 38H35L16 42H5Z" fill="#1c0a3a"/>
    <path d="M36 8H89L79 55H25Z" fill="var(--b)" stroke="#110b2b" stroke-width="3"/>
    <path d="M37 17L60 25 83 15 63 41 47 36Z" fill="#160d31"/>
    <path d="M45 24L58 30 59 34 50 30ZM66 28L76 22 70 30 65 34Z" fill="#fff8d4"/>
    <path d="M79 4H140L130 64H65Z" fill="var(--a)" stroke="#10092b" stroke-width="4"/>
    <path d="M104 12L110 26 145 16 119 35 137 51 113 44 99 65 97 43 70 53 89 35 69 22 96 26Z" stroke="#1c0b2e" stroke-width="4" fill="var(--c)"/>
    <path d="M100 33H107M97 38H101M105 38H110M112 33H115M91 33H95" stroke="#1c0b2e" stroke-width="3"/>
    <circle cx="89" cy="13" r="2" fill="#1c0b2e"/><circle cx="82" cy="17" r="2" fill="#1c0b2e"/>
    <path d="M3 57H62M24 63H56" stroke="var(--b)" stroke-width="3"/>
  </g>`,
  ice: `<g transform="rotate(-7 76 35)">
    <path fill="var(--b)" d="M5 26 86 19 111 48 94 52 76 31ZM23 46 89 38 100 48 28 53Z"/>
    <path fill="var(--a)" d="M10 8 106 20 125 44 62 29 80 28ZM23 35 76 33 94 47 61 42 66 48ZM19 53 104 49 115 57 71 60 76 55Z"/>
    <path fill="var(--b)" d="M72 58 107 45 140 12 143 32 125 52 101 61Z"/>
    <path fill="var(--a)" d="M136 5 140 28 122 43 128 30 103 49 88 51 111 35 101 36Z"/>
    <path fill="var(--c)" d="M133 11 126 27 110 31ZM68 29 40 16 91 22ZM75 5 79 14 92 15 80 17 78 24 75 17 65 15 74 13ZM141 38 143 46 151 47 143 50 141 60 139 50 130 48 139 46Z"/>
  </g>`,
  loom: `<g transform="rotate(-6 76 35)">
    <path fill="var(--a)" d="M8 13 21 25Q48 9 101 31L99 23Q35 2 24 17ZM6 58 33 45Q53 63 82 41L109 38 99 49Q47 73 31 56Z"/>
    <path fill="var(--c)" d="M13 32Q44 22 64 39L106 26 103 35 63 47Q37 30 13 39Z"/>
    <path fill="var(--b)" d="M58 5 89 16 101 7 116 18 145 8 132 34 148 41 115 51 110 62 99 55 85 61 83 52 57 42 71 34Z"/>
    <path fill="var(--a)" d="M65 13 91 22 101 13 112 22 138 14 126 34 140 40 111 46 106 56 100 51 90 56 88 46 67 41 77 32Z"/>
    <path fill="#1c0f39" d="M68 16 98 28 96 38 81 34ZM105 28 135 18 126 32 108 39ZM91 43 102 36 112 43 102 49Z"/>
    <path fill="#fffada" d="M79 24 94 29 91 33 86 31ZM111 30 125 23 119 31 113 33Z"/>
    <path fill="var(--c)" d="M78 39 89 42 86 49ZM115 42 126 38 119 48ZM97 20 101 15 106 20 101 25Z"/>
  </g>`,
  tilt: `<g transform="rotate(-8 76 35)">
    <path fill="var(--a)" d="M3 6 85 13 59 21 121 13 107 32 148 39 132 55 82 57 103 50 17 45 70 34 26 24 50 24Z"/>
    <path fill="var(--b)" d="M42 15 119 24 127 50 60 43 80 36 35 29 76 28ZM7 59 78 46 59 54Z"/>
    <g transform="translate(119 34)">
      <circle r="26" fill="#15114a" stroke="var(--a)" stroke-width="4"/>
      <path fill="var(--c)" d="M-24-1Q-19-27 5-23L-9-16-17 3ZM-19 12Q11 6 20-10L24 4Q13 22-10 20Z"/>
      <path fill="#fffdee" d="M-19-10-3-21 11-21-4-15-10-6ZM-9 13 22-3 18 10 9 16ZM9-33 12-23 25-19 13-15 10-2 6-15-7-19 6-23Z"/>
    </g>
    <circle cx="68" cy="31" r="12" fill="#1a1843" stroke="var(--a)" stroke-width="3"/>
    <path fill="var(--c)" d="M58 29Q60 19 74 22L66 25 63 30ZM64 39 77 30Q79 39 64 39Z"/>
  </g>`,
  maki: `<g transform="rotate(-6 76 35)">
    <path fill="var(--b)" d="M4 22 53 12 105 24 49 19ZM15 65 42 50 113 41 69 55Z"/>
    <path fill="var(--a)" d="M6 7Q61 9 82 27L111 21 143 3 141 18 128 35 146 48 147 64 103 45 75 46 15 59 38 40 9 33 49 29Z"/>
    <path fill="var(--c)" d="M34 15 66 30 53 36 28 33 54 29ZM44 45 72 32 67 19 80 28 81 35 64 43ZM87 24 91 31 80 43 96 36 98 30Z"/>
    <path fill="#1b1036" d="M100 20 112 17 118 27 115 50 101 43 106 30Z"/>
    <path fill="var(--c)" d="M116 25 139 8 130 21 116 31ZM121 39 142 50 143 58Z"/>
    <path fill="var(--b)" d="M3 47 17 41 11 48ZM85 9 105 8 94 14ZM83 61 116 54 111 64Z"/>
  </g>`,
} satisfies Record<Trail["track"], string>;

export function trailPrint(t: Trail) {
  const [a, b, c] = t.inks;
  return `<svg viewBox="0 0 152 70" style="--a:${a};--b:${b};--c:${c}" aria-hidden="true">
    <path class="wake-dash" fill="none" stroke-width="2" stroke="var(--a)" d="M0 15H83M0 36H143M12 56H80"/>
    <g class="wake-mark">${impressions[t.track]}</g>
  </svg>`;
}
