import { type PrintRun, inkRequired, inkHalfWidth, stripStarts } from "../../game/simulation/printRun";
import { type ShaveRun, iceEnd, iceStart } from "../../game/simulation/shaveRun";
import { type SailRun, sailReach } from "../../game/simulation/sailRun";
import { type BankShot, strikeRadius, grazeRadius, prize } from "../../game/simulation/bankShot";
import { type Express, plates as stops, target, offset, radius } from "../../game/simulation/sushiRun";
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

// An overprinted masthead. Each earned plate fills its own ink layer.
const plates = ["#05e3ff", "#ff3687", "#ffe02c"];
const impressions = Array.from({ length: 8 }, (_, mask) => {
  const c = (i: number) => (mask & (1 << i) ? plates[i] : "#575476");
  return (
    '<path fill="' +
    c(0) +
    '" d="M2 5L17 10L22 23L7 14Z M6 0L17 7L9 5Z"/>' +
    '<path fill="' +
    c(1) +
    '" d="M46 5L31 10L26 23L41 14Z M42 0L31 7L39 5Z"/>' +
    '<path fill="' +
    c(2) +
    '" d="M16 3L24 8L32 3L24 23Z M16 22L24 25L32 22L24 29Z"/>'
  );
});

const wing =
  '<path d="M1 5L21 10L24 6L27 10L47 5L40 15L29 18L24 26L19 18L8 15Z"/><path d="M10 10L19 13M37 10L28 13M24 12V20" stroke="#0a0822" stroke-width="2"/>';
const fan =
  '<path d="M25 13Q14 -5 29 1L33 6L26 14Q49 14 37 24L31 25L25 17Q13 35 10 22L12 16L22 14Z"/><circle fill="#130923" cx="24" cy="15" r="3"/>';
const flag =
  '<path d="M6 4H43L32 15H19L13 24H4L13 11Z"/><path stroke="#0a0822" stroke-width="3" d="M14 7L29 7M17 11H25"/>';
const spool =
  '<path fill-rule="evenodd" d="M3 4H17L23 10V5H39V10H36V20H39V25H23V20H26V17H15L9 11H2L9 7ZM28 10V13H34V10ZM28 17V20H34V17Z"/>';

export function surfaceHud(
  plan: SurfacePlan,
  current?: KoiCurrent,
  trail?: { name: string; goal: string; award?: string },
  press?: PrintRun,
  shave?: ShaveRun,
  sails?: SailRun,
  balls?: BankShot,
  sushi?: Express,
) {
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
  let mark = -1;
  // Borrow the flight readout while on open road. A landing or a dive
  // always has priority. Keep the finish reminder until there's room.
  let shownAt = -1;
  return (s: Traversal, now: number, challenge?: TrailRun, charge = 0) => {
    const water = s.mode === "water",
      air = s.mode === "air";
    const landed =
      s.mode === "road" && s.d >= plan.flight.end && s.d < plan.flight.end + 32 && s.landed !== "none";
    if (!challenge?.ready) shownAt = -1;
    const road = !water && !air && !s.approach && !landed;
    const playing = road && balls && balls.d >= 0 && (balls.next < 3 || balls.cue > 0);
    const boarding = road && sushi && sushi.d >= 0 && (sushi.local.next < 3 || sushi.flash > 0);
    if (road && !playing && !boarding && challenge?.ready && shownAt < 0) shownAt = now;
    const cue = road && trail && challenge && (challenge.ready ? now < shownAt + 2.8 : now < 2.2);
    const printing = road && !cue && press && press.metres >= 0 && press.metres < 241;
    const scooping =
      road && !cue && shave && shave.d >= 0 && shave.d <= iceEnd && (shave.scoops < 2 || shave.wave.life > 0);
    const next = boarding
      ? "express"
      : cue
      ? "trail"
      : playing
        ? "pinball"
      : scooping
        ? "shave"
        : printing
          ? "ink"
          : water
            ? "hydro"
            : air || s.approach
              ? "glider"
              : landed
                ? "landed"
                : "road";
    if (kind !== next) {
      mark = -1;
      kind = next;
      el.hidden = next === "road";
      document.body.dataset.surface = kind;
      icon.innerHTML = boarding
        ? '<path d="M2 10L15 2H34L46 9V15L34 9H13L2 16ZM4 18L15 12H33L44 18L38 25H10Z"/><path fill="#130923" d="M19 1H28V26H19Z"/>'
        : cue
        ? spool
        : playing
          ? '<path d="M2 8H22L17 13H6ZM9 17H18L15 22H11Z"/><circle cx="32" cy="14" r="11" fill="none" stroke="currentColor" stroke-width="4"/><path d="M26 12L32 7L36 8L29 14Z"/>'
        : scooping
          ? '<path d="M3 15L12 5L25 2L36 10L46 0L47 4L38 14Z M1 17H42L30 26H12Z M12 28H30V30H12Z"/>'
          : water
            ? fan
            : landed
              ? flag
              : wing;
      drift.textContent = next === "glider" ? "TRICK" : "DRIFT";
      hop.textContent = next === "glider" ? "TAP" : "HOP";
    }
    if (el.hidden) return;
    if (boarding) {
      const { mask, next, lap } = sushi.local;
      const landing = stops[next];
      const lane = target(next, lap) ||
        (mask === 1 ? offset : mask === 2 ? -offset : s.lane < 0 ? -offset : offset);
      const any = lap === 2 && (mask === 0 || mask === 3);
      const aligned = any ? Math.abs(Math.abs(s.lane) - offset) <= radius : Math.abs(s.lane - lane) <= radius;
      const aim = aligned ? "HOLD" : any ? "EITHER" : lane < s.lane ? "← LEFT" : "RIGHT →";
      const label = lap === 2 ? "Twin rail" : "Express";
      const tally = mask === 3 ? "2/2" : mask ? "1/2" : "0/2";
      const note = sushi.flash > 0 && mask === 3 ? "PAIR BOOST!" :
        landing ? aim + " · " + Math.ceil(landing - sushi.d) + " M" : "ROLL!";
      if (caption.textContent !== label) caption.textContent = label;
      if (value.textContent !== tally) value.textContent = tally;
      if (hint.textContent !== note) hint.textContent = note;
      bar.style.transform = mask === 3 ? "scaleX(1)" : mask ? "scaleX(0.5)" : "scaleX(0)";
      return;
    }
    if (!cue && playing) {
      const row = balls.rows[balls.next];
      const jackpot = balls.grazes === 3;
      const amount = prize(balls.lap);
      const label = jackpot ? "Jackpot" : balls.lap === 2 ? "Twins" : "Graze";
      const tally = jackpot && balls.paid >= amount ? "+" + amount + " C" : balls.grazes + "/3";
      const lane = row && row.twin ? Math.abs(row.lane) * (s.lane < 0 ? -1 : 1) : row?.lane ?? 0;
      const gap = Math.abs(lane - s.lane);
      const move = gap <= strikeRadius ? "DANGER" : gap <= grazeRadius ? "ON LINE" :
        row?.twin && Math.abs(s.lane) < 1.1 ? "EITHER SIDE" : lane < s.lane ? "← LEFT" : "RIGHT →";
      const note = jackpot ? "TRIPLE TURBO" : balls.cue && balls.result < 0 ? "TILT!" :
        row ? move + " · " + Math.max(0, Math.ceil(row.d - balls.d)) + " M" :
          balls.grazes === 2 ? "DOUBLE TURBO" : "TURBO";
      const state = jackpot ? "win" : !row ? (balls.result < 0 ? "strike" : "lined") :
        gap <= strikeRadius ? "strike" : gap <= grazeRadius ? "lined" : "aim";
      if (el.dataset.bank !== state) el.dataset.bank = state;
      if (caption.textContent !== label) caption.textContent = label;
      if (value.textContent !== tally) value.textContent = tally;
      if (hint.textContent !== note) hint.textContent = note;
      bar.style.transform = "scaleX(" + balls.grazes / 3 + ")";
      return;
    }
    if (scooping) {
      const fired = shave.scoops === 2;
      const label = fired ? "Surge" : "Shave";
      const tally = fired ? shave.hits + (shave.hits === 1 ? " HIT" : " HITS") : shave.scoops + "/2";
      const note = fired
        ? "SLUSH WAVE"
        : shave.d < iceStart
          ? "ICE IN " + Math.ceil(iceStart - shave.d) + " M"
          : (charge >= 0.46 ? "RELEASE!" : charge > 0 ? "HOLD DRIFT" : "DRIFT + STEER") +
            " · " +
            Math.ceil(iceEnd - shave.d) +
            " M";
      if (caption.textContent !== label) caption.textContent = label;
      if (value.textContent !== tally) value.textContent = tally;
      if (hint.textContent !== note) hint.textContent = note;
      bar.style.transform = "scaleX(" + Math.min(1, (iceEnd - shave.d) / (iceEnd - iceStart)) + ")";
      return;
    }
    if (printing) {
      const i = press.next;
      if (mark !== press.mask || el.dataset.pass !== String(i)) {
        mark = press.mask;
        el.dataset.pass = String(i);
        icon.innerHTML = impressions[mark];
        el.style.setProperty("--plate", plates[i] ?? "#fff4c9");
        caption.textContent = ["Cyan", "Magenta", "Yellow"][i] ?? (mark === 7 ? "Full print" : "Misprint");
        value.textContent = (mark & 1) + ((mark >> 1) & 1) + ((mark >> 2) & 1) + "/3";
      }
      const delta = press.target - s.lane;
      const aligned = Math.abs(delta) <= inkHalfWidth;
      const steer = aligned ? "ON LINE" : delta < 0 ? "← LEFT" : "RIGHT →";
      const task =
        i === 3
          ? mark === 7
            ? "FULL BLEED"
            : press.lap === 2
              ? "TRY AGAIN"
              : "NEXT LAP"
          : press.metres < stripStarts[i]
            ? steer + "   " + Math.ceil(stripStarts[i] - press.metres) + " M"
            : (aligned ? "HOLD" : steer) + "   " + Math.ceil(inkRequired - press.coverage[i]) + " M";
      if (hint.textContent !== task) hint.textContent = task;
      bar.style.transform = "scaleX(" + (i < 3 ? press.coverage[i] / inkRequired : Number(mark === 7)) + ")";
      return;
    }
    if (cue) {
      const label = challenge.ready ? "Banked" : trail.award ?? "Trail";
      const task = challenge.ready ? "FINISH TO CLAIM" : trail.goal;
      if (caption.textContent !== label) caption.textContent = label;
      if (value.textContent !== trail.name) value.textContent = trail.name;
      if (hint.textContent !== task) hint.textContent = task;
      bar.style.transform = challenge.ready ? "scaleX(1)" : "scaleX(0)";
      return;
    }
    if (sails && (s.approach || air || (landed && sails.boost))) {
      const target = sails.targets[sails.passed];
      const delta = target ? target.lane - s.lane : 0;
      const ready = target && Math.abs(delta) <= sailReach && s.motion.lift >= target.lift && s.motion.pitch >= 0.095;
      const guide = Math.abs(delta) > sailReach - 0.65 ? (delta < 0 ? "← LEFT" : "RIGHT →") : ready ? "SET" : "HOLD";
      const label = landed ? "Mutiny" : "Silk";
      const tally = landed ? "+" + sails.boost.toFixed(1) + " S" : sails.hits + "/2";
      const note = landed
        ? "SILK TURBO"
        : target
          ? "↑ LIFT · " + guide + " " + Math.max(0, Math.ceil(target.d - s.d)) + " M"
          : !s.decision && sails.hits === 2 ? "LEVEL · DECK →" : "LEVEL OUT";
      const armed = !!ready || sails.hits === 2;
      if (el.classList.contains("tension") !== armed) el.classList.toggle("tension", armed);
      if (caption.textContent !== label) caption.textContent = label;
      if (value.textContent !== tally) value.textContent = tally;
      if (hint.textContent !== note) hint.textContent = note;
      bar.style.transform = "scaleX(" + (landed ? 1 : s.progress).toFixed(3) + ")";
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
