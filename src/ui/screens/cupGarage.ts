import {
  cups,
  equipTrophy,
  loadTrophies,
  resumeCup,
  toggleFoil,
  wearsGold,
} from "../../game/simulation/cups";
import { circuits, drivers, chassis, type Build } from "../../game/simulation/roster";
import type { Setup } from "./garage";
import { gearArt } from "./cupArt";
import { ticketMap, tickets } from "./stamps";
import "./cupGarage.css";

// Scores come from the finish-order strings saved for completed legs.
// A missing row always stays unplayed, even on a fresh cup.
export function stageCue(index: number, finishes: readonly string[]) {
  const completed = finishes[index];
  if (completed) {
    const place = completed.indexOf("0") + 1;
    return { state: "done", label: place + (["", "st", "nd", "rd"][place] ?? "th") };
  }
  return {
    state: index === finishes.length && index > 0 ? "next" : "open",
    label: String(index + 1).padStart(2, "0"),
  };
}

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
      <div><strong id="cup-heading">Championship</strong><small aria-live="polite">3 races × 3 laps · 1st wins gold</small></div>
      <div class="cup-rig" aria-live="polite"></div>
      <button data-foil hidden aria-pressed="false" aria-label="Gold foil finish" title="Switch trophy finish"></button>
    </header>
    <div class="cup-bills">${cups
      .map(
        (cup, i) => `
      <section data-bill="${cup.id}" aria-label="${cup.name}">
        <div class="cup-poster">
          <div class="cup-head"><small>Series 0${i + 1}</small><strong>${cup.name}</strong></div>
          <div class="cup-emblem">${gearArt(cup.id)}</div>
          <ol>${cup.tracks
            .map((id, index) => {
              const track = circuits.find((c) => c.id === id)!;
              return `<li><span>0${index + 1}</span><i style="color:${tickets[track.id].color}">${ticketMap(track.id)}</i>${track.name}</li>`;
            })
            .join("")}</ol>
        </div>
        <div class="cup-kit">
          <div aria-live="polite"><small></small><strong>${cup.trophy}</strong></div>
          <button data-gear="${cup.id}" data-prize="${cup.trophy}"></button>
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
  const notice = sheet.querySelector<HTMLElement>("header small")!;
  const instructions = notice.textContent;
  const foil = sheet.querySelector<HTMLButtonElement>("[data-foil]")!;
  function finishButton() {
    const cabinet = loadTrophies();
    const on = wearsGold(cabinet);
    foil.hidden = !cabinet.equipped || !cabinet.gold.includes(cabinet.equipped);
    foil.setAttribute("aria-pressed", String(on));
    foil.textContent = on ? "★ Gold" : "Ink";
    foil.title = on ? "Switch to ink" : "Switch to gold foil";
  }
  foil.addEventListener("click", () => {
    if (!toggleFoil(!wearsGold(loadTrophies()))) {
      notice.textContent = "Couldn't save finish";
      finishButton();
      return;
    }
    refreshGear();
  });
  function refreshGear() {
    for (const poster of posters) poster.mark();
    finishButton();
    notice.textContent = instructions;
    label.textContent = rig(setup);
    refresh();
  }
  const posters = cups.map((cup) => {
    const bill = sheet.querySelector<HTMLElement>('[data-bill="' + cup.id + '"]')!;
    const emblem = bill.querySelector<HTMLElement>(".cup-emblem")!;
    const legs = bill.querySelectorAll<HTMLLIElement>("li");
    const wear = bill.querySelector<HTMLButtonElement>("[data-gear]")!;
    const note = bill.querySelector<HTMLElement>(".cup-kit small")!;
    const play = bill.querySelector<HTMLButtonElement>("[data-cup]")!;
    const resume = bill.querySelector<HTMLButtonElement>("[data-resume]")!;
    let offered = "";
    function mark() {
      const gear = loadTrophies();
      const owned = gear.owned.includes(cup.id);
      const on = gear.equipped === cup.id;
      const gold = gear.gold.includes(cup.id);
      const gilded = gold && (!on || wearsGold(gear));
      if (bill.dataset.gilded !== String(gilded)) {
        bill.dataset.gilded = String(gilded);
        emblem.innerHTML = gearArt(cup.id, gilded);
      }
      note.textContent = on
        ? gilded
          ? "Gold fitted"
          : "On your kart"
        : gold
          ? "Gold earned"
          : owned
            ? "1st for gold"
            : "Top 3 to earn";
      wear.hidden = !owned;
      wear.textContent = on ? "Remove" : "Equip";
      wear.setAttribute("aria-label", wear.textContent + " " + cup.trophy);
      wear.setAttribute("aria-pressed", String(on));
    }
    function print() {
      const save = resumeCup(cup.id);
      offered = JSON.stringify(save);
      mark();
      legs.forEach((leg, i) => {
        const cue = stageCue(i, save?.finishes ?? []);
        leg.dataset.stage = cue.state;
        leg.querySelector("span")!.textContent = cue.label;
        if (cue.state === "next") leg.setAttribute("aria-current", "step");
        else leg.removeAttribute("aria-current");
      });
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
        notice.textContent = "Couldn't save trophy gear";
        return;
      }
      refreshGear();
    });
    function launch(resuming: boolean) {
      // Another tab might have scored a race since this sheet opened.
      // Never silently resume or replace a slot the player did not see.
      const current = resumeCup(cup.id);
      if (JSON.stringify(current) !== offered) {
        notice.textContent = "Save changed · choose again";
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
    notice.textContent = instructions;
    label.textContent = rig(setup);
    for (const poster of posters) poster.print();
    finishButton();
    sheet.showModal();
    const first =
      sheet.querySelector<HTMLButtonElement>("[data-resume]:not([hidden])") ??
      sheet.querySelector<HTMLButtonElement>("[data-cup]")!;
    first.focus({ preventScroll: true });
    sheet.scrollTop = 0;
    if (first.getBoundingClientRect().bottom > sheet.getBoundingClientRect().bottom)
      first.scrollIntoView({ block: "nearest" });
  });
  sheet.querySelector("[data-close-cups]")!.addEventListener("click", () => sheet.close());
  // Escape closes the top layer first. Do not let the game's window
  // listener interpret it as a second Back all the way to the title.
  sheet.addEventListener("keydown", (e) => e.stopPropagation());
  sheet.addEventListener("click", (e) => e.stopPropagation());
  return sheet;
}
