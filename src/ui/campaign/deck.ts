import { cups, type CupId, type CupRun } from "../../game/simulation/cups";
import { circuits } from "../../game/simulation/roster";
import { gearArt } from "../screens/cupArt";
import { portrait } from "./voices";
import type { Part } from "../../game/campaign/workshop";

import yuzu from "../screens/yuzuTicket.svg?no-inline";
import onsen from "../screens/onsenTicket.svg?no-inline";
import press from "../screens/pressTicket.svg?no-inline";
import ice from "../screens/iceTicket.svg?no-inline";
import loom from "../screens/loomTicket.svg?no-inline";
import tilt from "../screens/tiltTicket.svg?no-inline";

export const art: Record<string, string> = { yuzu, onsen, press, ice, loom, tilt };
// Broadcast order follows the championship tapes. Free-play bonus districts
// have no dialogue, crew stamp or playback slot.
export const storyCircuits = cups.flatMap((cup) =>
  cup.tracks.map((id) => ({ ...circuits.find((route) => route.id === id)!, id })),
);
export type Preview = {
  item: "cassette" | "box" | "badge" | "kart" | Part;
  opened?: boolean;
  paint?: string;
  color?: number;
};
export interface Frame {
  picture: string;
  paper: string;
  controls: string;
  preview?: Preview;
}

export function episode(run: CupRun, result = false) {
  const cup = cups.findIndex((c) => c.id === run.id);
  const track = Math.min(2, Math.max(0, run.finishes.length - Number(result)));
  const number = cup * 3 + track;
  const route = storyCircuits[number];
  return { route, number, cup: cups[cup] };
}

export const ordinal = (n: number) => n + (["th", "st", "nd", "rd"][n] ?? "th");

export function key(action: string, label: string, cls = "", attrs = "") {
  return `<button type="button" data-do="${action}" class="${cls}" ${attrs}>${label}</button>`;
}
export const go = (action: string, label: string, disabled = false) =>
  key(action, label, "fm-go", disabled ? "disabled" : "");
export function trackStrip(n: number) {
  return `<span class="fm-meter" aria-hidden="true">${storyCircuits
    .map((_, j) => `<i class="${j === n ? "now" : j < n ? "past" : ""}"></i>`)
    .join("")}</span>`;
}
export function channel(id: CupId, n: number) {
  const title = cups.find((c) => c.id === id)!.name;
  return `<div class="fm-channel">${gearArt(id)}<span>${title}<small>Race ${n + 1} / ${storyCircuits.length} ${trackStrip(n)}</small></span></div>`;
}
export function signal(voice: string, line: string, extra = "", scratches = 0) {
  return `<div class="fm-signal">${portrait(voice, scratches)}<div><b>${voice}${extra}</b>“${line}”</div></div>`;
}

export function cut(id: CupId) {
  return { pirate: "Finish all three races", fold: "Top 3 overall", rip: "1st overall" }[id];
}
export const preview = '<div class="fm-preview" aria-hidden="true"><div></div></div>';
