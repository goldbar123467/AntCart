import { circuits } from "../../game/simulation/roster";
import { ticketMap, tapeIcon } from "./stamps";
import "./nightRun.css";

const flag = `<path d="M3 3H6V29H3ZM9 4H28V20H9Z" fill="currentColor"/>
  <path fill="var(--acid)" d="M10 5H15V9.5H10ZM21 5H26V9.5H21ZM15 9.5H21V14H15ZM10 14H15V18.5H10ZM21 14H26V18.5H21Z"/>`;
const spanner = `<path d="M28 4C24 1 16 3 14 9V13L3 23Q0 26 4 29T10 28L20 17C28 19 31 11 30 7L24 12L20 8Z"/>
  <circle cx="7" cy="25" r="2" fill="var(--ink)"/>`;
const shop = `<path fill-rule="evenodd" d="M2 12H30L27 4H5ZM5 14H27V28H5ZM9 16V22H16V16ZM19 16V28H24V16Z"/>`;
const mixer = `<path d="M2 6H7V3H12V6H30V9H12V12H7V9H2ZM2 15H20V12H25V15H30V18H25V21H20V18H2ZM2 24H10V21H15V24H30V27H15V30H10V27H2Z"/>`;
function icon(content: string) {
  return `<svg aria-hidden="true" class="menu-print" viewBox="0 0 32 32" fill="currentColor">${content}</svg>`;
}

/** With hardware acceleration off, the processor draws every pixel and even a
 * fast PC crawls. No graphics setting fixes that, so say where the switch is. */
export function warnSoftwareDrawing(start: HTMLElement) {
  const note = document.createElement("p");
  note.className = "soft-draw";
  note.setAttribute("role", "status");
  const title = document.createElement("b");
  title.textContent = "Your graphics card is not being used.";
  note.append(
    title,
    " Turn on hardware acceleration in your browser's system settings, then restart the browser.",
  );
  start.append(note);
}

export interface StartScreenOptions {
  onStart: () => void;
  onStory?: () => void;
  onStore: () => void;
  onOptions: () => void;
  onCourse: () => void;
  name: string;
}

export function setStoryProgress(start: HTMLElement, race?: number) {
  const label = start.querySelector("[data-action=story] span");
  if (label) label.textContent = !race ? "Story" : race > 9 ? "Champion" : `Continue · Race ${race}/9`;
}

export function createStartScreen(opts: StartScreenOptions) {
  const el = document.createElement("div");
  el.className = "ac-screen ac-start" + (opts.onStory ? " has-story" : "");
  const circuit = circuits.find((c) => c.name === opts.name);
  el.innerHTML = `<div class="launch">
    <div class="wordmark"><img src="/assets/logo.webp" alt="AntCarts"><span>NIGHT RUN</span></div>
    <nav aria-label="Main menu">
      ${opts.onStory ? `<button class="story-entry" data-action="story">${tapeIcon}<span>Story</span><i>››</i></button>` : ""}
      <button class="go" data-action="start">${icon(flag)}Quick race <i>››</i></button>
      <button data-action="circuit">${icon(spanner)}Tab 13 · Garage <small>${tapeIcon} Trial</small><i>›</i></button>
      <button data-action="store">${icon(shop)}Pit shop <i>›</i></button>
      <button data-action="options">${icon(mixer)}Settings <i>›</i></button>
    </nav>
  </div>
  <div class="race-tag">${circuit ? ticketMap(circuit.id) : ""}<span>GRID 08 &nbsp; // &nbsp; 03 LAPS</span><b></b><em class="record"></em></div>
  <div class="controls"><kbd>WASD</kbd> Drive &nbsp; <kbd>Shift</kbd> Drift &nbsp; <kbd>Space</kbd> Item &nbsp; <kbd>Esc</kbd> Pause</div>`;
  el.querySelector(".race-tag b")!.textContent = opts.name;
  if (opts.onStory) el.querySelector("[data-action=story]")!.addEventListener("click", opts.onStory);
  el.querySelector("[data-action=start]")!.addEventListener("click", opts.onStart);
  el.querySelector("[data-action=circuit]")!.addEventListener("click", opts.onCourse);
  el.querySelector("[data-action=store]")!.addEventListener("click", opts.onStore);
  el.querySelector("[data-action=options]")!.addEventListener("click", opts.onOptions);
  return el;
}
