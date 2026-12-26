import type { TrailRun } from "../../game/simulation/trailRun";
import type { KoiCurrent } from "../../game/simulation/koiCurrent";
import { highApproach, type SurfacePlan, type Traversal } from "../../game/simulation/surfaces";
import "./surfaceHud.css";

const routeHints = {
  right: "HIGH DECK  →",
  left: "←  HIGH DECK",
  climb: "↑ LIFT TO DECK",
  aligned: "ON HIGH LINE",
};

const wing =
  '<path d="M1 5L21 10L24 6L27 10L47 5L40 15L29 18L24 26L19 18L8 15Z"/><path d="M10 10L19 13M37 10L28 13M24 12V20" stroke="#0a0822" stroke-width="2"/>';
const fan =
  '<path d="M25 13Q14 -5 29 1L33 6L26 14Q49 14 37 24L31 25L25 17Q13 35 10 22L12 16L22 14Z"/><circle fill="#130923" cx="24" cy="15" r="3"/>';
const flag =
  '<path d="M6 4H43L32 15H19L13 24H4L13 11Z"/><path stroke="#0a0822" stroke-width="3" d="M14 7L29 7M17 11H25"/>';
const spool =
  '<path fill-rule="evenodd" d="M3 4H17L23 10V5H39V10H36V20H39V25H23V20H26V17H15L9 11H2L9 7ZM28 10V13H34V10ZM28 17V20H34V17Z"/>';

export function surfaceHud(plan: SurfacePlan, current?: KoiCurrent, trail?: { name: string; goal: string }) {
  const el = document.createElement("div");
  el.className = "flight-dial";
  el.hidden = true;
  el.innerHTML =
    '<div><svg viewBox="0 0 48 28" fill="currentColor"></svg><b></b><span></span></div><small></small><i></i>';
  document.body.appendChild(el);
  const icon = el.querySelector("svg")!,
    caption = el.querySelector("b")!,
    value = el.querySelector("span")!,
    hint = el.querySelector("small")!,
    bar = el.querySelector("i")!;
  const drift = document.querySelector<HTMLElement>("[data-pad=drift] strong")!;
  const hop = document.querySelector<HTMLElement>("[data-pad=drift] span")!;

  let kind = "";
  // Borrow the flight readout while on open road. A landing or a dive
  // always has priority. Keep the finish reminder until there's room.
  let shownAt = -1;
  return (s: Traversal, now: number, challenge?: TrailRun) => {
    const water = s.mode === "water",
      air = s.mode === "air";
    const landed =
      s.mode === "road" && s.d >= plan.flight.end && s.d < plan.flight.end + 32 && s.landed !== "none";
    if (!challenge?.ready) shownAt = -1;
    const road = !water && !air && !s.approach && !landed;
    if (road && challenge?.ready && shownAt < 0) shownAt = now;
    const cue = road && trail && challenge && (challenge.ready ? now < shownAt + 2.8 : now < 2.2);
    const next = cue ? "trail" : water ? "hydro" : air || s.approach ? "glider" : landed ? "landed" : "road";
    if (kind !== next) {
      kind = next;
      el.hidden = next === "road";
      document.body.dataset.surface = kind;
      icon.innerHTML = cue ? spool : water ? fan : landed ? flag : wing;
      drift.textContent = next === "glider" ? "TRICK" : "DRIFT";
      hop.textContent = next === "glider" ? "TAP" : "HOP";
    }
    if (el.hidden) return;
    if (cue) {
      const label = challenge.ready ? "Banked" : "Trail";
      const task = challenge.ready ? "FINISH TO CLAIM" : trail.goal;
      if (caption.textContent !== label) caption.textContent = label;
      if (value.textContent !== trail.name) value.textContent = trail.name;
      if (hint.textContent !== task) hint.textContent = task;
      bar.style.transform = challenge.ready ? "scaleX(1)" : "scaleX(0)";
      return;
    }
    const status = water
      ? "Hydro"
      : landed
        ? s.landed === "clean"
          ? "Clean landing"
          : "Hard landing"
        : s.approach
          ? "Launch"
          : s.upper
            ? "High line"
            : "Glide";
    const metric = water
      ? s.depth.toFixed(1) + " m"
      : landed
        ? s.upper
          ? "High line"
          : s.landed === "clean"
            ? "+Turbo"
            : ""
        : Math.max(0, Math.ceil((s.approach ? plan.flight.start : plan.flight.end) - s.d)) + " m";
    const coarse = document.documentElement.classList.contains("touch-drive");
    const guide =
      air && !s.decision && s.progress >= 0.25
        ? highApproach(s.lane, s.motion.lift, s.rings, plan.highLanding)
        : undefined;
    const note =
      water && current
        ? current.hits >= 2
          ? "KOI RUSH " + current.hits + "/3"
          : current.next === 3
            ? "EXIT RAMP"
            : "GOLD FINS  " + current.hits + "/2"
        : water
          ? coarse
            ? "HOP  /  DRIFT"
            : "E  HOP     SHIFT  DRIFT"
          : landed
            ? ""
            : s.decision
              ? "LEVEL OUT"
              : (guide ? routeHints[guide] : coarse ? "↕ PITCH   ↔ BANK" : "↑ LIFT    ↓ DIVE") +
                "    " +
                s.rings +
                "/" +
                plan.rings.length;
    if (caption.textContent !== status) caption.textContent = status;
    if (value.textContent !== metric) value.textContent = metric;
    if (hint.textContent !== note) hint.textContent = note;
    bar.style.transform = "scaleX(" + (landed ? 1 : s.progress).toFixed(3) + ")";
  };
}
