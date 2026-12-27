import { items, type Fighter } from "../../game/simulation/battle";
import "./battleHud.css";
/** One mark per item, on a 48 by 48 sheet. The mystery box prints them too. */
export const dieCuts = [
  '<path d="M12 34L25 9L27 20L39 7L34 26L43 22L30 40H16Z"/><path fill="#17112a" d="M20 36L29 24L26 36Z"/>',
  '<path d="M31 2L9 28H22L17 46L40 17H27Z"/><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="2"/>',
  '<path d="M23 4Q10 20 12 27Q14 38 24 37Q41 34 33 20Z"/><ellipse fill="none" stroke="currentColor" stroke-width="3" cx="24" cy="37" rx="20" ry="5"/><path fill="white" d="M21 16Q13 25 21 29Z"/>',
  '<path stroke="currentColor" stroke-width="4" fill="none" d="M15 9A17 17 0 1 0 32 9M2 24H15L21 13L27 34L32 24H46"/>',
  '<path d="M24 3L42 10L38 31L24 45L10 31L6 10Z"/><path fill="#17112a" d="M24 10L35 14L32 28L24 37Z"/>',
  '<path d="M6 6H18V28Q24 39 30 28V6H42V29Q26 59 6 29Z"/><path fill="#17112a" d="M4 13H44V17H4Z"/>',
];

// The same six die cuts are printed on the slot, the fire key and live timers.
const symbols = dieCuts.map(
  (shape) => '<svg aria-hidden="true" viewBox="0 0 48 48" fill="currentColor">' + shape + "</svg>",
);
const effects = ["Speed burst", "Seek ahead", "Drop slick", "Pulse blast", "Block hit", "Pull + phase"];

function effectTimer(host: HTMLElement, id: number) {
  const el = document.createElement("span");
  el.style.color = items[id].color;
  el.title = items[id].name;
  el.innerHTML = symbols[id] + "<b></b>";
  el.hidden = true;
  host.appendChild(el);
  const timer = el.querySelector("b")!;
  let ticks = 0;
  return (seconds: number) => {
    const next = Math.max(0, Math.ceil(seconds * 10));
    if (next === ticks) return;
    if (!next || !ticks) el.hidden = next === 0;
    if (next) timer.textContent = (next / 10).toFixed(1);
    ticks = next;
  };
}

export function battleHud() {
  const el = document.createElement("aside");
  el.className = "combat";
  el.hidden = true;
  el.innerHTML =
    '<div class="item-badge" hidden><i></i><div><strong></strong><small></small></div><b></b></div><div class="buffs"></div><strong class="rail-warn" hidden></strong><strong class="volt-warn" hidden>' +
    symbols[1] +
    "<b></b><kbd>E</kbd></strong>";
  document.body.appendChild(el);
  const slot = el.querySelector<HTMLElement>(".item-badge")!,
    icon = slot.querySelector("i")!,
    name = slot.querySelector("strong")!,
    effect = slot.querySelector("small")!,
    stock = slot.querySelector("b")!,
    chips = el.querySelector<HTMLElement>(".buffs")!,
    rail = el.querySelector<HTMLElement>(".rail-warn")!,
    volt = el.querySelector<HTMLElement>(".volt-warn")!,
    advice = volt.querySelector("b")!;
  const nitro = effectTimer(chips, 0),
    shield = effectTimer(chips, 4),
    phase = effectTimer(chips, 5);
  let selected = -1,
    amount = 0,
    danger = 0,
    alarm = 0;
  let fire: HTMLElement | null = null,
    jump: HTMLElement | null = null;
  function paintKey() {
    if (!fire) return;
    const info = items[selected];
    fire.classList.toggle("loaded", !!info);
    fire.setAttribute("aria-label", info ? "Fire " + info.name : "Item slot empty");
    fire.style.setProperty("--hue", info?.color ?? "var(--ice)");
    fire.querySelector("strong")!.innerHTML = info ? symbols[selected] : "ITEM";
    fire.querySelector("span")!.textContent = info ? "FIRE" : "EMPTY";
  }
  return {
    show() {
      el.hidden = false;
      // Touch controls mount after the inventory is first read.
      if (!fire) {
        fire = document.querySelector<HTMLElement>("[data-pad=item]");
        jump = document.querySelector<HTMLElement>("[data-pad=drift]");
        paintKey();
      }
    },
    hide() {
      el.hidden = true;
    },
    select(id: number, count: number) {
      if (id === selected && count === amount) return;
      const changed = id !== selected;
      selected = id;
      amount = count;
      if (changed) paintKey();
      slot.hidden = id < 0;
      if (id < 0) return;
      if (changed) {
        const info = items[id];
        slot.style.setProperty("--hue", info.color);
        icon.innerHTML = symbols[id];
        name.textContent = info.name;
        effect.textContent = effects[id];
      }
      stock.textContent = "×" + count;
    },
    /** A Volt is on its way: 1 while it closes in, 2 when it is time to hop. */
    alert(level: number, flying = false) {
      const next = level === 2 && flying ? 3 : level;
      if (next === alarm) return;
      alarm = next;
      volt.hidden = !level;
      volt.classList.toggle("now", level === 2);
      jump?.classList.toggle("now", level === 2);
      if (level) advice.textContent = next === 3 ? "Roll!" : next === 2 ? "Hop!" : "Volt behind";
    },
    frame(r: Fighter, warn: boolean, right: boolean) {
      nitro(r.nitro);
      shield(r.shield);
      phase(r.phase);
      const warning = warn ? (right ? 2 : 1) : 0;
      if (warning === danger) return;
      danger = warning;
      rail.hidden = !warn;
      if (warn) rail.textContent = right ? "Train / Clear right" : "Train / Clear center";
    },
  };
}
