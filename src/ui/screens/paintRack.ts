import { districtPaint } from "../../game/economy/districtPaint";
import { equipCosmetic, type Inventory } from "../../game/economy/inventory";
import { circuits } from "../../game/simulation/roster";
import "./paintRack.css";

// Each label is cut to the geometry of its district sign.
const motifs = {
  tokyo: `<g transform="rotate(-19 40 52)"><path fill="#100b24" d="M10 52q24-20 60-4l-6 23-46 1Z"/><path fill="var(--cream)" d="M15 47q23-13 50 0l-5 20H19Z"/><path fill="var(--b)" d="M5 38q28-24 70-6l-4 23q-36-8-65 2Z"/><path d="m19 31 7 20m7-23 8 22m7-23 7 24" stroke="#ffedb9" stroke-width="4"/><path fill="#120e28" d="m33 27 13 0 3 43H36Z"/></g>`,
  roof: `<g transform="rotate(13 40 49)"><path fill="#100b24" d="M4 25H76V71H4Z"/><path fill="var(--b)" d="M8 30H72V58H8Z"/><path stroke="#100b24" stroke-width="14" d="M19 44H60"/><circle cx="21" cy="44" r="9" fill="var(--cream)"/><circle cx="58" cy="44" r="9" fill="var(--cream)"/><path stroke="var(--a)" stroke-width="6" d="M21 41V47M58 41V47"/><path fill="var(--c)" d="M17 71 22 61H57L62 71Z"/></g>`,
  metro: `<g transform="rotate(-17 40 46)"><path fill="#100b24" d="M4 27H76V40q-10 7 0 14V67H4V54q10-7 0-14Z"/><path fill="var(--b)" d="M15 31H53V62H15Z"/><path d="M18 50H45m-9-10 10 10-10 10M20 40H31" fill="none" stroke="#100b24" stroke-width="5"/><path stroke="var(--c)" stroke-width="7" stroke-dasharray="2 2" d="M63 34V61"/></g>`,
};
function tag<K extends keyof HTMLElementTagNameMap>(type: K, cls: string, text = "") {
  const el = document.createElement(type);
  el.className = cls;
  el.textContent = text;
  return el;
}
export function paintRack(inv: Inventory, refresh: () => void) {
  const section = tag("section", "paint-rack");
  const total = districtPaint.filter((p) => inv.ownedCosmetics.includes(p.id)).length;
  section.appendChild(
    tag("h2", "paint-rack__label", "Circuit inks   /   " + total + " of " + districtPaint.length),
  );
  const strip = tag("div", "paint-rack__strip");
  for (const p of districtPaint) {
    const owned = inv.ownedCosmetics.includes(p.id),
      on = owned && inv.equippedCosmetic === p.id;
    const course = circuits.find((c) => c.id === p.track)!.name;
    const button = tag("button", "ink-ticket");
    button.type = "button";
    button.dataset.paint = p.id;
    button.setAttribute("aria-pressed", String(on));
    button.disabled = !owned;
    for (let i = 0; i < p.inks.length; i++) button.style.setProperty("--" + "abc"[i], p.inks[i]);
    const label = tag("span", "ink-ticket__label");
    label.innerHTML = `<svg viewBox="0 0 80 90" aria-hidden="true">${motifs[p.track]}</svg>`;
    button.appendChild(label);
    const text = tag("span", "ink-ticket__text");
    text.appendChild(tag("b", "", p.name));
    text.appendChild(tag("small", "", owned ? course : "Finish " + course));
    button.appendChild(text);
    button.appendChild(tag("strong", "ink-ticket__action", on ? "Remove" : owned ? "Equip" : "Locked"));
    if (owned)
      button.addEventListener("click", () => {
        equipCosmetic(on ? null : p.id);
        refresh();
      });
    strip.appendChild(button);
  }
  section.appendChild(strip);
  return section;
}
