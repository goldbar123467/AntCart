import { type CupResult } from "../../game/simulation/cups";
import { cupSlip } from "./cupResults";
import { dispatchSlip, finishClock } from "./dispatch";
import { getWallet } from "../../game/economy/currency";

export interface ResultsData {
  /** Race time, in seconds (elapsed). */
  time: number;
  /** Final score. */
  score: number;
  /** Finishing placement, 1-based (1 = winner). */
  placement: number;
  /** Laps completed. */
  laps: number;
  retired?: boolean;
  cup?: CupResult;
  circuit?: string;
  mode?: string;
  /** Prior full race time, or a single best lap in Time Trial. */
  previousBest?: number;
  lapTimes?: readonly number[];
  trialTimes?: readonly number[];
  tapeBest?: number;
  /** Set only for the race that first unlocks a circuit livery. */
  paintPrize?: string;
  /** First trail unlock or remaining challenge for this circuit. */
  trailPrize?: string;
  trailGoal?: string;
}

export interface ResultsScreenOptions {
  onContinue: () => void;
  onStore: () => void;
  onRetry: () => void;
}

export interface ResultsScreen extends HTMLDivElement {
  setResults(data: ResultsData): void;
}

// --- pure helpers (unit-testable without a DOM) ---

/** Format seconds as `m:ss`. */
export function formatRaceTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(s / 60);
  const remainder = s % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

/** 1 -> "1st", 2 -> "2nd", 11 -> "11th", etc. */
export function formatPlacement(placement: number): string {
  const n = Math.max(1, Math.floor(placement));
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${n}th`;
  }
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/**
 * Crumb Coins earned for a race: score crumbs + a time-survival bonus + a
 * placement bonus. Pure function so main.ts and the screen agree on the amount.
 */
export function computeCoinsEarned(data: ResultsData): number {
  if (data.retired) return 0;
  const scoreCoins = Math.floor(Math.max(0, data.score) / 100);
  const timeBonus = Math.floor(Math.max(0, data.time) / 10);
  let placementBonus = 20;
  if (data.placement === 1) {
    placementBonus = 250;
  } else if (data.placement === 2) {
    placementBonus = 120;
  } else if (data.placement === 3) {
    placementBonus = 60;
  }
  return Math.max(0, scoreCoins + timeBonus + placementBonus);
}

// --- element helpers ---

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

function statRow(
  label: string,
  valueClassName: string,
  initialValue: string,
): {
  row: HTMLDivElement;
  value: HTMLSpanElement;
} {
  const row = makeEl<HTMLDivElement>("div", "ac-results__stat");
  const labelEl = makeEl<HTMLSpanElement>("span", "ac-results__stat-label", label);
  const value = makeEl<HTMLSpanElement>("span", `ac-results__stat-value ${valueClassName}`, initialValue);
  row.appendChild(labelEl);
  row.appendChild(value);
  return { row, value };
}

export function createResultsScreen(options: ResultsScreenOptions): ResultsScreen {
  const overlay = makeEl<HTMLDivElement>("div", "ac-screen ac-results");
  const backdrop = makeEl<HTMLDivElement>("div", "ac-results__backdrop");
  const card = makeEl<HTMLDivElement>("div", "ac-results__card");

  // The race director fills in the event-specific title and timing class.

  const eyebrow = makeEl<HTMLParagraphElement>("p", "ac-results__eyebrow", "MIDNIGHT TOKYO");
  const title = makeEl<HTMLHeadingElement>("h1", "ac-results__title", "RACE COMPLETE");

  // --- dynamic stat fields (cached for setResults) ---
  const stats = makeEl<HTMLDivElement>("div", "ac-results__stats");
  const timeRow = statRow("TIME", "ac-results__time", "0:00");
  const lapsRow = statRow("LAPS", "ac-results__laps", "0");
  const scoreRow = statRow("SCORE", "ac-results__score", "0");
  const placeRow = statRow("PLACE", "ac-results__place", "—");
  const earnedRow = statRow("CREDITS", "ac-results__earned", "+0");
  stats.appendChild(timeRow.row);
  stats.appendChild(lapsRow.row);
  stats.appendChild(scoreRow.row);
  stats.appendChild(placeRow.row);
  stats.appendChild(earnedRow.row);

  // --- wallet balance line ---
  const walletRow = makeEl<HTMLDivElement>("div", "ac-results__wallet");
  const walletLabel = makeEl<HTMLSpanElement>("span", "ac-results__wallet-label", "WALLET");
  const coinBadge = makeEl<HTMLSpanElement>("span", "ac-coin", "◆");
  const walletValue = makeEl<HTMLSpanElement>("span", "ac-results__wallet-value", "0");
  walletRow.appendChild(walletLabel);
  walletRow.appendChild(coinBadge);
  walletRow.appendChild(walletValue);

  // --- buttons ---
  const buttons = makeEl<HTMLDivElement>("div", "ac-results__buttons");
  const nextButton = makeEl<HTMLButtonElement>("button", "ac-btn ac-btn--primary", "Next Race");
  nextButton.type = "button";
  nextButton.dataset.action = "continue";
  const retryButton = makeEl<HTMLButtonElement>("button", "ac-btn ac-btn--secondary", "Retry");
  retryButton.type = "button";
  retryButton.dataset.action = "retry";
  const storeButton = makeEl<HTMLButtonElement>("button", "ac-btn ac-btn--secondary", "Pit shop");
  storeButton.type = "button";
  storeButton.dataset.action = "store";
  buttons.appendChild(nextButton);
  buttons.appendChild(retryButton);
  buttons.appendChild(storeButton);

  nextButton.addEventListener("click", options.onContinue);
  retryButton.addEventListener("click", options.onRetry);
  storeButton.addEventListener("click", options.onStore);

  // Some touch browsers deliver a complete pointer pair after a long
  // steering gesture but suppress the compatibility click. Prefer native
  // activation. Recover only a short, stationary tap on the same button.
  for (const button of [nextButton, retryButton, storeButton]) {
    let tap: PointerEvent | undefined;
    let sequence = 0;
    button.addEventListener("pointerdown", e => {
      sequence++;
      tap = e.isPrimary && e.pointerType === "touch" ? e : undefined;
    });
    button.addEventListener("pointermove", e => {
      if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 10) tap = undefined;
    });
    button.addEventListener("pointercancel", () => { tap = undefined; });
    button.addEventListener("click", () => { sequence++; });
    button.addEventListener("pointerup", e => {
      const start = tap;
      tap = undefined;
      if (!start || start.pointerId !== e.pointerId || e.timeStamp - start.timeStamp > 500 ||
          !button.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
      const token = sequence;
      window.setTimeout(() => {
        if (sequence === token && overlay.classList.contains("is-active") && button.isConnected) button.click();
      }, 100);
    });
  }

  // --- assemble ---

  const slip = dispatchSlip(card, title, eyebrow);
  slip.roll.appendChild(stats);
  slip.roll.appendChild(walletRow);
  const setCup = cupSlip(card, buttons, nextButton);
  card.appendChild(buttons);
  overlay.appendChild(backdrop);
  overlay.appendChild(card);

  const screen = overlay as ResultsScreen;
  screen.setResults = (data: ResultsData): void => {
    const earned = computeCoinsEarned(data);
    slip.setRace(data);
    setCup(data, formatPlacement);
    if (data.cup) {
      title.textContent = data.placement === 1 ? "Victory" : data.placement <= 3 ? "Podium" : "Finish";
      eyebrow.textContent = "Championship / Race " + data.cup.round;
    }
    timeRow.value.textContent = finishClock(data.time);
    lapsRow.value.textContent = `${Math.max(0, Math.floor(data.laps))}`;
    scoreRow.value.textContent = `${Math.max(0, Math.floor(data.score))}`;
    placeRow.value.textContent = data.retired ? "DNF" : formatPlacement(data.placement);
    earnedRow.value.textContent = `+${earned}`;
    walletValue.textContent = `${getWallet().coins}`;
  };
  // Initialize the wallet display from the current balance.
  walletValue.textContent = `${getWallet().coins}`;

  return screen;
}
