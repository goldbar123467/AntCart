import { cups, type CupResult } from "../../game/simulation/cups";
import { circuits } from "../../game/simulation/roster";
import { gearArt } from "./cupArt";
import type { ResultsData } from "./resultsScreen";
import "./cupResults.css";

const byId = (id: string) => circuits.find((t) => t.id === id)!.name;

export function cupStatus(result: CupResult) {
  const cup = cups.find((c) => c.id === result.id)!;
  const place = result.rows.findIndex((r) => r.player) + 1;
  const next = cup.tracks[result.round];
  const gap = place > 3 ? result.rows[2].points - result.rows[place - 1].points : 0;
  const final = !next;
  const champion = final && place === 1 && result.saved;
  const foil = champion && !!result.gold;
  function feedback() {
    if (!result.saved) return "Progress not saved";
    if (foil) return "Gold " + cup.trophy + " unlocked";
    if (result.trophy) return result.trophy + " unlocked";
    if (champion) return "Cup champion";
    if (final) return place <= 3 ? cup.trophy + " earned" : "Top 3 wins " + cup.trophy;
    if (place <= 3) {
      const ahead = result.rows[place - 1].points - result.rows[3].points;
      if (!ahead) return "Podium on tiebreak";
      return ahead + (ahead === 1 ? " point" : " points") + " above fourth";
    }
    if (gap === 0) return "Tied on points for third";
    return gap + " " + (gap === 1 ? "point" : "points") + " off third";
  }
  return {
    cup,
    place,
    final,
    champion,
    foil,
    callout: feedback(),
    next: next ? byId(next) : null,
  };
}

export function cupSlip(card: HTMLElement, buttons: HTMLElement, advance: HTMLButtonElement) {
  const cover = document.createElement("div");
  cover.className = "series-print";
  const board = document.createElement("div");
  board.className = "series-score";
  const flip = document.createElement("button");
  flip.className = "ac-btn ac-btn--secondary";
  flip.type = "button";
  flip.dataset.action = "flip-slip";
  function showBoard(visible: boolean) {
    card.dataset.board = String(visible);
    flip.textContent = visible ? "Race details" : "Cup standings";
  }
  flip.addEventListener("click", () => showBoard(card.dataset.board !== "true"));
  buttons.appendChild(flip);
  card.appendChild(cover);
  card.appendChild(board);
  return function print(d: ResultsData, ordinal: (place: number) => string) {
    const result = d.cup;
    const previous = card.dataset.series;
    card.dataset.series = result?.id ?? "";
    if (!result) {
      if (previous) {
        advance.textContent = "Next race";
        showBoard(false);
        cover.innerHTML = board.innerHTML = "";
        delete board.dataset.cupTable;
        delete card.dataset.champion;
      }
      return;
    }
    const { cup, place, final, callout, next, champion, foil } = cupStatus(result);
    card.dataset.champion = String(champion);
    showBoard(true);
    advance.textContent = final ? "Garage" : "Next race";
    board.dataset.cupTable = cup.id;
    const prizes = [d.paintPrize, d.trailPrize].filter(Boolean);
    const tie = result.rows.some((r, i) => i > 0 && r.points === result.rows[i - 1].points);
    const scores = result.rows
      .map((row) => row.gained)
      .sort((a, b) => b - a)
      .join(" / ");
    const tableRows = result.rows
      .map(
        (row, i) => `<tr data-player="${row.player}">
      <td>${ordinal(i + 1)}</td><th scope="row"></th><td>+${row.gained}</td><td>${row.points}</td>
    </tr>`,
      )
      .join("");
    board.innerHTML = `<table aria-label="${cup.name} standings"><thead>
      <tr><th scope="col">Pos</th><th scope="col">Driver</th><th scope="col">Race</th><th scope="col">Total</th></tr></thead>
      <tbody>${tableRows}</tbody></table>
      <small>${tie ? "Ties go to the better finish this race." : "Points per place · " + scores}</small>`;
    board.querySelectorAll("tbody th").forEach((n, i) => (n.textContent = result.rows[i].name));
    cover.innerHTML = `<div class="series-mast">
      <span>${cup.name} / ${final ? "Final" : "Race " + result.round + " of " + cup.tracks.length}</span>
      <strong>${ordinal(place)}<i> ${champion ? "champion" : "overall"}</i></strong>
      ${gearArt(cup.id, champion)}
    </div>
    <div class="series-summary">
       <span>${ordinal(d.placement)} at ${byId(cup.tracks[result.round - 1])}</span>
       <strong></strong>
       ${prizes.length ? `<span class="series-prizes"></span>` : ""}
    </div>
    <div class="series-next">${next ? "Next" : "Garage"} <b>${next ?? (foil ? "Cups › Equip gold" : place <= 3 && result.saved ? "Cups › Equip gear" : "Choose a cup")}</b></div>`;
    const message = cover.querySelector(".series-summary strong");
    if (message) message.textContent = callout;
    const prize = cover.querySelector(".series-prizes");
    if (prize) prize.textContent = "New / " + prizes.join(" + ");
  };
}
