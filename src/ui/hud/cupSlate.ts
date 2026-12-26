import type { cupBrief } from "../../game/simulation/cups";
import { circuits } from "../../game/simulation/roster";
import { tickets } from "../screens/stamps";
import "./cupSlate.css";

// Print once on entry to the race. Keep the existing clock as the sole
// countdown, then hand its GO and lap calls back to the regular overlay.
export function cupSlate(clock: Element, brief: ReturnType<typeof cupBrief>) {
  const { series, round, rounds, district, bank, rival } = brief;
  const card = document.createElement("div");
  card.className = "cup-slate";
  card.style.setProperty("--district", tickets[district].color);
  const name = circuits.find((c) => c.id === district)!.name;
  const stakes = rival
    ? "You " + bank + " &nbsp; / &nbsp; " + rival.name + " " + rival.points + " pts"
    : brief.goal ?? "Top 3 wins gear &nbsp; / &nbsp; 1st wins gold";
  card.innerHTML = `<div><small>${series} &nbsp; ${round} / ${rounds}</small>
    <strong>${name}</strong><b>${stakes}</b></div>`;
  card.hidden = true;
  clock.before(card);
  card.prepend(clock);
  return (show: boolean) => {
    if (show === !card.hidden) return;
    if (show) card.prepend(clock);
    else card.after(clock);
    card.hidden = !show;
  };
}
