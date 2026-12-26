import type { ResultsData } from "./resultsScreen";
import type { StandingRow } from "./betweenRacesScreen";
import { lapClock } from "../hud/tapeHud";
import { trails } from "../../game/economy/trails";
import { trailPrint } from "./trailInk";
import "./dispatch.css";

// Wind-up split clock pinched between a pair of mandibles. Static SVG only.
const seal = `<svg aria-hidden="true" viewBox="0 0 92 86" fill="currentColor">
<path d="M30 21 18 6 2 4 22 1 37 20ZM62 21 74 6 90 4 70 1 55 20ZM39 3H53V9H49V16H43V9H39Z"/>
<path fill-rule="evenodd" d="M46 13A30 30 0 1 0 46 73A30 30 0 1 0 46 13M46 19A24 24 0 1 0 46 67A24 24 0 1 0 46 19"/>
<path d="M44 23H48V29H44ZM26 41H32V45H26ZM60 41H66V45H60ZM44 57H48V63H44ZM42 47L34 32 46 39 59 30 49 47Z"/>
<path d="M11 37 1 52 13 72 41 84 37 74 18 64ZM81 37 91 52 79 72 51 84 55 74 74 64Z"/>
</svg>`;

// A stolen enamel can, punched out of the top of a first-clear ticket.
const enamelCan = `<svg aria-hidden="true" viewBox="0 0 64 48" fill="currentColor">
<path d="M9 17H37L36 43H10ZM10 15L15 9H31L36 15ZM19 7V2H28V7ZM9 45H37V48H9Z"/>
<path fill="var(--paint)" d="M18 20L31 23L18 32L27 33L13 40L18 34L13 32L24 25L16 26Z"/>
<path d="M31 4L53 0L39 5L62 9L32 7ZM45 12L60 18L42 15Z"/>
</svg>`;

function panel(tag: string, cls: string, text = "") {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
}

// The timing booth issues two halves of one slip. The ink panel is personal,
// the perforated white roll holds the official times and the wallet.
export function dispatchSlip(card: HTMLElement, headline: HTMLElement, eyebrow: HTMLElement) {
  const cover = panel("div", "dispatch-cover");
  const mark = panel("div", "dispatch-seal");
  mark.innerHTML = seal + "<strong>Tab 13</strong><span>Colony timing</span>";
  const objective = panel("div", "dispatch-objective");
  const goal = panel("span", "dispatch-goal");
  objective.hidden = true;
  objective.appendChild(panel("b", "dispatch-challenge", "Trail goal"));
  objective.appendChild(goal);
  const route = panel("div", "dispatch-route");
  const summary = panel("div", "dispatch-summary");
  const splits = panel("div", "dispatch-splits");
  const values = Array.from({ length: 3 }, (_, i) => {
    const row = panel("div", "dispatch-split");
    const v = panel("b", "dispatch-value");
    const label = panel("span", "dispatch-label");
    row.appendChild(label);
    row.appendChild(v);
    splits.appendChild(row);
    return { row, v, label };
  });
  const note = panel("div", "dispatch-note");
  for (const n of [mark, objective, route, headline, eyebrow, summary, splits, note]) cover.appendChild(n);
  const roll = panel("div", "dispatch-roll");
  const prize = panel("div", "dispatch-prize");
  const paint = panel("b", "dispatch-paint");
  prize.hidden = true;
  prize.innerHTML = enamelCan;
  const copy = panel("div", "dispatch-paint-copy");
  copy.appendChild(panel("span", "dispatch-award", "Paint unlocked"));
  copy.appendChild(paint);
  prize.appendChild(copy);
  const awards = panel("div", "dispatch-rewards");
  const trail = panel("div", "dispatch-trail");
  const stream = panel("b", "dispatch-trail-name");
  const glyph = panel("div", "dispatch-trail-art");
  const title = panel("div", "dispatch-trail-title");
  title.appendChild(panel("span", "dispatch-award", "Trail unlocked"));
  title.appendChild(stream);
  trail.appendChild(glyph);
  trail.appendChild(title);
  awards.appendChild(prize);
  awards.appendChild(trail);
  awards.hidden = trail.hidden = true;
  roll.appendChild(awards);
  card.appendChild(cover);
  card.appendChild(roll);

  function setRace(d: ResultsData) {
    const trial = !!d.trialTimes;
    const unlocked = d.paintPrize ?? "";
    roll.dataset.prize = unlocked;
    const name = d.trailPrize ?? "";
    roll.dataset.trailPrize = name;
    trail.hidden = !name;
    awards.hidden = !unlocked && !name;
    const type = trails.find((t) => t.name === name);
    glyph.innerHTML = type ? trailPrint(type) : "";
    stream.textContent = name;
    goal.textContent = name ? "" : (d.trailGoal ?? "");
    objective.hidden = goal.hidden = !goal.textContent;
    mark.hidden = !objective.hidden;
    paint.textContent = unlocked;
    prize.hidden = !unlocked;
    route.textContent = [d.circuit, trial ? d.mode : null].filter(Boolean).join(" / ");
    const times = d.trialTimes ?? d.lapTimes ?? [];
    const fastest = Math.min(...times);
    const verdict = compareBest(d);
    summary.textContent = verdict.message;
    summary.dataset.change = verdict.change;
    note.textContent = verdict.detail;
    splits.hidden = times.length === 0;
    for (let i = 0; i < values.length; i++) {
      const { row, v, label } = values[i];
      label.textContent = "Lap 0" + (i + 1) + (trial ? " vs PB" : "");
      const t = times[i];
      // The white time-trial slip already has each lap. Contrast each
      // recorded split with the best tape that survived the session.
      const delta =
        trial && d.tapeBest && t != null ? (Math.round(t * 100) - Math.round(d.tapeBest * 100)) / 100 : null;
      v.textContent =
        t == null
          ? "—"
          : delta == null
            ? lapClock(t)
            : delta === 0
              ? "Best"
              : (delta > 0 ? "+" : "") + delta.toFixed(2);
      row.dataset.fast = String(t === fastest);
    }
  }

  function setOrder(rows: StandingRow[]) {
    route.hidden = splits.hidden = true;
    summary.textContent = finishGap(rows);
    note.textContent = rows.some((r) => r.gap != null)
      ? "Metres show the distance left when you crossed."
      : "Times are measured from the start signal.";
  }
  return { roll, setRace, setOrder };
}

export function compareBest(d: ResultsData) {
  const trial = !!d.trialTimes;
  const reference = trial ? "Lap PB" : "Race PB";
  const seconds = d.trialTimes ? Math.min(...d.trialTimes) : d.time;
  if (!isFinite(seconds) || (!trial && d.retired)) {
    return {
      message: "Clock ran out",
      change: "miss",
      detail: trial ? "Cross the stripe to record a lap." : "Finish all three laps to bank the race bonus.",
    };
  }
  const old = d.previousBest;
  if (!old) {
    return {
      message: trial ? "First lap tape" : "First race time",
      change: "first",
      detail: reference + "  /  " + lapClock(seconds),
    };
  }
  const diff = Math.round(seconds * 100) - Math.round(old * 100);
  const message =
    diff === 0
      ? reference + " matched"
      : (Math.abs(diff) / 100).toFixed(2) + " s " + (diff < 0 ? "faster" : "off PB");
  return {
    message,
    change: diff < 0 ? "record" : diff === 0 ? "match" : "chase",
    detail: (diff < 0 ? "Previous " : "") + reference + "  /  " + lapClock(old),
  };
}

export function finishGap(rows: StandingRow[]) {
  const self = rows.findIndex((r) => r.name === "You");
  if (self < 0) return "Final order";
  const player = rows[self];
  if (player.time < 0) return "Did not finish";
  const rival = rows[self === 0 ? 1 : self - 1];
  if (!rival) return "Race complete";
  const lead = self === 0;
  const diff = Math.abs(Math.round(rival.time * 100) - Math.round(player.time * 100));
  if (lead && rival.gap != null) return rival.gap + " m clear of " + rival.name;
  if (rival.time < 0) return "Race complete";
  return (diff / 100).toFixed(2) + " s " + (lead ? "clear of " : "behind ") + rival.name;
}

// Keep exact whole-second marks short, retain hundredths for photo finishes.
export function finishClock(time: number) {
  return lapClock(time).replace(/\.00$/, "");
}
