import { circuits } from "../../game/simulation/roster";
import { districtPaint } from "../../game/economy/districtPaint";
import { loadInventory } from "../../game/economy/inventory";
import { loadTrails, trails } from "../../game/economy/trails";
import { tickets, ticketMap, trace } from "./stamps";
import "./circuitIndex.css";

// The strip stays fast for adjacent tickets. On smaller screens the index
// puts every destination within two taps.
export function mountCircuitIndex(
  owner: HTMLElement,
  cards: HTMLButtonElement[],
  choose: (index: number) => void,
) {
  const toggle = owner.querySelector<HTMLButtonElement>("[data-all-routes]")!;
  const sheet = document.createElement("dialog");
  sheet.className = "route-book";
  sheet.setAttribute("aria-labelledby", "book-title");
  sheet.innerHTML = `
    <header><button aria-label="Back to garage" data-close-book>‹</button>
      <strong id="book-title"><span>All </span>circuits<small aria-live="polite"></small></strong>
      <div class="route-book__rewards" role="group" aria-label="View unlocks">
        <button data-view="paint" aria-label="Race paint. Finish a race to unlock.">Race paint</button>
        <button data-view="goals" aria-label="Trail goals. Complete a challenge and finish all three laps.">Trail goals</button>
      </div>
    </header>
    <div class="route-book__sheets">
      ${circuits
        .map(
          (c, i) => `<button data-pick="${c.id}">
         <div class="route-book__scene"><small>${String(i + 1).padStart(2, "0")} / ${(trace(c.id).length / 1000).toFixed(2)} km</small>
         <strong>${c.name}</strong>${ticketMap(c.id)}</div>
         <span class="route-book__prize"><i></i><span></span></span>
      </button>`,
        )
        .join("")}
    </div>`;
  owner.appendChild(sheet);
  const status = sheet.querySelector("header small")!;
  const tabs = sheet.querySelectorAll<HTMLButtonElement>("[data-view]");
  const picks = circuits.map(({ id }, index) => {
    const card = cards[index];
    const pick = sheet.querySelector<HTMLButtonElement>('[data-pick="' + id + '"]')!;
    pick.style.setProperty("--photo", card.style.getPropertyValue("--photo"));
    const label = pick.querySelector(".route-book__prize span")!;
    const number = pick.querySelector("small")!;
    const stamp = number.textContent!;
    const distance = (trace(id).length / 1000).toFixed(2);
    const ink = districtPaint.find((p) => p.track === id)!;
    const ribbon = trails.find((t) => t.track === id)!;
    pick.addEventListener("click", (event) => {
      sheet.close();
      choose(index);
      if (event.detail === 0 || !toggle.offsetWidth) cards[index].focus({ preventScroll: true });
    });
    return function paint(goals: boolean, owned: readonly string[], equipped: string | null) {
      pick.setAttribute("aria-pressed", card.getAttribute("aria-pressed")!);
      const prize = goals ? ribbon : ink;
      const [a, b, c] = prize.inks;
      pick.style.setProperty("--sample", `linear-gradient(90deg,${a} 0 42%, ${b} 42% 70%, ${c} 70%)`);
      const key = goals ? id : ink.id;
      const state = equipped === key ? "fitted" : owned.includes(key) ? "earned" : "locked";
      pick.dataset.reward = state;
      number.textContent = goals ? `${String(index + 1).padStart(2, "0")} / ${ribbon.name}` : stamp;
      pick.setAttribute(
        "aria-label",
        `${index + 1} ${circuits[index].name}, ${distance} km, ${prize.name} ${state}${goals ? ". " + ribbon.goal : ""}`,
      );
      label.textContent = goals ? ribbon.goal : prize.name;
      return state !== "locked";
    };
  });
  // Browsing both sets of rewards never changes the selected race mode.
  function showRewards(goals: boolean) {
    const view = goals ? "goals" : "paint";
    sheet.dataset.view = view;
    for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.view === view));
    const paints = loadInventory();
    const locker = loadTrails();
    const owned = goals ? locker.owned : paints.ownedCosmetics;
    const equipped = goals ? locker.equipped : paints.equippedCosmetic;
    const count = picks.filter((pick) => pick(goals, owned, equipped)).length;
    status.textContent =
      count + " / " + picks.length + " earned · " + (goals ? "Finish 3 laps" : "Finish a race");
  }
  for (const tab of tabs) tab.addEventListener("click", () => showRewards(tab.dataset.view === "goals"));
  toggle.addEventListener("click", () => {
    showRewards(owner.querySelector("[data-trial]")!.getAttribute("aria-pressed") === "true");
    sheet.showModal();
    sheet.querySelector<HTMLButtonElement>("[data-pick][aria-pressed=true]")!.focus();
  });
  sheet.addEventListener("keydown", (event) => event.stopPropagation());
  sheet.addEventListener("click", (event) => event.stopPropagation());
  sheet.querySelector("[data-close-book]")!.addEventListener("click", () => sheet.close());
  return sheet;
}
