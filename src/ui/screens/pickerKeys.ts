import "./pickerKeys.css";

const horizontal = new Set(["ArrowLeft", "ArrowRight"]);
const arrows = new Set([...horizontal, "ArrowUp", "ArrowDown"]);

// Measure only on a key press. The same route grid can have two or five
// columns after rotation and some chassis are hidden behind the small tabs.
function neighbor(buttons: HTMLButtonElement[], active: HTMLButtonElement, key: string) {
  const side = horizontal.has(key);
  const sign = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
  const box = active.getBoundingClientRect();
  let best = Infinity;
  let target: HTMLButtonElement | undefined;
  for (const button of buttons) {
    if (button === active) continue;
    const r = button.getBoundingClientRect();
    const dx = (r.left + r.right - box.left - box.right) / 2;
    const dy = (r.top + r.bottom - box.top - box.bottom) / 2;
    const along = (side ? dx : dy) * sign;
    if (along <= Math.min(side ? box.width : box.height, side ? r.width : r.height) * 0.48) continue;
    // Prefer the same row or column. Ignore skewed edges of adjacent
    // buttons, and break ties in favour of the nearer centre.
    const separation = side
      ? Math.max(0, r.top - box.bottom, box.top - r.bottom)
      : Math.max(0, r.left - box.right, box.left - r.right);
    const score = along + separation * 3 + Math.abs(side ? dy : dx) * 0.25;
    if (score < best) {
      best = score;
      target = button;
    }
  }
  return target;
}

export function mountPickerKeys(garage: HTMLElement, choose: (index: number) => void, total: number) {
  const launch = garage.querySelector<HTMLButtonElement>("[data-launch]")!;
  const book = garage.querySelector<HTMLDialogElement>(".route-book")!;
  const catalog = garage.querySelector<HTMLButtonElement>("[data-all-routes]")!;
  const goals = book.querySelector<HTMLButtonElement>("button[data-view=goals]")!;
  // The top number row is 1 through 9 followed by 0. Both surfaces expose
  // the same shortcuts, while a modal outside the index owns its own keys.
  for (const group of [".g-routes [data-track]", ".route-book [data-pick]"]) {
    garage.querySelectorAll(group).forEach((card, index) => {
      if (index < 10) card.setAttribute("aria-keyshortcuts", String((index + 1) % 10));
    });
  }
  // Capture allows arrows inside native dialogs while their own Escape
  // handlers still shield the garage and the main menu.
  window.addEventListener(
    "keydown",
    (event) => {
      const key = event.key;
      const digit = /^[0-9]$/.test(key);
      const indexKey = event.code === "KeyI" || event.code === "KeyG";
      if (!arrows.has(key) && !digit && key !== "Home" && key !== "End" && !indexKey) return;
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.isComposing
      )
        return;
      const inGarage = garage.classList.contains("is-active");
      const screen = inGarage ? garage : document.querySelector<HTMLElement>(".ac-start.is-active");
      if (!screen) return;
      const modal = screen.querySelector<HTMLDialogElement>("dialog[open]");
      const active = document.activeElement;
      if (active?.matches("input,select,textarea,[contenteditable]")) return;
      if (inGarage && (!modal || modal === book)) {
        const number = key === "0" ? 10 : Number(key);
        if (digit && number <= total) {
          event.preventDefault();
          if (event.repeat) return;
          if (book.open) book.close();
          choose(number - 1);
          launch.focus({ preventScroll: true });
          return;
        }
        if (indexKey && !event.repeat) {
          event.preventDefault();
          if (event.code === "KeyG") {
            if (!book.open) catalog.click();
            goals.click();
          } else if (book.open) book.close();
          else catalog.click();
          return;
        }
        if (!modal && active?.matches("[data-track]")) {
          // Horizontal movement and Home/End belong to the live ticket strip.
          if (horizontal.has(key) || key === "Home" || key === "End") return;
          if (key === "ArrowDown") {
            event.preventDefault();
            launch.focus({ preventScroll: true });
            return;
          }
        }
      }
      const scope = modal ?? screen;
      const buttons = Array.from(scope.querySelectorAll<HTMLButtonElement>("button:enabled")).filter(
        (b) => b.offsetWidth > 0 && !b.matches('[data-track][aria-pressed="false"]'),
      );
      if (!buttons.length) return;
      let pick: HTMLButtonElement | undefined;
      const focused = active instanceof HTMLButtonElement && scope.contains(active);
      if (key === "Home" || key === "End") {
        const list = modal === book ? buttons.filter((b) => b.hasAttribute("data-pick")) : buttons;
        pick = key === "Home" ? list[0] : list.at(-1);
      } else if (arrows.has(key)) {
        if (!focused)
          pick =
            buttons.find((b) =>
              b.matches('[data-driver][aria-pressed="true"],[data-kart][aria-pressed="true"]'),
            ) ?? buttons[0];
        else pick = neighbor(buttons, active, key);
      } else return;
      event.preventDefault();
      pick?.focus();
    },
    true,
  );
}
