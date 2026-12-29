import {
  parts, abilities, paints, paintFor, price, applyTune, loadout, odds,
  type Paint, type Part, type Ability, type Loadout, type Workshop, type ParcelReceipt,
} from "../../game/campaign/workshop";
import { loadLoadout } from "../../game/kartParts";
import type { StoryState } from "../../game/campaign/state";
import { tune, circuits, chassis } from "../../game/simulation/roster";
import { go, key, preview, signal, type Frame } from "./deck";

export type Tab = "parts" | "abilities" | "parcels";
export type Equipment = Part | Ability;
const labels: Record<Tab, string> = { parts: "Parts", abilities: "Abilities", parcels: "Parcels" };
export function tabs(w: Workshop, tab: Tab) {
  return `<nav class="fm-tabs" aria-label="Workshop">${(["parts", "abilities", "parcels"] as const)
    .map((t) => key(t, labels[t] + (t === "parcels" ? " · " + w.parcels.length : ""), "", `aria-pressed="${t === tab}"`)).join("")}</nav>`;
}
const isPart = (id: Equipment): id is Part => parts.some((p) => p.id === id);
const level = (w: Workshop, id: Equipment) => isPart(id) ? w.parts[id] : w.abilities[id];
const mounted = (w: Workshop, id: Equipment) => isPart(id) ? w.fitted[id] > 0 : w.active === id;

function metrics(s: StoryState, kit: Loadout, id: Equipment) {
  const t = applyTune(tune({ ...s.run, gear: loadLoadout(s.run.kart) }), kit);
  const seconds = (n: number) => "+" + n.toFixed(2) + " s";
  return {
    motor: ["Acceleration", t.acceleration.toFixed(2) + " m/s²"],
    patch: ["Turn rate", t.turnRate.toFixed(3) + " rad/s"],
    spring: ["Clean landing", seconds(t.landing)],
    bellows: ["Resurfacing", seconds(t.resurface)],
    splice: ["Drift correction", seconds(t.grace)],
    catchlight: ["Clean trick", seconds(t.trick)],
  }[id];
}
const money = (cost: number) => cost ? cost + " rivets" : "Free";
function sale(w: Workshop, cost: number, owned = false) {
  const full = !cost ? "Fit free" : owned ? "Upgrade" : "Buy & fit";
  return w.rivets < cost ? go("buy", `Need ${cost - w.rivets} more`, true) : go("buy", full + (cost ? " · " + cost : ""));
}

export function bench(s: StoryState, id: Equipment): Frame {
  const w = s.workshop;
  const items = isPart(id) ? parts : abilities;
  const rank = level(w, id);
  const fitted = mounted(w, id);
  const cost = price(w, id);
  const locked = !isPart(id) && !w.bench;
  const kit = loadout(w);
  const next: 1 | 2 = rank ? 2 : 1;
  const candidate = isPart(id)
    ? { ...kit, [id]: next }
    : { ...kit, ability: id, rank: next };
  const [name, before] = metrics(s, kit, id);
  const after = metrics(s, candidate, id)[1];
  const cap = id === "spring" || id === "catchlight";
  const options = items.map((item) => {
    const n = level(w, item.id), owned = mounted(w, item.id);
    const priceTag = price(w, item.id);
    const state = n ? (owned ? "Fitted" : "Owned") + " · " + n + "/2" : "";
    const status = locked ? "Locked" : priceTag === null ? "Max" : money(priceTag);
    return key("item-" + item.id, `<span>${item.name}<small>${item.effect} per rank</small></span>
      <span class="fm-cost">${status}<small>${state}</small></span>`,
      "", `aria-pressed="${id === item.id}"`);
  }).join("");
  const note = locked ? "Clear Midnight Pirate for a free ability."
    : isPart(id) ? (cap ? "" : "Fits every chassis. Changes apply in Story.")
      : w.active && id !== w.active ? "Replaces " + abilities.find((a) => a.id === w.active)!.name + "."
        : cost === 0 ? "One ability. First free." : "One active ability.";
  const info = locked ? "After Metro" : rank === 2 ? "Max rank" : "Rank " + next;
  const action = rank ? key(fitted ? "remove" : "fit", fitted ? "Remove" : "Fit rank " + rank) : "";
  const pay = cost === null ? "" : sale(w, cost, !!rank);
  return {
    preview: { item: isPart(id) ? id : "kart", paint: w.paint ?? undefined },
    picture: `<div class="fm-label">Preview · ${chassis[s.run.kart].name}</div>${preview}
      <div class="fm-metric"><small>${name} · Now / ${info}</small>${before} <b>› ${after}</b></div>`,
    paper: `<div class="fm-role">Tick’s workshop</div>
      <h2>${isPart(id) ? "Fit parts" : "Tune ability"}</h2>
      <div class="fm-list fm-inventory">${options}</div>
      <p class="fm-fine">${note} ${cap && !locked ? "Trick cap +0.20 s with spring." : ""}</p>`,
    controls: key("home", "Done") + action + pay,
  };
}

const district = (id: string) => circuits.find((r) => r.id === id)?.name ?? "Night run";
function swatch(p: Paint) {
  const [a, b, c] = p.inks;
  return `<i class="fm-inks" style="background:linear-gradient(115deg,${a} 46%,${b} 46% 76%,${c} 76%)"></i>`;
}
export function parcels(w: Workshop, parcel: string): Frame {
  const rates = odds(w);
  const improved = w.pity >= 4;
  const table = rates.map(({ rarity, percent, each }) =>
    `<tr><th>${rarity}</th><td>${percent}%</td><td>${each}%</td></tr>`).join("");
  const saved = w.receipts.length ? key("history", "Receipts") : "";
  const hint = improved ? "Epic or Legendary guaranteed." : `${w.pity} / 4 toward an Epic or Legendary guarantee.`;
  const prize = w.parcels.length ? go("open", "Open box") : go("catalogue", "Browse paint");
  return {
    preview: { item: "box" },
    picture: `<div class="fm-label">${parcel ? district(parcel) : "Empty rack"} · ${w.parcels.length} sealed</div>
      ${preview}${signal("Tick", "I taped a sound to each paint. A dupe pays five rivets.")}`,
    paper: `<div class="fm-role">${parcel ? "Next draw" : "Earn one per new Rookie finish"}</div>
      <h2>Matchbox</h2>
      <div class="fm-cut">${hint}</div>
      <table class="fm-rows fm-odds"><thead><tr><th>Paint</th><th>Tier</th><th>Each of 4</th></tr></thead>
      <tbody>${table}</tbody></table>
      <p class="fm-fine">Cosmetic only. Four Common or Rare draws in a row guarantee Epic or Legendary next. Either resets the count. Duplicates pay 5 rivets.</p>`,
    controls: saved + (parcel ? key("catalogue", "All 16 paints") : "") + prize,
  };
}

export function catalogue(w: Workshop): Frame {
  return {
    preview: { item: "kart", paint: w.paint ?? undefined },
    picture: `<div class="fm-label">Fitted · ${paintFor(w.paint)?.name ?? "Stock"}</div>${preview}
      ${signal("Tick", "Pick your own colour with rivets. Every sample is also in the matchboxes.")}`,
    paper: `<div class="fm-role">Paint rack · ${w.paints.length} / 16</div>
      <h2>All paints</h2>
      ${odds(w).map(({ rarity, each, percent }) => `<div class="fm-tier">${rarity} · ${percent}% / ${each}% each</div>
        <div class="fm-list">${paints.filter((p) => p.rarity === rarity).map((p) =>
          key("paint-" + p.id, `${swatch(p)}${p.name}<small>${w.paint === p.id ? "Fitted" : w.paints.includes(p.id) ? "Owned" : money(p.price)}</small>`)).join("")}</div>`).join("")}`,
    controls: go("parcels", "Matchboxes"),
  };
}

export function archive(w: Workshop): Frame {
  return {
    preview: { item: "box", opened: true },
    picture: `<div class="fm-label">Opened · ${w.receipts.length} / 9</div>${preview}
      ${signal("Tick", "Filed by district. You can replay the opening as many times as you like.")}`,
    paper: `<div class="fm-role">Wax seals</div>
      <h2>Receipts</h2>
      <div class="fm-list">${w.receipts.map((receipt, i) => {
        const p = paintFor(receipt.paint)!;
        return key("receipt-" + i, `${swatch(p)}<span>${p.name}<small>${district(receipt.id)}${receipt.duplicate ? " · +5 rivets" : ""}</small></span>`);
      }).reverse().join("")}</div>`,
    controls: go("parcels", "Matchboxes"),
  };
}

export function enamel(w: Workshop, paint: Paint, receipt?: ParcelReceipt): Frame {
  const fitted = w.paint === paint.id;
  const cost = price(w, paint.id);
  const colour = Number.parseInt(paint.inks[0].slice(1), 16);
  const outcome = receipt?.duplicate ? "Duplicate · +5 rivets" : "Added to your rack";
  const info = receipt ? outcome : cost === null ? "Owned" : money(cost);
  const act = cost === null ? go(fitted ? "remove" : "fit", fitted ? "Remove paint" : "Fit paint") : sale(w, cost);
  return {
    preview: receipt ? { item: "box", color: colour, opened: true } : { item: "kart", paint: paint.id },
    picture: `<div class="fm-label">${receipt ? district(receipt.id) : "Paint preview"}</div>${preview}
      ${signal("Tick", paint.sample)}`,
    paper: `<div class="fm-role">${receipt ? "Recorded" : "Paint rack"} · ${paint.rarity}</div>
      <h1>${paint.name}</h1>
      <div class="fm-sample">${swatch(paint)}</div>
      <div class="fm-cut">${info}${fitted ? " · Fitted" : ""}</div>
      <p>Body, suit and rims. Cosmetic only.</p>`,
    controls: key(receipt ? "parcels" : "catalogue", receipt ? "Matchboxes" : "All paints") + key("home", "Done") + act,
  };
}
