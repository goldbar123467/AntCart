import type { KoiCurrent } from "../../game/simulation/koiCurrent";
import type { SurfacePlan, Traversal } from "../../game/simulation/surfaces";
import "./surfaceHud.css";

const wing =
  '<path d="M1 5L21 10L24 6L27 10L47 5L40 15L29 18L24 26L19 18L8 15Z"/><path d="M10 10L19 13M37 10L28 13M24 12V20" stroke="#0a0822" stroke-width="2"/>';
const fan =
  '<path d="M25 13Q14 -5 29 1L33 6L26 14Q49 14 37 24L31 25L25 17Q13 35 10 22L12 16L22 14Z"/><circle fill="#130923" cx="24" cy="15" r="3"/>';
const flag =
  '<path d="M6 4H43L32 15H19L13 24H4L13 11Z"/><path stroke="#0a0822" stroke-width="3" d="M14 7L29 7M17 11H25"/>';
export function surfaceHud(plan: SurfacePlan, current?: KoiCurrent) {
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
  return (s: Traversal) => {
    const water = s.mode === "water",
      air = s.mode === "air";
    const landed =
      s.mode === "road" && s.d >= plan.flight.end && s.d < plan.flight.end + 32 && s.landed !== "none";
    const next = water ? "hydro" : air || s.approach ? "glider" : landed ? "landed" : "road";
    if (kind !== next) {
      kind = next;
      el.hidden = next === "road";
      document.body.dataset.surface = kind;
      icon.innerHTML = water ? fan : landed ? flag : wing;
      drift.textContent = next === "glider" ? "TRICK" : "DRIFT";
      hop.textContent = next === "glider" ? "TAP" : "HOP";
    }
    if (el.hidden) return;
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
              : (coarse ? "↕ PITCH   ↔ BANK" : "↑ LIFT    ↓ DIVE") +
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
