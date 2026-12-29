import type { StoryState, StoryRequest } from "../../game/campaign/state";
import { parts, abilities, paintFor, paints, type ParcelReceipt } from "../../game/campaign/workshop";
import { cups, type CupId } from "../../game/simulation/cups";
import { kartsOut } from "../../game/kartParts";
import { chassis, drivers, type Build } from "../../game/simulation/roster";
import { courses } from "../../game/simulation/grandPrix";
import { tapeIcon } from "../screens/stamps";
import { art, key, episode, storyCircuits, type Frame } from "./deck";
import { briefing, buildPicker, results, standings, credits, tapeLog, recording, rematches, type FinishIssue } from "./broadcast";
import { tabs, bench, archive, catalogue, enamel, parcels, type Equipment, type Tab } from "./counter";
import { print } from "./print";
import { mountStoryPreview } from "../../render/storyPreview";
import "./radio.css";

interface DeckOptions {
  kit?: import("three").Group;
  onRace: () => void | Promise<void>;
  onReturn: () => void;
  onAction: (action: StoryRequest) => Promise<StoryState>;
}

type Page = "home" | "build" | "tapes" | "air" | "scores" | "replays" | Tab |
  "catalogue" | "paint" | "reveal" | "history";

function shopTab(page: Page): Tab | undefined {
  if (page === "parts" || page === "abilities") return page;
  if (["parcels", "catalogue", "paint", "reveal", "history"].includes(page)) return "parcels";
}

export function createCampaign({ kit, onRace, onReturn, onAction }: DeckOptions) {
  const el = document.createElement("section");
  el.className = "ac-screen frequency";
  el.setAttribute("aria-label", "Story · Last seat on the night run");

  let state: StoryState;
  let page: Page = "home";
  let ride: Build;
  let equipment: Equipment = "motor";
  let mode = "pro";
  let cup: CupId = "pirate";
  let track = 0;
  let receipt: ParcelReceipt;
  let paint = paints[0];
  let error: FinishIssue | undefined;
  let pending = false;
  let dispose: (() => void) | undefined;
  const paperObserver = new ResizeObserver(hint);

  function hint() {
    const sheet = el.querySelector<HTMLElement>(".fm-paper");
    if (sheet) sheet.classList.toggle("fm-more", sheet.scrollTop + sheet.clientHeight + 1 < sheet.scrollHeight);
  }

  // Shop and log navigation are local to the tape. Only committed data from
  // the campaign session can update the rank, owned gear or a revealed paint.
  function currentParcel() {
    const parcels = state.workshop.parcels;
    const last = state.last?.parcel;
    return last && parcels.includes(last) ? last : parcels[0];
  }

  function frame(): Frame {
    switch (page) {
      case "home":
        if (state.last) return results(state);
        if (state.run.finishes.length === 3 && state.champion) return credits(state);
        return briefing(state, error);
      case "scores": return standings(state);
      case "tapes": return tapeLog(state, track);
      case "air": return recording(state, track);
      case "build": return buildPicker(state, ride);
      case "replays": return rematches(cup, mode);
      case "parts":
      case "abilities": return bench(state, equipment);
      case "parcels": return parcels(state.workshop, currentParcel());
      case "history": return archive(state.workshop);
      case "catalogue": return catalogue(state.workshop);
      case "paint": return enamel(state.workshop, paint);
      case "reveal": return enamel(state.workshop, paint, receipt);
    }
  }

  function release() {
    paperObserver.disconnect();
    dispose?.();
    dispose = undefined;
    el.replaceChildren();
  }

  function render(focus?: string, keepScroll = false) {
    const scroll = keepScroll ? el.querySelector(".fm-paper")?.scrollTop ?? 0 : 0;
    release();
    const { run, workshop: w } = state;
    const tab = shopTab(page);
    const f = frame();
    const current = episode(run, !!state.last);
    const route = page === "tapes" || page === "air" ? storyCircuits[track] : current.route;
    const backLabel = page === "home" ? "Menu" : "Back";
    const header = tab ? tabs(w, tab) : `<div class="fm-station">${tapeIcon} Tab 13 <span>Night radio · 2091</span></div>`;
    const wallet = `<span class="fm-balance">${w.rivets} <span>rivets</span></span>`;
    const store = tab || state.active ? wallet : key("parts", "Workshop " + wallet, "fm-shop");
    el.dataset.page = page;
    el.dataset.shop = String(!!tab);
    el.style.setProperty("--district", `url("${art[route.id] ?? "/assets/cards/" + route.id + ".webp"}")`);
    el.innerHTML = `<div class="fm-deck">
      <header>${key("back", "‹ " + backLabel, "fm-back")}${header}${store}</header>
      <div class="fm-picture">${f.picture}</div>
      <article class="fm-paper" aria-label="Cassette label" tabindex="0">
        <div><div class="fm-error" role="alert"></div>${f.paper}</div>
      </article>
      <span class="fm-arrow" aria-hidden="true">↓</span>
      <footer>${f.controls}</footer>
    </div>`;
    const paper = el.querySelector<HTMLElement>(".fm-paper")!;
    const issue = el.querySelector<HTMLElement>(".fm-hold");
    if (issue && error) issue.textContent = error.text;
    paper.scrollTop = scroll;
    paper.addEventListener("scroll", hint, { passive: true });
    paperObserver.observe(paper);
    paperObserver.observe(paper.firstElementChild!);
    hint();

    const hero = el.querySelector<HTMLElement>(".fm-preview");
    if (hero && f.preview) {
      const chosen = page === "build" ? ride : run;
      const progress = state.champion ? 9 : current.number + Number(!!state.last);
      hero.insertAdjacentHTML("beforeend", print(f.preview.item, progress, chosen.kart));
      dispose = mountStoryPreview(hero.querySelector("div")!, f.preview.item, {
        driver: chosen.driver, kart: chosen.kart, ...w.fitted, ...f.preview, progress,
        kit, champion: state.champion,
      });
    }

    const preferred = focus && el.querySelector<HTMLButtonElement>(`[data-do="${focus}"]:not(:disabled)`);
    const primary = el.querySelector<HTMLButtonElement>(".fm-go:not(:disabled)");
    const fallback = el.querySelector<HTMLButtonElement>(".fm-back")!;
    (preferred || (tab ? el.querySelector<HTMLButtonElement>(".fm-tabs [aria-pressed=true]") : primary)
      || fallback).focus({ preventScroll: true });
    if (preferred && paper.contains(preferred)) preferred.scrollIntoView({ block: "nearest" });
  }

  function update(s: StoryState, message?: FinishIssue) {
    state = s;
    page = "home";
    error = message;
    render();
  }

  function show(next: Page, focus?: string) {
    const same = next === page;
    page = next;
    render(focus, same);
  }

  function back() {
    if (pending || !state) return;
    switch (page) {
      case "home":
        onReturn();
        document.querySelector<HTMLElement>(".ac-start [data-action=story]")?.focus({ preventScroll: true });
        break;
      case "paint": show("catalogue", "paint-" + paint.id); break;
      case "air": show("tapes", "play-" + track); break;
      case "reveal":
      case "catalogue":
      case "history": show("parcels"); break;
      default: show("home");
    }
  }

  async function command(action: string) {
    if (action === "back") return back();
    if (action === "home" || action === "scores" || action === "history" || action === "catalogue")
      return show(action);
    if (action === "parts" || action === "abilities" || action === "parcels") {
      equipment = action === "abilities" ? "splice" : "motor";
      return show(action);
    }
    if (action === "race") return onRace();
    if (action === "tapes") {
      if (page !== "air") track = episode(state.run, !!state.last).number;
      return show("tapes", "play-" + track);
    }
    if (action === "air") return show("air");
    if (action.startsWith("play-")) {
      track = Number(action.slice(5));
      return show("tapes", action);
    }
    if (action === "replays") {
      cup = state.run.id;
      mode = "pro";
      return show("replays");
    }
    if (action.startsWith("mode-") || action.startsWith("cup-")) {
      mode = courses.find((c) => "mode-" + c.id === action)?.id ?? mode;
      cup = cups.find((c) => "cup-" + c.id === action)?.id ?? cup;
      return show("replays", action);
    }
    if (action === "build") {
      ride = { driver: state.run.driver, kart: state.run.kart };
      return show("build");
    }
    if (action.startsWith("driver-") || action.startsWith("kart-")) {
      const driver = action.startsWith("driver-");
      const idx = driver ? "driver" : "kart";
      const n = driver ? drivers.length : kartsOut();
      ride[idx] = (ride[idx] + n + (action.endsWith("next") ? 1 : -1)) % n;
      return show("build", action);
    }
    if (action.startsWith("item-")) {
      equipment = [...parts, ...abilities].find((item) => "item-" + item.id === action)!.id;
      return show(page, action);
    }
    if (action.startsWith("paint-")) {
      paint = paintFor(action.slice(6))!;
      return show("paint");
    }
    if (action.startsWith("receipt-")) {
      receipt = state.workshop.receipts[Number(action.slice(8))];
      paint = paintFor(receipt.paint)!;
      return show("reveal");
    }

    pending = true;
    el.setAttribute("aria-busy", "true");
    if (action === "open") {
      const id = currentParcel();
      // The session supplies the random ticket inside its write lock.
      state = await onAction({ type: "open", id });
      receipt = state.workshop.receipts.find((r) => r.id === id)!;
      paint = paintFor(receipt.paint)!;
      return show("reveal");
    }
    if (action === "buy" || action === "fit" || action === "remove") {
      const enamel = page === "paint" || page === "reveal";
      const id = enamel ? paint.id : equipment;
      state = await onAction({ type: action, id });
      return show(enamel ? "paint" : page, enamel ? "home" : "item-" + id);
    }
    if (action === "replay") state = await onAction({ type: action, id: cup, mode });
    if (action === "set-build") state = await onAction({ type: "build", ...ride });
    if (action === "advance" || action === "rematch" || action === "rewind" || action === "abandon")
      state = await onAction({ type: action });
    update(state);
    if (action === "rewind") await onRace();
  }

  el.addEventListener("click", async (event) => {
    const clicked = (event.target as Element).closest<HTMLButtonElement>("button[data-do]");
    if (pending || !clicked || clicked.disabled) return;
    try {
      if (clicked.dataset.do === "race") pending = true;
      await command(clicked.dataset.do!);
    } catch (reason) {
      const issue = el.querySelector<HTMLElement>(".fm-error");
      if (issue) {
        issue.textContent = reason instanceof Error ? reason.message : "Could not save. Try again.";
        const slip = issue.closest<HTMLElement>(".fm-paper");
        if (slip) slip.scrollTop = 0;
      }
    } finally {
      pending = false;
      el.removeAttribute("aria-busy");
    }
  });
  el.addEventListener("keydown", (event) => {
    if (!(event.target instanceof HTMLButtonElement)) return;
    const group = event.target.closest(".fm-tabs, .fm-list, .fm-modes, footer");
    if (!group || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const keys = [...group.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const delta = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
    keys[(keys.indexOf(event.target) + delta + keys.length) % keys.length]?.focus();
  });
  return { el, release, update, back };
}
