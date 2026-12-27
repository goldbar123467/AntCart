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
// The reel in the slot: three rounds of the six marks, each on its own color,
// with the last one repeated in front so that it can run past and settle.
const reelRound = items.length;
const reel = Array.from({ length: reelRound * 3 + 1 }, (_, i) => {
  const id = (i + reelRound - 1) % reelRound;
  return `<span style="--hue:${items[id].color}">${symbols[id]}</span>`;
}).join("");
const tile = 2.6;
const reelMs = 460;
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

export function battleHud(reduced = false) {
  const el = document.createElement("aside");
  el.className = "combat";
  el.hidden = true;
  el.innerHTML =
    '<div class="item-badge" hidden><i><span class="reel">' +
    reel +
    '</span><u></u></i><div><strong></strong><small></small></div><b></b></div><div class="buffs"></div><strong class="rail-warn" hidden></strong><strong class="volt-warn" hidden>' +
    symbols[1] +
    "<b></b><kbd>E</kbd></strong>";
  document.body.appendChild(el);
  const slot = el.querySelector<HTMLElement>(".item-badge")!,
    strip = slot.querySelector<HTMLElement>(".reel")!,
    flash = slot.querySelector("u")!,
    label = slot.querySelector("div")!,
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
  const at = (id: number) => `translateY(${-(id + 1) * tile}em)`;
  // Transforms and opacity only, so the compositor runs them without a style
  // or layout pass on the race's thread.
  const playing: Animation[] = [];
  function settle() {
    for (const a of playing) a.cancel();
    playing.length = 0;
  }
  let fire: HTMLElement | null = null,
    jump: HTMLElement | null = null,
    draft: HTMLElement | null = null;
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
        draft = document.querySelector<HTMLElement>(".draft-cue");
        paintKey();
      }
    },
    hide() {
      el.hidden = true;
      settle();
    },
    /** Spin up to the item that `select` has just loaded. It is ready to fire
     * from the first frame. Firing or swapping cuts the reel short. */
    reveal() {
      settle();
      if (reduced || el.hidden || selected < 0) return;
      const land = { delay: reelMs * 0.86, fill: "backwards" } as const;
      playing.push(
        strip.animate(
          [
            { transform: at(selected + reelRound * 2), easing: "cubic-bezier(.2,.55,.35,1)" },
            { transform: at(selected - 0.24), offset: 0.86, easing: "ease-in-out" },
            { transform: at(selected) },
          ],
          { duration: reelMs },
        ),
        flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: reelMs * 0.86, easing: "ease-out" }),
        label.animate(
          [{ opacity: 0, transform: "translateX(-0.9em)" }, { opacity: 1, transform: "none" }],
          { duration: 150, easing: "ease-out", ...land },
        ),
        stock.animate(
          [{ transform: "scale(0)" }, { transform: "scale(1.5)", offset: 0.5 }, { transform: "none" }],
          { duration: 220, easing: "ease-out", ...land },
        ),
        slot.animate(
          [
            { transform: "skewX(-8deg) scale(0.9)", easing: "ease-out" },
            { transform: "skewX(-8deg) scale(1)", offset: 0.12 },
            { transform: "skewX(-8deg) scale(1)", offset: 0.5, easing: "ease-out" },
            { transform: "skewX(-11deg) scale(1.17)", offset: 0.62, easing: "ease-in-out" },
            { transform: "skewX(-7deg) scale(0.98)", offset: 0.82, easing: "ease-in-out" },
            { transform: "skewX(-8deg) scale(1)" },
          ],
          { duration: reelMs * 1.75 },
        ),
      );
    },
    select(id: number, count: number) {
      if (id === selected && count === amount) return;
      const changed = id !== selected;
      selected = id;
      amount = count;
      if (changed) paintKey();
      settle();
      slot.hidden = id < 0;
      if (id < 0) return;
      if (changed) {
        const info = items[id];
        slot.style.setProperty("--hue", info.color);
        strip.style.transform = at(id);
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
      draft?.classList.toggle("yields", level > 0);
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
