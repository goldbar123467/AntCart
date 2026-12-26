// Store / shop overlay for AntCarts — Wave 3.
//
// Ant + house themed using the race-track palette (CSS vars from style.css).
// Shows the PIT SHOP: a Crumb Coin balance badge, a sectioned grid of
// catalog items (Cosmetics + Powerups), and a Back button. Owned cosmetics show
// "Owned"/"Equip" instead of Buy; the equipped cosmetic shows "Equipped".
// Insufficient funds disable Buy and paint the price red.
//
// Built programmatically (createElement + appendChild) so `refresh()` can
// re-render the grid from wallet + inventory state, and so the module is
// unit-testable with a tiny document stub (no jsdom). No Three.js.

import { STORE_CATALOG, getCosmetics, getPowerups, type StoreItem } from "../../game/economy/storeCatalog";
import { getWallet } from "../../game/economy/currency";
import { trailRack } from "./trailRack";
import { loadTrails, trails } from "../../game/economy/trails";
import { paintRack } from "./paintRack";
import { loadInventory, buyItem, equipCosmetic, type Inventory } from "../../game/economy/inventory";

export interface StoreScreenOptions {
  /** Called when the player taps Back — caller decides the destination phase. */
  onBack: () => void;
}

export interface StoreScreen extends HTMLDivElement {
  /** Re-read wallet + inventory and re-render the grid. Call after every buy. */
  refresh(): void;
}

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

export function createStoreScreen(options: StoreScreenOptions): StoreScreen {
  const overlay = makeEl<HTMLDivElement>("div", "ac-screen ac-store");
  const backdrop = makeEl<HTMLDivElement>("div", "ac-store__backdrop");
  const card = makeEl<HTMLDivElement>("div", "ac-store__card");

  // --- header ---
  const header = makeEl<HTMLDivElement>("div", "ac-store__header");
  const eyebrow = makeEl<HTMLParagraphElement>("p", "ac-store__eyebrow", "TAB 13   /   NIGHT SHIFT");
  const title = makeEl<HTMLHeadingElement>("h1", "ac-store__title", "TICK’S PARTS");

  // coin balance badge
  const coinBadge = makeEl<HTMLDivElement>("div", "ac-coin-badge");
  const coinIcon = makeEl<HTMLSpanElement>("span", "ac-coin", "◆");
  const coinValue = makeEl<HTMLSpanElement>("span", "ac-coin-badge__value", "0");
  coinBadge.appendChild(coinIcon);
  coinBadge.appendChild(coinValue);

  header.appendChild(eyebrow);
  header.appendChild(title);
  header.appendChild(coinBadge);

  // --- scrollable grid area ---
  const gridWrap = makeEl<HTMLDivElement>("div", "ac-store__grid-wrap");

  // --- footer / back ---
  const footer = makeEl<HTMLDivElement>("div", "ac-store__footer");
  let shelf: "parts" | "trails" = "parts";
  const positions = { parts: 0, trails: 0 };
  const parts = makeEl<HTMLButtonElement>("button", "store-shelf", "Parts");
  const streamers = makeEl<HTMLButtonElement>("button", "store-shelf", "Trails");
  const count = makeEl<HTMLSpanElement>("span", "store-shelf__count");
  streamers.appendChild(count);
  for (const [button, key] of [
    [parts, "parts"],
    [streamers, "trails"],
  ] as const) {
    button.type = "button";
    button.dataset.shelf = key;
    button.addEventListener("click", () => {
      if (shelf === key) return;
      positions[shelf] = gridWrap.scrollTop;
      shelf = key;
      refresh();
      gridWrap.scrollTop = positions[key];
      updatePager();
    });
    footer.appendChild(button);
  }
  // The shelf can outgrow a short landscape screen. Advance to the first
  // cropped row with one tap, while leaving native scrolling unrestricted.
  const more = makeEl<HTMLButtonElement>("button", "store-pager");
  more.type = "button";
  more.hidden = true;
  more.innerHTML =
    '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 3L12 11 23 3V9L12 17 1 9ZM1 11L12 19 23 11V16L12 24 1 16Z" fill="currentColor"/></svg>';
  function updatePager() {
    const limit = gridWrap.scrollHeight - gridWrap.clientHeight;
    more.hidden = !(limit >= 2);
    if (more.hidden) return;
    const cursor = Math.round((100 * gridWrap.scrollTop) / limit);
    if (cursor !== Number(more.dataset.cursor)) {
      more.dataset.cursor = String(cursor);
      more.style.setProperty("--reel", String(Math.max(0, Math.min(100, cursor))) + "%");
    }
    const end = gridWrap.scrollTop >= limit - 2;
    if (more.dataset.end === String(end)) return;
    more.dataset.end = String(end);
    more.setAttribute("aria-label", end ? "Back to top" : "More items");
    more.firstElementChild!.textContent = end ? "Top" : "More";
  }
  more.addEventListener("click", () => {
    const view = gridWrap.getBoundingClientRect();
    let step = view.height * 0.85;
    for (const row of gridWrap.querySelectorAll(".trail-tag,.ink-ticket,.ac-store-card")) {
      const b = row.getBoundingClientRect();
      if (b.bottom > view.bottom + 1 && b.top > view.top + 4) {
        step = Math.min(view.height, b.top - view.top - 2);
        break;
      }
    }
    gridWrap.scrollTop = more.dataset.end === "true" ? 0 : gridWrap.scrollTop + step;
    updatePager();
  });
  gridWrap.addEventListener("scroll", updatePager);
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(updatePager).observe(gridWrap);
  footer.appendChild(more);
  const backButton = makeEl<HTMLButtonElement>("button", "ac-btn ac-btn--secondary", "Back");
  backButton.type = "button";
  backButton.dataset.action = "back";
  footer.appendChild(backButton);
  backButton.addEventListener("click", options.onBack);

  // --- assemble static frame ---
  card.appendChild(header);
  card.appendChild(gridWrap);
  card.appendChild(footer);
  overlay.appendChild(backdrop);
  overlay.appendChild(card);

  // --- render a single store card ---
  function renderCard(item: StoreItem, inv: Inventory, coins: number): HTMLDivElement {
    const cardEl = makeEl<HTMLDivElement>("div", "ac-store-card");
    cardEl.style.setProperty("--ac-card-accent", item.accent);

    const iconWrap = makeEl<HTMLDivElement>("div", "ac-store-card__icon");
    const icon = makeEl<HTMLSpanElement>("span", "ac-store-card__icon-glyph", item.icon);
    iconWrap.appendChild(icon);

    const body = makeEl<HTMLDivElement>("div", "ac-store-card__body");
    const name = makeEl<HTMLHeadingElement>("h3", "ac-store-card__name", item.name);
    const desc = makeEl<HTMLParagraphElement>("p", "ac-store-card__desc", item.desc);
    body.appendChild(name);
    body.appendChild(desc);

    // stock count for powerups
    if (item.kind === "powerup") {
      const have = inv.powerupStock[item.id] ?? 0;
      if (have > 0) {
        const stock = makeEl<HTMLSpanElement>("span", "ac-store-card__stock", `In stock: ${have}`);
        body.appendChild(stock);
      }
    }

    // action area: price + button
    const action = makeEl<HTMLDivElement>("div", "ac-store-card__action");
    const priceEl = makeEl<HTMLSpanElement>("span", "ac-store-card__price", `${item.price}`);
    const priceCoin = makeEl<HTMLSpanElement>("span", "ac-coin", "◆");
    action.appendChild(priceCoin);
    action.appendChild(priceEl);

    if (item.kind === "cosmetic") {
      const owned = inv.ownedCosmetics.includes(item.id);
      const equipped = inv.equippedCosmetic === item.id;
      if (equipped) {
        const equippedBtn = makeEl<HTMLButtonElement>(
          "button",
          "ac-btn ac-btn--secondary ac-store-card__btn ac-store-card__btn--equipped",
          "Equipped",
        );
        equippedBtn.type = "button";
        equippedBtn.disabled = true;
        action.appendChild(equippedBtn);
      } else if (owned) {
        const equipBtn = makeEl<HTMLButtonElement>(
          "button",
          "ac-btn ac-btn--secondary ac-store-card__btn ac-store-card__btn--equip",
          "Equip",
        );
        equipBtn.type = "button";
        equipBtn.dataset.action = "equip";
        equipBtn.dataset.itemId = item.id;
        equipBtn.addEventListener("click", () => {
          equipCosmetic(item.id);
          refresh();
        });
        action.appendChild(equipBtn);
        const ownedTag = makeEl<HTMLSpanElement>("span", "ac-store-card__owned-tag", "Owned");
        action.appendChild(ownedTag);
      } else {
        const buyBtn = makeEl<HTMLButtonElement>(
          "button",
          "ac-btn ac-btn--primary ac-store-card__btn ac-store-card__btn--buy",
          "Buy",
        );
        buyBtn.type = "button";
        buyBtn.dataset.action = "buy";
        buyBtn.dataset.itemId = item.id;
        if (coins < item.price) {
          buyBtn.disabled = true;
          buyBtn.classList.add("ac-store-card__btn--disabled");
          priceEl.classList.add("ac-store-card__price--insufficient");
        }
        buyBtn.addEventListener("click", () => {
          buyItem(item.id);
          refresh();
        });
        action.appendChild(buyBtn);
      }
    } else {
      // powerup — always buyable if affordable
      const buyBtn = makeEl<HTMLButtonElement>(
        "button",
        "ac-btn ac-btn--primary ac-store-card__btn ac-store-card__btn--buy",
        "Buy",
      );
      buyBtn.type = "button";
      buyBtn.dataset.action = "buy";
      buyBtn.dataset.itemId = item.id;
      if (coins < item.price) {
        buyBtn.disabled = true;
        buyBtn.classList.add("ac-store-card__btn--disabled");
        priceEl.classList.add("ac-store-card__price--insufficient");
      }
      buyBtn.addEventListener("click", () => {
        buyItem(item.id);
        refresh();
      });
      action.appendChild(buyBtn);
    }

    cardEl.appendChild(iconWrap);
    cardEl.appendChild(body);
    cardEl.appendChild(action);
    return cardEl;
  }

  function renderSection(
    titleText: string,
    items: StoreItem[],
    inv: Inventory,
    coins: number,
  ): HTMLDivElement {
    const section = makeEl<HTMLDivElement>("div", "ac-store__section");
    const heading = makeEl<HTMLHeadingElement>("h2", "ac-store__section-title", titleText);
    const grid = makeEl<HTMLDivElement>("div", "ac-store-grid");
    section.appendChild(heading);
    for (const item of items) {
      grid.appendChild(renderCard(item, inv, coins));
    }
    section.appendChild(grid);
    return section;
  }

  // --- refresh: re-read state + re-render grid ---
  function refresh(): void {
    const inv = loadInventory();
    const coins = getWallet().coins;
    coinValue.textContent = `${coins}`;

    const scroll = gridWrap.scrollTop;
    const focus = document.activeElement as HTMLElement | null;
    const paint = focus?.dataset?.paint;
    const item = focus?.dataset?.itemId;
    // clear previous grid content
    while (gridWrap.firstChild) {
      gridWrap.removeChild(gridWrap.firstChild);
    }
    parts.setAttribute("aria-pressed", String(shelf === "parts"));
    streamers.setAttribute("aria-pressed", String(shelf === "trails"));
    count.textContent = loadTrails().owned.length + " / " + trails.length;
    if (shelf === "trails") {
      gridWrap.appendChild(trailRack());
      updatePager();
      return;
    }
    gridWrap.appendChild(paintRack(inv, refresh));
    gridWrap.appendChild(renderSection("Paint & salvage", getCosmetics(), inv, coins));
    gridWrap.appendChild(renderSection("One-shot contraband", getPowerups(), inv, coins));
    gridWrap.scrollTop = scroll;
    // The paint rack is rebuilt to clear any formerly fitted catalog part.
    // Restore keyboard focus without making the page snap to a different row.
    if (paint || item) {
      const focused = Array.from(gridWrap.querySelectorAll<HTMLButtonElement>("button")).find((b) =>
        paint ? b.dataset.paint === paint : b.dataset.itemId === item,
      );
      focused?.focus({ preventScroll: true });
    }
    updatePager();
  }

  const screen = overlay as StoreScreen;
  screen.refresh = () => {
    shelf = "parts";
    positions.parts = positions.trails = 0;
    gridWrap.scrollTop = 0;
    refresh();
  };
  // Initial render.
  refresh();

  // Expose catalog length on the overlay for lightweight tests/inspection.
  (screen as StoreScreen & { catalogCount?: number }).catalogCount = STORE_CATALOG.length;

  return screen;
}
