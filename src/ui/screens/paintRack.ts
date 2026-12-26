import { districtPaint } from "../../game/economy/districtPaint";
import { equipCosmetic, type Inventory } from "../../game/economy/inventory";
import { circuits } from "../../game/simulation/roster";
import "./paintRack.css";

// Each label is cut to the geometry of its district sign.
const motifs = {
  tokyo: `<g transform="rotate(-19 40 52)"><path fill="#100b24" d="M10 52q24-20 60-4l-6 23-46 1Z"/><path fill="var(--cream)" d="M15 47q23-13 50 0l-5 20H19Z"/><path fill="var(--b)" d="M5 38q28-24 70-6l-4 23q-36-8-65 2Z"/><path d="m19 31 7 20m7-23 8 22m7-23 7 24" stroke="#ffedb9" stroke-width="4"/><path fill="#120e28" d="m33 27 13 0 3 43H36Z"/></g>`,
  roof: `<g transform="rotate(13 40 49)"><path fill="#100b24" d="M4 25H76V71H4Z"/><path fill="var(--b)" d="M8 30H72V58H8Z"/><path stroke="#100b24" stroke-width="14" d="M19 44H60"/><circle cx="21" cy="44" r="9" fill="var(--cream)"/><circle cx="58" cy="44" r="9" fill="var(--cream)"/><path stroke="var(--a)" stroke-width="6" d="M21 41V47M58 41V47"/><path fill="var(--c)" d="M17 71 22 61H57L62 71Z"/></g>`,
  metro: `<g transform="rotate(-17 40 46)"><path fill="#100b24" d="M4 27H76V40q-10 7 0 14V67H4V54q10-7 0-14Z"/><path fill="var(--b)" d="M15 31H53V62H15Z"/><path d="M18 50H45m-9-10 10 10-10 10M20 40H31" fill="none" stroke="#100b24" stroke-width="5"/><path stroke="var(--c)" stroke-width="7" stroke-dasharray="2 2" d="M63 34V61"/></g>`,
  yuzu: `<g transform="rotate(-17 40 45)">
   <path fill="#0b1738" d="M41 4 48 12 59 9 62 19 73 21 72 32 79 40 73 50 76 61 65 66 62 77 51 77 43 86 34 80 23 82 18 72 8 70 8 58 1 51 6 41 3 30 13 25 16 14 27 14Z"/>
   <circle cx="40" cy="45" r="30" fill="var(--c)"/>
   <circle cx="40" cy="45" r="25" fill="var(--a)"/>
   <path stroke="var(--c)" stroke-width="4" d="M40 19V71M13 45H67M21 26 59 64M21 64 59 26"/>
   <path fill="var(--b)" stroke="#0b1738" stroke-width="2" d="M5 42 70 32 64 52 10 60Z"/>
   <path fill="var(--c)" d="M15 43 39 40 36 44 24 46 23 48 34 46 31 50 21 52 18 56 11 57ZM43 39 51 38 43 53 35 54ZM55 37 63 36 55 51 47 52Z"/>
  </g>`,
  onsen: `<g transform="rotate(-27 40 45)">
    <path d="M2 34 14 25Q36 19 62 37L78 29 72 45 79 59 61 49Q18 65 2 47Z" fill="var(--b)" stroke="#100a27" stroke-width="3"/>
    <path d="M7 35Q22 22 36 28Q30 41 35 52Q18 55 7 47Z" fill="var(--c)"/>
    <path d="M6 35 15 30 24 36 20 48 7 45Z" fill="var(--a)"/>
    <circle cx="20" cy="38" r="7" fill="var(--c)"/><circle cx="20" cy="38" r="4" fill="#100a27"/><circle cx="18" cy="36" r="1.5" fill="white"/>
    <path d="M37 31q9 3 0 10q9 4 0 10M46 34q9 3 0 8q9 4 0 7M54 37q9 4 0 10" stroke="var(--c)" stroke-width="3" fill="none"/>
    <path d="M10 53Q17 62 37 60L19 64 10 61ZM14 58 20 71H33L23 75Z" fill="var(--c)"/>
  </g>`,
  press: `<g transform="rotate(-11 40 45)">
    <path d="M6 21H64V79H6Z" fill="var(--b)" stroke="#0d0827" stroke-width="3"/>
    <path d="M14 14H72V72H14Z" fill="#fff2ca" stroke="#110b2b" stroke-width="4"/>
    <path d="M19 20H32V32H19ZM35 20H48V32H35ZM51 20H65V32H51Z" fill="var(--c)"/>
    <path d="M19 20H32V32H19Z" fill="var(--a)"/>
    <path d="M35 20H48V32H35Z" fill="var(--b)"/>
    <path d="M19 36H65V65H19Z" fill="#1d103e"/>
    <ellipse cx="40" cy="51" rx="13" ry="10" fill="var(--a)"/>
    <ellipse cx="47" cy="51" rx="13" ry="10" fill="var(--b)"/>
    <circle cx="44" cy="51" r="7" fill="var(--c)"/>
    <path d="M44 36V66M27 51H61" stroke="#140e2e" stroke-width="3"/>
    <path d="M49 72 72 50V72Z" fill="var(--a)" stroke="#100924" stroke-width="3"/>
  </g>`,
  ice: `<g transform="rotate(-14 40 46)">
    <path fill="#ffd027" stroke="#130f37" stroke-width="3" d="M41 48 65 9Q74 5 74 13L50 50Q50 63 37 71Q22 77 21 66Q23 52 41 48Z"/>
    <path stroke="#071a41" stroke-width="4" fill="var(--c)" d="M6 47 17 35 18 25 31 19 42 14 56 28 66 33 74 48Z"/>
    <path fill="var(--a)" d="M12 44 21 36 21 27 42 17 51 30 44 28 39 39 33 30 27 43Z"/>
    <path fill="var(--b)" d="M14 34 18 24 43 13 55 25 50 37 45 33 41 24 33 26 25 40 23 28Z"/>
    <path d="M4 45H76L66 62 49 74H33L15 63Z" stroke="#110825" stroke-width="4" fill="var(--b)"/>
    <path d="M12 50H70L66 56H16ZM37 55 33 67H40L46 55Z" fill="var(--a)"/>
    <path d="M26 74H54V80H26Z" fill="#10132e"/>
  </g>`,
  loom: `<g transform="rotate(13 40 46)">
    <path stroke="#11092e" stroke-width="3" fill="var(--b)" d="M12 18H65V30L58 32V63L65 66V76H12V66L19 63V34L12 30Z"/>
    <path fill="var(--c)" d="M18 31H58V64H18Z"/>
    <path stroke="#3e1a71" stroke-width="3" d="M18 37 58 52M18 48 58 63M18 53 58 43M18 41 58 34"/>
    <path stroke="#120c32" stroke-width="3" fill="#fffada" d="M1 53 36 36 36 31 73 11 57 46 50 44 12 62 3 60Z"/>
    <path fill="#111435" d="M12 55 59 28 49 40Z"/>
    <path d="M51 38Q67 35 72 66T46 74" stroke="var(--c)" stroke-width="6" fill="none"/>
  </g>`,
  tilt: `<g transform="rotate(-14 40 45)">
    <path fill="var(--b)" stroke="#120b2c" stroke-width="3" d="M4 26 25 33 33 26 23 9Q39 8 54 26L74 24Q69 35 46 39L68 61Q54 69 36 58L22 49 3 58 12 42Z"/>
    <path fill="var(--cream)" d="M15 42 41 38 64 61 38 57Z"/>
    <path fill="var(--c)" stroke="#0c1132" stroke-width="3" d="M40 29 67 18Q78 18 74 30L43 36ZM37 44 69 62Q72 74 60 72L32 50Z"/>
    <path fill="#fff4dd" d="M23 34 39 29 31 36ZM45 36 50 42 54 34 59 39 61 31Z"/>
    <circle cx="62" cy="46" r="12" fill="#17224f" stroke="#0c1236" stroke-width="3"/>
    <path fill="#fffae7" d="M52 46Q52 33 66 37L58 41 56 46ZM57 54 70 46Q72 54 57 54Z"/>
    <path fill="var(--b)" d="M18 63 35 71 48 69 57 76 74 75 56 80 44 75 29 78Z"/>
  </g>`,
  maki: `<g transform="rotate(-14 40 45)">
    <path fill="var(--b)" stroke="#100922" stroke-width="4" d="M5 25 17 17H65L76 25V70L64 78H15L5 69Z"/>
    <path fill="#fff4d1" d="M11 30H41V64H11ZM46 30H69V45H46Z"/>
    <path fill="var(--a)" d="M14 35H37L32 46 37 45 21 62 24 50 14 51Z"/>
    <path fill="var(--c)" d="M46 50H54V64H46ZM58 50H69V64H58Z"/>
    <circle cx="58" cy="37" r="6" fill="var(--a)"/>
    <path d="M13 22 64 6M19 25 72 12" stroke="#120927" stroke-width="6"/>
    <path d="M13 22 64 6M19 25 72 12" stroke="#ffbe69" stroke-width="3"/>
    <path d="M15 70H64" stroke="var(--a)" stroke-width="4"/>
  </g>`,
} satisfies Record<(typeof circuits)[number]["id"], string>;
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
  // Keep the same earned-first order as the independent trail rack.
  const newest = [...districtPaint].sort(
    (a, b) => inv.ownedCosmetics.indexOf(b.id) - inv.ownedCosmetics.indexOf(a.id),
  );
  for (const p of newest) {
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
