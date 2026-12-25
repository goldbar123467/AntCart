import { dispatchSlip, finishClock } from "./dispatch";
import { getWallet } from "../../game/economy/currency";
import { formatPlacement, formatRaceTime } from "./resultsScreen";

export interface StandingRow {
  name: string;
  placement: number;
  time: number;
  gap?: number;
}

export interface BetweenRacesScreenOptions {
  onContinue: () => void;
  onStore: () => void;
}

export interface BetweenRacesScreen extends HTMLDivElement {
  setStandings(rows: StandingRow[]): void;
}

const ROW_COUNT = 8;

import { rivals } from "../../game/simulation/grandPrix";
const grid = [...rivals, "You"];

function makeEl<T extends HTMLElement = HTMLDivElement>(
  tag: string,
  className?: string,
  textContent?: string,
): T {
  const node = document.createElement(tag) as T;
  if (className) {
    node.className = className;
  }
  if (textContent !== undefined) {
    node.textContent = textContent;
  }
  return node;
}

interface StandingSlots {
  row: HTMLDivElement;
  place: HTMLSpanElement;
  name: HTMLSpanElement;
  time: HTMLSpanElement;
}

function makeStandingRow(initial: { name: string; placement: number; time: number }): StandingSlots {
  const row = makeEl<HTMLDivElement>("div", "ac-between__row");
  const place = makeEl<HTMLSpanElement>("span", "ac-between__row-place", formatPlacement(initial.placement));
  const name = makeEl<HTMLSpanElement>("span", "ac-between__row-name", initial.name);
  const time = makeEl<HTMLSpanElement>("span", "ac-between__row-time", formatRaceTime(initial.time));
  row.appendChild(place);
  row.appendChild(name);
  row.appendChild(time);
  return { row, place, name, time };
}

export function createBetweenRacesScreen(options: BetweenRacesScreenOptions): BetweenRacesScreen {
  const overlay = makeEl<HTMLDivElement>("div", "ac-screen ac-between");
  const backdrop = makeEl<HTMLDivElement>("div", "ac-between__backdrop");
  const card = makeEl<HTMLDivElement>("div", "ac-between__card");

  // --- header ---
  const eyebrow = makeEl<HTMLParagraphElement>("p", "ac-between__eyebrow", "MIDNIGHT TOKYO");
  const title = makeEl<HTMLHeadingElement>("h1", "ac-between__title", "STANDINGS");

  // --- standings list ---
  const standingsHead = makeEl<HTMLDivElement>("div", "ac-between__standings-head");
  standingsHead.appendChild(makeEl<HTMLSpanElement>("span", "ac-between__head-place", "POS"));
  standingsHead.appendChild(makeEl<HTMLSpanElement>("span", "ac-between__head-name", "RACER"));
  standingsHead.appendChild(makeEl<HTMLSpanElement>("span", "ac-between__head-time", "TIME / LEFT"));
  const standings = makeEl<HTMLDivElement>("div", "ac-between__standings");
  const slots: StandingSlots[] = [];
  for (let i = 0; i < ROW_COUNT; i += 1) {
    const slot = makeStandingRow({
      name: grid[i] ?? `Ant-${i + 1}`,
      placement: i + 1,
      time: 0,
    });
    slots.push(slot);
    standings.appendChild(slot.row);
  }

  // --- wallet balance ---
  const walletRow = makeEl<HTMLDivElement>("div", "ac-between__wallet");
  const walletLabel = makeEl<HTMLSpanElement>("span", "ac-between__wallet-label", "WALLET");
  const coinBadge = makeEl<HTMLSpanElement>("span", "ac-coin", "◆");
  const walletValue = makeEl<HTMLSpanElement>("span", "ac-between__wallet-value", "0");
  walletRow.appendChild(walletLabel);
  walletRow.appendChild(coinBadge);
  walletRow.appendChild(walletValue);

  // --- buttons ---
  const buttons = makeEl<HTMLDivElement>("div", "ac-between__buttons");
  const continueButton = makeEl<HTMLButtonElement>("button", "ac-btn ac-btn--primary", "Tab 13");
  continueButton.type = "button";
  continueButton.dataset.action = "continue";
  const storeButton = makeEl<HTMLButtonElement>("button", "ac-btn ac-btn--secondary", "Pit shop");
  storeButton.type = "button";
  storeButton.dataset.action = "store";
  buttons.appendChild(continueButton);
  buttons.appendChild(storeButton);

  continueButton.addEventListener("click", options.onContinue);
  storeButton.addEventListener("click", options.onStore);

  // --- assemble ---
  const slip = dispatchSlip(card, title, eyebrow);
  slip.roll.appendChild(standingsHead);
  slip.roll.appendChild(standings);
  slip.roll.appendChild(walletRow);
  card.appendChild(buttons);
  overlay.appendChild(backdrop);
  overlay.appendChild(card);

  const screen = overlay as BetweenRacesScreen;
  screen.setStandings = (rows: StandingRow[]): void => {
    slip.setOrder(rows);
    walletValue.textContent = String(getWallet().coins);
    for (let i = 0; i < slots.length; i += 1) {
      const row = rows[i];
      slots[i].row.dataset.you = String(row?.name === "You");
      if (!row) {
        // No data for this slot — keep the pre-race roster.
        const fallbackName = grid[i] ?? `Ant-${i + 1}`;
        slots[i].place.textContent = formatPlacement(i + 1);
        slots[i].name.textContent = fallbackName;
        slots[i].time.textContent = formatRaceTime(0);
        continue;
      }
      slots[i].place.textContent = formatPlacement(row.placement);
      slots[i].name.textContent = row.name;
      slots[i].time.textContent =
        row.gap !== undefined ? "+" + row.gap + " m" : row.time < 0 ? "DNF" : finishClock(row.time);
    }
  };

  // Initialize the wallet display from the current balance.
  walletValue.textContent = `${getWallet().coins}`;

  return screen;
}
