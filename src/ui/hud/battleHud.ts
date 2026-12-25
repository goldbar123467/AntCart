import { items, type Fighter } from "../../game/simulation/battle";
import "./battleHud.css";
const shapes = [
  '<path d="M12 34L25 9L27 20L39 7L34 26L43 22L30 40H16Z"/><path fill="#17112a" d="M20 36L29 24L26 36Z"/>',
  '<path d="M31 2L9 28H22L17 46L40 17H27Z"/><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="2"/>',
  '<path d="M23 4Q10 20 12 27Q14 38 24 37Q41 34 33 20Z"/><ellipse fill="none" stroke="currentColor" stroke-width="3" cx="24" cy="37" rx="20" ry="5"/><path fill="white" d="M21 16Q13 25 21 29Z"/>',
  '<path stroke="currentColor" stroke-width="4" fill="none" d="M15 9A17 17 0 1 0 32 9M2 24H15L21 13L27 34L32 24H46"/>',
  '<path d="M24 3L42 10L38 31L24 45L10 31L6 10Z"/><path fill="#17112a" d="M24 10L35 14L32 28L24 37Z"/>',
  '<path d="M6 6H18V28Q24 39 30 28V6H42V29Q26 59 6 29Z"/><path fill="#17112a" d="M4 13H44V17H4Z"/>',
];
export function battleHud() {
  const el = document.createElement("aside");
  el.className = "combat";
  el.hidden = true;
  el.innerHTML =
    '<div class="item-badge"></div><div class="buffs"></div><strong class="rail-warn" hidden>Express train &nbsp; / &nbsp; Clear center</strong>';
  document.body.appendChild(el);
  const slot = el.children[0] as HTMLElement,
    chips = el.children[1],
    rail = el.children[2] as HTMLElement;
  let prev = "";
  return {
    show() {
      el.hidden = false;
    },
    hide() {
      el.hidden = true;
    },
    select(id: number, count: number) {
      slot.hidden = id < 0;
      if (id < 0) return;
      const info = items[id];
      slot.style.setProperty("--hue", info.color);
      slot.innerHTML =
        '<svg viewBox="0 0 48 48" fill="currentColor">' +
        shapes[id] +
        "</svg><div>" +
        info.name +
        "<small>SPACE &nbsp; USE &nbsp; / &nbsp; Q &nbsp; NEXT</small></div><b>×" +
        count +
        "</b>";
    },
    frame(r: Fighter, warn: boolean, right: boolean) {
      const next = [
        [0, r.nitro],
        [4, r.shield],
        [5, r.phase],
      ]
        .filter(([, n]) => n > 0)
        .map(
          ([i, n]) =>
            '<span style="color:' + items[i].color + '">' + items[i].name + " " + n.toFixed(1) + "</span>",
        )
        .join("");
      if (next !== prev) {
        prev = next;
        chips.innerHTML = next;
      }
      rail.hidden = !warn;
      if (warn) rail.textContent = right ? "Express train  /  Clear right" : "Express train  /  Clear center";
    },
  };
}
