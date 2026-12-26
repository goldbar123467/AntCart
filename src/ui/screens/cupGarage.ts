import { cups, equipTrophy, loadTrophies, resumeCup } from "../../game/simulation/cups";
import { circuits, drivers, chassis, type Build } from "../../game/simulation/roster";
import type { Setup } from "./garage";
import { gearArt } from "./cupArt";
import { ticketMap, tickets } from "./stamps";
import "./cupGarage.css";

function rig(build: Build & { mode: string }) {
  return [drivers[build.driver].name, chassis[build.kart].name, build.mode].join(" / ");
}

export function mountCupGarage(
  owner: HTMLElement,
  setup: Setup,
  start: (choice: Setup) => void,
  refresh: () => void,
) {
  const toggle = owner.querySelector<HTMLButtonElement>("[data-cups]")!;
  const sheet = document.createElement("dialog");
  sheet.className = "cup-sheet";
  sheet.setAttribute("aria-labelledby", "cup-heading");
  sheet.innerHTML = `<header>
      <button data-close-cups aria-label="Back to garage">‹</button>
      <div><strong id="cup-heading">Championship</strong><small>3 races × 3 laps</small></div>
      <div class="cup-rig" aria-live="polite"></div>
    </header>
    <div class="cup-bills">${cups
      .map(
        (cup, i) => `
      <section data-bill="${cup.id}">
        <div class="cup-poster">
          <div class="cup-head"><small>Series 0${i + 1}</small><strong>${cup.name}</strong></div>
          ${gearArt(cup.id)}
          <ol>${cup.tracks
            .map((id, index) => {
              const track = circuits.find((c) => c.id === id)!;
              return `<li><span>0${index + 1}</span><i style="color:${tickets[track.id].color}">${ticketMap(track.id)}</i>${track.name}</li>`;
            })
            .join("")}</ol>
        </div>
        <div class="cup-kit">
          <div aria-live="polite"><small></small><strong>${cup.trophy}</strong></div>
          <button data-gear="${cup.id}"></button>
        </div>
        <div class="cup-actions">
          <button data-resume="${cup.id}"><strong></strong><small></small></button>
          <button data-cup="${cup.id}"></button>
        </div>
      </section>`,
      )
      .join("")}
    </div>`;
  owner.appendChild(sheet);
  const label = sheet.querySelector<HTMLElement>(".cup-rig")!;
  const posters = cups.map((cup) => {
    const bill = sheet.querySelector<HTMLElement>('[data-bill="' + cup.id + '"]')!;
    const wear = bill.querySelector<HTMLButtonElement>("[data-gear]")!;
    const note = bill.querySelector<HTMLElement>(".cup-kit small")!;
    const play = bill.querySelector<HTMLButtonElement>("[data-cup]")!;
    const resume = bill.querySelector<HTMLButtonElement>("[data-resume]")!;
    let offered = "";
    function mark() {
      const gear = loadTrophies();
      const owned = gear.owned.includes(cup.id);
      const on = gear.equipped === cup.id;
      note.textContent = owned ? (on ? "On your kart" : "Trophy gear") : "Top 3 overall to earn";
      wear.hidden = !owned;
      wear.textContent = on ? "Remove" : "Equip";
      wear.setAttribute("aria-label", wear.textContent + " " + cup.trophy);
      wear.setAttribute("aria-pressed", String(on));
    }
    function print() {
      const save = resumeCup(cup.id);
      offered = JSON.stringify(save);
      mark();
      resume.hidden = !save;
      if (save) {
        resume.querySelector("strong")!.textContent = "Resume " + save.round + " / " + cup.tracks.length;
        resume.querySelector("small")!.textContent = rig(save);
        resume.setAttribute(
          "aria-label",
          "Resume " + cup.name + " race " + save.round + " with " + rig(save),
        );
      }
      play.textContent = save ? "Restart" : "Start cup ››";
      play.setAttribute("aria-label", (save ? "Restart " : "Start ") + cup.name + " cup");
      play.dataset.restart = save ? "ready" : "none";
    }
    wear.addEventListener("click", () => {
      const next = loadTrophies().equipped === cup.id ? null : cup.id;
      if (!equipTrophy(next)) {
        label.textContent = "Couldn't save trophy gear";
        return;
      }
      for (const poster of posters) poster.mark();
      label.textContent = rig(setup);
      refresh();
    });
    function launch(resuming: boolean) {
      // Another tab might have scored a race since this sheet opened.
      // Never silently resume or replace a slot the player did not see.
      const current = resumeCup(cup.id);
      if (JSON.stringify(current) !== offered) {
        label.textContent = "Cup save changed · choose again";
        print();
        return;
      }
      const saved = resuming ? current : null;
      if (resuming && !saved) return print();
      const { driver, kart, mode } = saved ?? setup;
      sheet.close();
      start({
        driver,
        kart,
        mode,
        cup: cup.id,
        resume: resuming,
        ghost: false,
        track: cup.tracks[(saved?.round ?? 1) - 1],
      });
    }
    resume.addEventListener("click", () => launch(true));
    play.addEventListener("click", () => {
      if (play.dataset.restart === "ready") {
        play.dataset.restart = "confirm";
        play.textContent = "Replace?";
        play.setAttribute("aria-label", "Replace saved " + cup.name + " cup");
        return;
      }
      launch(false);
    });
    play.addEventListener("blur", () => {
      if (play.dataset.restart === "confirm") print();
    });
    return { print, mark };
  });
  const cue = toggle.querySelector("small")!;
  const refreshCue = () => {
    cue.textContent = cups.some((cup) => resumeCup(cup.id))
      ? "Resume"
      : loadTrophies().owned.length
        ? "Gear"
        : "";
  };
  refreshCue();
  sheet.addEventListener("close", refreshCue);
  toggle.addEventListener("click", () => {
    label.textContent = rig(setup);
    for (const poster of posters) poster.print();
    sheet.showModal();
    sheet
      .querySelector<HTMLButtonElement>("[data-resume]:not([hidden]), [data-cup]")!
      .focus({ preventScroll: true });
    sheet.scrollTop = 0;
  });
  sheet.querySelector("[data-close-cups]")!.addEventListener("click", () => sheet.close());
  // Escape closes the top layer first. Do not let the game's window
  // listener interpret it as a second Back all the way to the title.
  sheet.addEventListener("keydown", (e) => e.stopPropagation());
  sheet.addEventListener("click", (e) => e.stopPropagation());
  return sheet;
}
