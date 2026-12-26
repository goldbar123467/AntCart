import { patch } from "../screens/stamps";
import { gearArt } from "../screens/cupArt";
import type { Preview } from "./deck";

// Ink cutouts occupy the same window as the workshop model until the asset
// arrives. They also keep the deck usable without an extra WebGL context.
function reel(x: number, turns: number) {
  return `<g transform="translate(${x} 77)">
    <circle r="${23 + 1.8 * turns}" fill="#150d2d" stroke="#6b3455" stroke-width="3"/>
    <circle r="19" fill="#fff0b2" stroke="#0f0620" stroke-width="4"/>
    <circle r="12" fill="#110625" stroke="#ac706c" stroke-width="5" stroke-dasharray="4 8.55"/>
  </g>`;
}

export function print(item: Preview["item"], progress: number, kart: number) {
  if (item === "badge") return gearArt("rip", true);
  if (item === "box") {
    return `<svg viewBox="0 0 280 174" aria-hidden="true">
      <path fill="#170d31" d="M19 113 76 4 256 47 263 72 205 168 28 138Z"/>
      <path fill="#ffe6a0" d="M24 111 79 10 249 50 194 137Z"/>
      <path fill="#ff3357" d="M32 106 82 17 238 54 190 131Z"/>
      <path fill="#7d2e68" d="M32 118 194 143 202 161 34 133Z"/>
      <path fill="#ff8f28" d="M199 142 251 58 256 72 206 157Z"/>
      <path fill="#ffe6a0" d="M111 22 132 25 84 119 63 116Z"/>
      <circle cx="103" cy="69" r="26" fill="#97042e" stroke="#190830" stroke-width="4"/>
      <path fill="#ffab35" d="M89 55 101 67 119 57 113 69 119 76 93 85 96 73Z"/>
    </svg>`;
  }
  if (item !== "cassette") return patch("kart", kart);
  return `<svg viewBox="0 0 280 174" aria-hidden="true">
    <path d="M4 6H269L278 16V167H12L3 156Z" fill="#24113b" stroke="#0b0618" stroke-width="5"/>
    <path d="M5 6H267V155H5Z" fill="#d51e53" stroke="#0b0618" stroke-width="4"/>
    <path d="M6 9H264V15H6ZM6 16H12V139H6Z" fill="#ff9f67"/>
    <path d="M24 19H250V127H24Z" fill="#fff1c6" stroke="#190d28" stroke-width="4"/>
    <path d="M25 21H249V49H25Z" fill="#ff3842"/>
    <path d="M42 29H145M98 39H163M89 119H188" stroke="#1c0b28" stroke-width="5"/>
    <path d="M25 61H247V101H25Z" fill="#21eeff"/>
    <path d="M44 53H227V108H44Z" fill="#472452" stroke="#180c2b" stroke-width="4"/>
    <path d="M102 66H169V86H102Z" fill="#14dffe"/>
    ${reel(81, 9 - progress)}${reel(191, progress)}
    <path d="M45 155 57 130H216L229 155Z" fill="#511236" stroke="#180c2b" stroke-width="3"/>
    <circle cx="78" cy="144" r="5"/><circle cx="197" cy="144" r="5"/>
    <path d="M87 139H182" stroke="#ff6d60" stroke-width="6" stroke-dasharray="3 3"/>
    <path d="M219 1 204 24 243 17 230 33 257 26 237 47 247 52 217 63 225 48 199 56 206 39 180 42Z" fill="#141031"/>
    <path d="M207 24 211 39 229 24 220 47 208 48 198 35Z" fill="#d7fc2f"/>
  </svg>`;
}
