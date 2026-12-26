import { equipTrail, loadTrails, trails } from "../../game/economy/trails";
import { circuits } from "../../game/simulation/roster";
import { trailPrint } from "./trailInk";
import "./trailRack.css";

function tag<K extends keyof HTMLElementTagNameMap>(type: K, cls: string, text = "") {
  const el = document.createElement(type);
  el.className = cls;
  el.textContent = text;
  return el;
}
export function trailRack() {
  const sheet = tag("section", "trail-sheet");
  const title = tag("h2", "trail-sheet__title", "Wingtip + hydro trails");
  const note = tag("span", "trail-sheet__note", "Meet the goal and finish all 3 laps");
  note.setAttribute("role", "status");
  const heading = tag("div", "trail-sheet__heading");
  heading.appendChild(title);
  heading.appendChild(note);
  sheet.appendChild(heading);
  const rack = tag("div", "trail-rack");
  sheet.appendChild(rack);
  const { owned, equipped } = loadTrails();
  // Most recent unlock is first, so fitting it never takes a second
  // page. Switching the current effect doesn't reshuffle the shelf.
  const newest = [...trails].sort((a, b) => owned.indexOf(b.track) - owned.indexOf(a.track));
  const rows = newest.map((t) => {
    const unlocked = owned.includes(t.track);
    const course = circuits.find((c) => c.id === t.track)!.name;
    const button = tag("button", "trail-tag");
    button.type = "button";
    button.dataset.trail = t.track;
    button.style.setProperty("--tint", t.inks[0]);
    button.style.setProperty("--glint", t.inks[1]);
    button.disabled = !unlocked;
    button.setAttribute("aria-label", t.name + " trail, " + course + (unlocked ? "" : ". Locked. " + t.goal));
    const picture = tag("span", "trail-tag__art");
    picture.innerHTML = trailPrint(t);
    button.appendChild(picture);
    const label = tag("span", "trail-tag__label");
    label.appendChild(tag("small", "trail-tag__course", course));
    label.appendChild(tag("strong", "trail-tag__name", t.name));
    button.appendChild(label);
    const goal = tag("span", "trail-tag__goal", t.goal);
    button.appendChild(goal);
    const action = tag("span", "trail-tag__action");
    button.appendChild(action);
    rack.appendChild(button);
    if (unlocked)
      button.addEventListener("click", () => {
        const fit = loadTrails().equipped === t.track ? null : t.track;
        if (!equipTrail(fit)) {
          note.textContent = "Could not save. Check site storage.";
          return;
        }
        // Keep the original button focused and the scroll position intact.
        sync(fit);
        note.textContent = t.name + (fit ? " fitted" : " removed") + " · Paint unchanged";
      });
    return { button, action, unlocked, key: t.track };
  });
  function sync(current: string | null) {
    for (const row of rows) {
      const active = row.key === current;
      row.button.setAttribute("aria-pressed", String(active));
      row.action.textContent = active ? "Remove" : row.unlocked ? "Fit" : "Locked";
    }
  }
  sync(equipped);
  return sheet;
}
