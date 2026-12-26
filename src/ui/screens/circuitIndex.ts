import { circuits } from "../../game/simulation/roster";
import { districtPaint } from "../../game/economy/districtPaint";
import { trails } from "../../game/economy/trails";
import { tickets, ticketMap } from "./stamps";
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
      <strong id="book-title">All circuits</strong>
      <span></span>
    </header>
    <div class="route-book__sheets">
      ${circuits
        .map(
          (c, i) => `<button data-pick="${c.id}">
         <div class="route-book__scene"><small>${String(i + 1).padStart(2, "0")} / ${(tickets[c.id].length / 1000).toFixed(2)} km</small>
         <strong>${c.name}</strong>${ticketMap(c.id)}</div>
         <span class="route-book__prize"><i></i><span></span></span>
      </button>`,
        )
        .join("")}
    </div>`;
  owner.appendChild(sheet);
  const title = sheet.querySelector("header span")!;
  const picks = circuits.map(({ id }, index) => {
    const card = cards[index];
    const pick = sheet.querySelector<HTMLButtonElement>('[data-pick="' + id + '"]')!;
    pick.style.setProperty("--photo", card.style.getPropertyValue("--photo"));
    const label = pick.querySelector(".route-book__prize span")!;
    const ink = districtPaint.find((p) => p.track === id)!;
    const ribbon = trails.find((t) => t.track === id)!;
    pick.addEventListener("click", () => {
      sheet.close();
      choose(index);
    });
    return function paint(trial: boolean) {
      pick.setAttribute("aria-pressed", card.getAttribute("aria-pressed")!);
      const prize = trial ? ribbon : ink;
      const [a, b, c] = prize.inks;
      pick.style.setProperty("--sample", `linear-gradient(90deg,${a} 0 42%, ${b} 42% 70%, ${c} 70%)`);
      label.textContent = prize.name;
    };
  });
  toggle.addEventListener("click", () => {
    const trial = owner.querySelector("[data-trial]")!.getAttribute("aria-pressed") === "true";
    title.textContent = trial ? "Time Trial / Trails" : "Race / Paint";
    for (const pick of picks) pick(trial);
    sheet.showModal();
    sheet.querySelector<HTMLButtonElement>("[aria-pressed=true]")!.focus();
  });
  sheet.addEventListener("keydown", (event) => event.stopPropagation());
  sheet.addEventListener("click", (event) => event.stopPropagation());
  sheet.querySelector("[data-close-book]")!.addEventListener("click", () => sheet.close());
  return sheet;
}
