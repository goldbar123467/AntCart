import type * as THREE from "three";
import {
  chassisIds, finishes, fittedIn, partRarities, isUnlocked, kartParts, loadLoadout, partOf, sameLoadout, saveLoadout, slots, slotsOf,
  stockLoadout, stockOf, traitNames, type Finish, type KartPart, type Loadout, type Slot, type Traits,
} from "../../game/kartParts";
import { districtPaint } from "../../game/economy/districtPaint";
import { equipCosmetic, loadInventory } from "../../game/economy/inventory";
import { getCosmetics } from "../../game/economy/storeCatalog";
import { developed, photograph, photoKey } from "../../render/partPhoto";
import "./partsRack.css";

// The third step in the garage: a rack of parts for every slot, and the paint
// shop. Everything is built from the list in kartParts.ts, so a new part turns
// up here by itself. Looking at a part puts it on the lift, choosing it bolts it on.

export type Bench = Slot | "paint";
export interface Fitting {
  bench: Bench;
  part?: KartPart;
  shuffled?: boolean;
}
interface Hooks {
  /** Show this on the lift. The saved kart is meant when it is left out. */
  preview(wear?: Loadout): void;
  fitted(what: Fitting): void;
  /** What Tick says about the thing in hand, or nothing. */
  say(line: string): void;
  /** Whether there is a model for it. A part may be on the list before it is built. */
  made(part: KartPart): boolean;
  /** The camera walks round to that side of the kart. */
  look(bench: Bench | "flank"): void;
  sprayRoom(): void;
}
type Decal = { id: string; name: string };

const icon = (body: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;
// Drawn for this rack, heavy enough to read at 24 pixels.
const benches: Record<Bench, { name: string; icon: string }> = {
  nose: { name: "Nose", icon: icon('<path d="M3 19 16 10l13 9v4l-13-6-13 6Z"/><path d="M1 22h6v5H1Zm24 0h6v5h-6Z"/><path d="M12 4h8l1 6-5-3-5 3Z" opacity=".55"/>') },
  wheels: { name: "Wheels", icon: icon('<path fill-rule="evenodd" d="M16 2a14 14 0 1 0 .01 0Zm0 6a8 8 0 1 1-.01 0Z"/><path d="M14.4 9h3.2l.6 5 4.6 2-1.3 2.9-4.7-1.8-3.9 3.5-2.2-2.4 3.7-3.4Z"/>') },
  engine: { name: "Engine", icon: icon('<path d="M9 6h11v4h3l3 4v3h4v8h-4v3H12l-4-4H5v-5H2v-7h3v-2h4Z"/><path d="m17 11-6 8h4l-1 6 7-9h-4l1-5Z" fill="var(--hole)"/>') },
  exhaust: { name: "Exhaust", icon: icon('<path d="M2 9h10l4 4h4v9h-4l-4-3H2Z"/><circle cx="25" cy="11" r="4"/><circle cx="28" cy="19" r="2.6" opacity=".75"/><circle cx="23.5" cy="23.5" r="2" opacity=".55"/>') },
  tail: { name: "Tail", icon: icon('<path d="M2 7h28v7H2Z"/><path d="M1 4h4v14H1Zm26 0h4v14h-4Z"/><path d="M10 14h4l-2 13H7Zm8 0h4l3 13h-5Z" opacity=".7"/>') },
  topper: { name: "Topper", icon: icon('<path d="M8 2h3v28H8Z"/><path d="m12 4 16 6-16 7Z"/><path d="M4 27h11v3H4Z" opacity=".6"/>') },
  paint: { name: "Paint shop", icon: icon('<path d="M8 12h12v18H8Z"/><path d="M10 6h8v4h-8Zm2-4h5v3h-5Z"/><path d="M22 2h3v3h-3Zm5 0h3v3h-3Zm-5 5h3v3h-3Zm5 0h3v3h-3Zm0 5h3v3h-3Z" opacity=".7"/><path d="M11 17h6v7h-6Z" fill="var(--hole)"/>') },
};
const order: readonly Bench[] = [...slots, "paint"];

// A slot can be left the way the kart came. It gets a card like any other part.
const bare: Partial<Record<Slot, Pick<KartPart, "name" | "was" | "line">>> = {
  topper: { name: "Bare Rod", was: "Nothing at all", line: "Nothing on top. Very tasteful. Very cheap." },
  wheels: { name: "Own Wheels", was: "Whatever it rolled in on", line: "They have come this far. One would not wish to be rude." },
};
const asBuilt = { name: "As built", was: "What the kart came with", line: "Exactly as we found it. We are so sorry." };

const finishNames: Record<Finish, string> = {
  gloss: "Gloss", matte: "Matte", metal: "Metal", pearl: "Pearl", chrome: "Chrome", glow: "Glow",
};
const glows = [
  ["#c8ff00", "Lime"], ["#ff2e6e", "Pink"], ["#21e6ff", "Ice"], ["#8d4bff", "Violet"], ["#ff8a1f", "Amber"], ["#ff3b30", "Red"], ["#f4f0ff", "White"],
] as const;

const wording = { speed: "Speed", accel: "Accel", turn: "Handling", drift: "Drift", boost: "Boost", mass: "Weight" } as const;
/** One point on the bars, in the units of the trait. See traitBars in roster.ts. */
const point = { speed: 0.12, accel: 0.12, turn: 0.0095, drift: 0.004, boost: 0.12, mass: 1.62 } as const;

/** What a part changes, strongest first, in one to three plain arrows. */
export function traitChips(traits: Traits = {}) {
  return traitNames
    .filter((key) => traits[key])
    .map((key) => {
      const points = traits[key]! / point[key];
      const arrows = Math.abs(points) < 1.7 ? 1 : Math.abs(points) < 4.6 ? 2 : 3;
      return { key, name: wording[key], up: points > 0, arrows, size: Math.abs(points) };
    })
    .sort((a, b) => Number(b.up) - Number(a.up) || b.size - a.size);
}
const chipText = (traits?: Traits) =>
  traitChips(traits)
    .map((c) => `${c.name} ${["", "a little ", "", "much "][c.arrows]}${c.up ? "up" : "down"}`)
    .join(", ") || "Changes nothing";

const first: Record<string, string> = {
  guard: "Close", peg: "Pegleg", fish: "Soy", blade: "Sharp", button: "Loose", cap: "Last", coin: "Lucky",
  plane: "Resigned", clock: "Overdue", book: "Striking", striker: "Flammable",
  fangs: "Honest", stamp: "Denied", dial: "Mixed", reel: "Rewound", bull: "Bullish", case: "Hot-Air",
  teeth: "Toothy", dice: "Risky", doughnut: "Sticky",
};
const last: Record<string, string> = {
  motor: "Shave", lighter: "Flame", musicbox: "Lullaby", foam: "Lather", pens: "Signature", horn: "Birthday", comb: "Hairdo", fan: "Matsuri",
  ball: "Stress", extinguisher: "Overtime", exit: "Exit", cracker: "Temper", sparkler: "Party", flame: "Alibi",
  shredder: "Evidence", punch: "Meeting", binder: "Regards", walkman: "Silence", speaker: "Complaint", deck: "Breakup", heater: "Heating", plug: "Blackout", crash: "Crash",
  espresso: "Caffeine", megaphone: "Opinion", whoopee: "Apology", receipt: "Refund",
};
/** Every combination has a name, so two friends can tell their karts apart. */
export function rideName(kart: number, wear: Loadout): string {
  const word = (slot: Slot, list: Record<string, string>, end: number) => {
    const id = slotsOf(kart).includes(slot) ? fittedIn(kart, slot, wear) : null;
    const part = id ? partOf(slot, id) : undefined;
    return part && (list[part.id] ?? part.name.split(" ").at(end)!);
  };
  // The most unusual thing on each half of the kart names it.
  const rank = (slot: Slot) => {
    const part = slotsOf(kart).includes(slot) ? partOf(slot, fittedIn(kart, slot, wear)) : undefined;
    return part ? ["base", "common", "rare", "epic", "legendary", "exclusive"].indexOf(part.rarity) : -1;
  };
  const pick = (list: Slot[]) => list.reduce((a, b) => (rank(b) > rank(a) ? b : a));
  const front = word(pick(["nose", "wheels"]), first, 0),
    back = word(pick(["engine", "exhaust", "tail"]), last, -1);
  return [front, back].filter(Boolean).join(" ") || "Factory Fresh";
}

export function mountPartsRack(host: HTMLElement, stage: HTMLElement, hooks: Hooks) {
  let kart = 0;
  let wear = stockLoadout();
  let bench: Bench = "nose";
  let decals: Decal[] = [];
  let stock = "";
  const el = document.createElement("div");
  el.className = "rack";
  el.innerHTML = `
    <div class="rack-benches" role="group" aria-label="Slots">${order
      .map((b) => `<button data-bench="${b}" aria-label="${benches[b].name}" title="${benches[b].name}">${benches[b].icon}</button>`)
      .join("")}</div>
    <div class="rack-title"><strong></strong><small></small></div>
    <div class="rack-shelf"></div>
    <div class="rack-more" aria-hidden="true" hidden><span></span><svg viewBox="0 0 24 16"><path d="m2 2 10 7L22 2v5l-10 7L2 7Z"/></svg></div>`;
  host.append(el);
  const plate = document.createElement("div");
  plate.className = "g-plate";
  plate.innerHTML = `<small></small><strong aria-live="polite"></strong>
    <div><button data-shuffle><svg viewBox="0 0 28 20" aria-hidden="true"><path d="M1 3h6l11 11h3v-4l7 6-7 6v-4h-5L5 7H1Zm0 11h4l3-3 3 3-4 4H1Zm12-8 3-3h5V-1l7 6-7 6V7h-3l-2 2Z"/></svg>Shuffle</button>
    <button data-as-built>As built</button></div>`;
  stage.append(plate);
  const shelf = el.querySelector<HTMLElement>(".rack-shelf")!;
  const title = el.querySelector(".rack-title strong")!,
    note = el.querySelector(".rack-title small")!;
  const tabs = [...el.querySelectorAll<HTMLButtonElement>("[data-bench]")];

  /** Says how much lies below the edge. A card cut in half is easily overlooked. */
  const more = el.querySelector<HTMLElement>(".rack-more")!;
  function peek() {
    const end = shelf.getBoundingClientRect().bottom;
    const hidden = [...shelf.children].filter((c) => c.getBoundingClientRect().bottom > end + 24);
    const cards = hidden.filter((c) => c.matches(".part")).length;
    more.hidden = !hidden.length;
    more.firstElementChild!.textContent = cards ? `${cards} more` : "More";
  }
  shelf.addEventListener("scroll", peek, { passive: true });
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(peek).observe(shelf);

  // Pictures are taken when a card first comes into view, one for each frame.
  const queue: { key: string; slot: Slot; id: string; canvas: HTMLCanvasElement }[] = [];
  const seen =
    typeof IntersectionObserver === "undefined"
      ? undefined
      : new IntersectionObserver(
          (entries) => {
            for (const { isIntersecting, target } of entries) {
              if (!isIntersecting) continue;
              seen!.unobserve(target);
              const canvas = target as HTMLCanvasElement;
              const { slot, part } = canvas.dataset as { slot: Slot; part: string };
              queue.push({ key: photoKey(slot, part, kart), slot, id: part, canvas });
            }
          },
          { root: shelf, rootMargin: "120px" },
        );
  function stick(canvas: HTMLCanvasElement, picture: HTMLCanvasElement) {
    canvas.width = picture.width;
    canvas.height = picture.height;
    canvas.getContext("2d")!.drawImage(picture, 0, 0);
    canvas.classList.add("is-in");
  }
  function develop(renderer: THREE.WebGLRenderer, kit: THREE.Group) {
    const next = queue.shift();
    if (!next || !next.canvas.isConnected) return;
    const picture = photograph(renderer, kit, next.slot, next.id, kart);
    if (picture) stick(next.canvas, picture);
  }

  const offered = (slot: Slot) => kartParts.filter((p) => p.slot === slot && isUnlocked(p) && hooks.made(p));

  function partCard(slot: Slot, id: string | null) {
    const part = partOf(slot, id);
    const about = part ?? bare[slot] ?? asBuilt;
    const button = document.createElement("button");
    button.className = "part";
    button.dataset.part = id ?? "";
    button.dataset.rarity = part?.rarity ?? "base";
    button.setAttribute(
      "aria-label",
      `${about.name}. ${about.was}. ${id === stockOf(kart, slot) ? "As built" : part!.rarity}. ${chipText(part?.traits)}.`,
    );
    const chips = traitChips(part?.traits)
      .map((c) => `<span class="${c.key === "mass" ? "even" : c.up ? "up" : "down"}"><i>${(c.up ? "▲" : "▼").repeat(c.arrows)}</i>${c.name}</span>`)
      .join("");
    button.innerHTML = `<span class="part-photo"><canvas data-slot="${slot}" data-part="${id ?? ""}"></canvas></span>
      <span class="part-text"><b>${about.name}</b><small>${about.was}</small>
      <span class="part-chips">${chips || '<span class="even">No change</span>'}</span></span>
      <em>${id === stockOf(kart, slot) ? "as built" : part!.rarity}</em>`;
    if (id) {
      const canvas = button.querySelector("canvas")!;
      const picture = developed(photoKey(slot, id, kart));
      if (picture) stick(canvas, picture);
      else seen?.observe(canvas);
    } else button.querySelector(".part-photo")!.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 24 24 6l3 3L9 27Z" opacity=".5"/></svg>`;
    return button;
  }

  function group(name: string, body: string, cls = "") {
    const section = document.createElement("section");
    section.className = "spray " + cls;
    section.innerHTML = `<h3>${name}</h3><div>${body}</div>`;
    return section;
  }
  const stripes = (inks: readonly string[]) =>
    `linear-gradient(105deg, ${inks.map((c, i) => `${c} ${(i * 100) / inks.length}% ${((i + 1) * 100) / inks.length}%`).join(", ")})`;
  function paintShop(): HTMLElement[] {
    const { ownedCosmetics } = loadInventory();
    stock = ownedCosmetics.join();
    const all = [
      ...districtPaint.map((p) => ({ id: p.id as string, name: p.name as string, look: stripes(p.inks) })),
      ...getCosmetics().map((c) => ({ id: c.id, name: c.name, look: stripes([c.accent, "#2c1c47"]) })),
    ];
    const mine = all.filter((p) => ownedCosmetics.includes(p.id));
    const swatch = (attribute: string, value: string, name: string, look: string) =>
      `<button data-${attribute}="${value}" style="--look:${look}"><i></i>${name}</button>`;
    const none = "repeating-linear-gradient(135deg,#4a3a63 0 5px,#2c2140 5px 10px)";
    const inks = group(
      "Paint",
      swatch("ink", "", "Factory", "linear-gradient(105deg,#c8ff00 0 60%,#fff6e2 60%)") + mine.map((p) => swatch("ink", p.id, p.name, p.look)).join(""),
    );
    const more = document.createElement("p");
    more.textContent = `${mine.length} of ${all.length} paints are yours. Finish races or visit Tick’s Parts for the others.`;
    inks.append(more);
    const room = document.createElement("button");
    room.className = "to-spray-room";
    room.dataset.sprayRoom = "";
    room.innerHTML = `${benches.paint.icon}<span><b>Spray room</b><small>Paint it yourself. Stickers and your own pictures, too.</small></span><i aria-hidden="true">››</i>`;
    const list = [
      room,
      inks,
      group("Finish", finishes.map((f) => `<button data-finish="${f}"><i></i>${finishNames[f]}</button>`).join("")),
      group(
        "Start number",
        `<button data-roll="10"><b></b></button><button data-roll="1"><b></b></button><button data-roll="0">No number</button>`,
        "spray-number",
      ),
    ];
    if (decals.length)
      list.push(group("Decal", swatch("decal", "", "None", none) + decals.map((d) => `<button data-decal="${d.id}">${d.name}</button>`).join("")));
    list.push(group("Underglow", swatch("glow", "", "Off", none) + glows.map(([hex, name]) => swatch("glow", hex, name, hex)).join("")));
    return list;
  }

  /** Marks what is bolted on. The cards stay, and with them the focus. */
  function mark() {
    for (const tab of tabs) {
      const slot = tab.dataset.bench as Bench;
      tab.setAttribute("aria-pressed", String(slot === bench));
      const missing = slot !== "paint" && !slotsOf(kart).includes(slot);
      tab.classList.toggle("later", missing);
    }
    plate.querySelector("strong")!.textContent = rideName(kart, wear);
    const press = (selector: string, on: (b: HTMLElement) => boolean) =>
      shelf.querySelectorAll<HTMLElement>(selector).forEach((b) => b.setAttribute("aria-pressed", String(on(b))));
    if (bench !== "paint") {
      const now = fittedIn(kart, bench, wear) ?? "";
      return press("button.part", (b) => b.dataset.part === now);
    }
    const paint = loadInventory().equippedCosmetic ?? "";
    press("[data-ink]", (b) => b.dataset.ink === paint);
    press("[data-finish]", (b) => b.dataset.finish === wear.finish);
    press("[data-decal]", (b) => b.dataset.decal === (wear.decal ?? ""));
    press("[data-glow]", (b) => b.dataset.glow === (wear.glow ?? ""));
    press("[data-roll='0']", () => wear.number === null);
    for (const [by, name] of [[10, "Tens"], [1, "Ones"]] as const) {
      const dial = shelf.querySelector<HTMLElement>(`[data-roll="${by}"]`)!;
      const digit = wear.number === null ? "–" : String(Math.floor(wear.number / by) % 10);
      dial.querySelector("b")!.textContent = digit;
      dial.setAttribute("aria-label", `${name}, ${digit}. Press to roll`);
    }
  }
  function show(next: Bench) {
    bench = next;
    queue.length = 0;
    seen?.disconnect();
    shelf.replaceChildren();
    shelf.scrollTop = shelf.scrollLeft = 0;
    shelf.dataset.bench = next;
    title.textContent = benches[next].name;
    if (next === "paint") {
      note.textContent = "Looks only. The clock does not care.";
      shelf.append(...paintShop());
    } else if (!slotsOf(kart).includes(next)) {
      note.textContent = "Not yet";
      const p = document.createElement("p");
      p.className = "rack-later";
      p.innerHTML = `<b>Comes with this kart’s rebuild</b>This one is still welded together. Its wheels and its topper come off today. Other karts take every part there is.`;
      shelf.append(p);
    } else {
      note.textContent = "Everything is unlocked for now. Help yourself.";
      const slot = next;
      // First the part this kart came with, or the bare slot.
      const stock = stockOf(kart, slot);
      shelf.append(partCard(slot, stock));
      const others = offered(slot).filter((part) => part.id !== stock);
      const borrowed = others.filter((part) => chassisIds.some((_, i) => i !== kart && stockOf(i, slot) === part.id));
      // Then the shop window, the rarest in front, and the spare parts at the back.
      const rank = (part: KartPart) => partRarities.indexOf(part.rarity);
      for (const part of others.filter((p) => !borrowed.includes(p)).sort((a, b) => rank(b) - rank(a))) shelf.append(partCard(slot, part.id));
      if (borrowed.length) {
        const heading = document.createElement("h3");
        heading.className = "rack-heading";
        heading.textContent = "Off other karts";
        shelf.append(heading, ...borrowed.map((part) => partCard(slot, part.id)));
      }
    }
    mark();
    peek();
  }

  /** The loadout with the part behind this button on it, or nothing to try. */
  function wearing(button: HTMLElement): { next: Loadout; line: string; part?: KartPart } | undefined {
    const d = button.dataset;
    if (bench !== "paint" && d.part !== undefined) {
      const id = d.part || null;
      const part = partOf(bench, id);
      // The part a chassis was built with is saved as "as built".
      return {
        next: { ...wear, [bench]: id === stockOf(kart, bench) ? null : id },
        line: (part ?? bare[bench] ?? asBuilt).line,
        part,
      };
    }
    if (d.finish) return { next: { ...wear, finish: d.finish as Finish }, line: "" };
    if (d.decal !== undefined) return { next: { ...wear, decal: d.decal || null }, line: "" };
    if (d.glow !== undefined) return { next: { ...wear, glow: d.glow || null }, line: "" };
  }
  function bolt(next: Loadout, what: Fitting) {
    const changed = !sameLoadout(next, wear);
    wear = next;
    saveLoadout(kart, wear);
    mark();
    hooks.preview();
    if (changed) hooks.fitted(what);
  }

  function tryOn(e: Event) {
    const button = (e.target as Element).closest<HTMLElement>(".rack-shelf button");
    const trial = button && wearing(button);
    if (!trial) return;
    hooks.preview(trial.next);
    if (bench === "paint") hooks.look(button.dataset.decal === undefined ? "paint" : "flank");
    if (trial.line) hooks.say(trial.line);
  }
  const putBack = () => {
    hooks.preview();
    hooks.say("");
  };
  shelf.addEventListener("pointerover", (e) => {
    if (e.pointerType === "mouse") tryOn(e);
  });
  shelf.addEventListener("pointerout", (e) => {
    if (e.pointerType === "mouse" && !(e.target as Element).closest("button")?.contains(e.relatedTarget as Node)) putBack();
  });
  shelf.addEventListener("focusin", (e) => {
    if ((e.target as Element).matches(":focus-visible")) tryOn(e);
  });
  shelf.addEventListener("focusout", putBack);

  function act(button: HTMLElement) {
    const d = button.dataset;
    if (d.bench) {
      show(d.bench as Bench);
      hooks.look(bench);
      return;
    }
    if ("sprayRoom" in d) return hooks.sprayRoom();
    if ("shuffle" in d) {
      const next = { ...wear };
      for (const slot of slotsOf(kart)) {
        const now = fittedIn(kart, slot, wear);
        const pool: (string | null)[] = offered(slot).map((p) => p.id);
        if (stockOf(kart, slot) === null) pool.push(null);
        // Always something else, or a press now and then would do nothing.
        const others = pool.filter((id) => id !== now);
        if (!others.length) continue;
        const id = others[Math.floor(Math.random() * others.length)];
        next[slot] = id === stockOf(kart, slot) ? null : id;
      }
      return bolt(next, { bench, shuffled: true });
    }
    if ("asBuilt" in d) {
      const { finish, number, decal, glow, design } = wear;
      return bolt({ ...stockLoadout(), finish, number, decal, glow, design }, { bench, shuffled: true });
    }
    if (d.ink !== undefined) {
      equipCosmetic(d.ink || null);
      mark();
      return hooks.fitted({ bench });
    }
    if (d.roll) {
      const by = Number(d.roll);
      const n = wear.number ?? 7;
      const digit = Math.floor(n / by) % 10;
      const number = by === 0 ? (wear.number === null ? 7 : null) : wear.number === null ? 7 : n - digit * by + ((digit + 1) % 10) * by;
      return bolt({ ...wear, number }, { bench });
    }
    const choice = wearing(button);
    if (!choice) return;
    if (bench === "paint") hooks.look(d.decal === undefined ? "paint" : "flank");
    bolt(choice.next, { bench, part: choice.part });
    if (choice.line) hooks.say(choice.line);
  }

  return {
    /** Returns whether the press was meant for the rack. */
    press(button: HTMLElement) {
      if (!el.contains(button) && !plate.contains(button)) return false;
      act(button);
      return true;
    },
    /** Another kart is on the lift, or the save may have changed. */
    load(next: number, driver: string, chassis: string) {
      const other = next !== kart || !shelf.childElementCount;
      kart = next;
      wear = loadLoadout(kart);
      plate.querySelector("small")!.textContent = `${driver}’s ${chassis}`;
      if (other) show(bench);
      else if (bench !== "paint") mark();
      else {
        // A paint may have been earned or bought in the meantime.
        if (stock !== loadInventory().ownedCosmetics.join()) show(bench);
        else mark();
      }
    },
    set decals(list: Decal[]) {
      decals = list;
    },
    get bench() {
      return bench;
    },
    get wear() {
      return wear;
    },
    develop,
  };
}
