import { releaseGraph } from "../../render/dispose";
import * as THREE from "three";
import { drivers, chassis, circuits, traitBars, tune, type Build } from "../../game/simulation/roster";
import { courses } from "../../game/simulation/grandPrix";
import { districtPaint } from "../../game/economy/districtPaint";
import { loadTrails, trails } from "../../game/economy/trails";
import { trailPrint } from "./trailInk";
import { loadInventory } from "../../game/economy/inventory";
import {
  animateRacer, bounceRacer, createRacer, disposeRacer, equipRacer, hasPart, loadoutOf, refitRacer, setCupGear, slotSpot,
} from "../../render/karts";
import { wearDesign } from "../../render/sprayPaint";
import { kartsOut, loadLoadout, sameLoadout, type Loadout } from "../../game/kartParts";
import { tapeNote } from "../../game/lapTape";
import { mountPartsRack, type Bench, type Fitting } from "./partsRack";
import { hushRack, playFit, playShuffle, playSpray } from "./ratchet";
import { patch, tickets, ticketMap, trace, tapeIcon } from "./stamps";
import "./garage.css";
import yuzuArt from "./yuzuTicket.svg?no-inline";
import onsenArt from "./onsenTicket.svg?no-inline";
import tiltArt from "./tiltTicket.svg?no-inline";
import makiArt from "./makiTicket.svg?no-inline";
import loomArt from "./loomTicket.svg?no-inline";
import iceArt from "./iceTicket.svg?no-inline";
import pressArt from "./pressTicket.svg?no-inline";
const art: Partial<Record<(typeof circuits)[number]["id"], string>> = {
  yuzu: yuzuArt,
  onsen: onsenArt,
  press: pressArt,
  ice: iceArt,
  loom: loomArt,
  tilt: tiltArt,
  maki: makiArt,
};

const prints = import.meta.glob<{ decals?: readonly { id: string; name: string }[] }>("../../render/kartPrint.ts", { eager: true });
import { loadTrophies, wearsGold, type CupId } from "../../game/simulation/cups";
import { tabCup } from "./cupArt";
import { mountPickerKeys } from "./pickerKeys";
import { mountCircuitIndex } from "./circuitIndex";
import { mountCupGarage } from "./cupGarage";

export type Setup = Build & {
  track: string;
  mode: string;
  ghost?: boolean;
  cup?: CupId;
  resume?: boolean;
};

import { tab13 } from "../../render/tab13";
import { smoothStage } from "../../render/smoothStage";
function podium() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(512, 512);
  function ring(r: number, w: number, color: string) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ring(213, 426, "#392747");
  ring(420, 6, "#ffa6b7");
  ring(443, 18, "#fc275a");
  ctx.setLineDash([2, 18]);
  ring(470, 15, "#ffb9c6");
  ctx.setLineDash([60, 22]);
  ring(385, 7, "#93507a");
  ctx.scale(1, 0.85);
  ctx.fillStyle = "#120a21";
  ctx.beginPath();
  ctx.ellipse(0, 0, 235, 335, 0, 0, Math.PI * 2);
  ctx.fill();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.7, 5.7),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.008;
  return mesh;
}

const MPH = 2.2369362921;
/** What the bars say. Speeds as the gauge shows them, the rest out of a hundred. */
function reading(spec: ReturnType<typeof tune>) {
  const raw = {
    speed: spec.maxSpeed * MPH, boost: (spec.boostSpeed - spec.maxSpeed) * MPH, mass: spec.mass,
  } as Partial<Record<string, number>>;
  return traitBars(spec).map(({ trait, name, points }) => {
    const value = raw[trait] ?? points;
    const digits = trait === "speed" || trait === "boost" ? 1 : 0;
    return { trait, name, points, value, digits };
  });
}

/** Where the turntable stops and how the camera moves for each bench. The angle
 * is the turntable's: 0 shows the nose, half a turn the tail. */
const looks: Record<Bench | "flank", { angle: number; near: number; high: number }> = {
  nose: { angle: -0.62, near: 0.82, high: 0.24 },
  wheels: { angle: -1.32, near: 0.74, high: 0.17 },
  engine: { angle: -2.45, near: 0.77, high: 0.36 },
  exhaust: { angle: -2.62, near: 0.78, high: 0.22 },
  tail: { angle: -2.5, near: 0.8, high: 0.26 },
  topper: { angle: -2.2, near: 0.8, high: 0.25 },
  paint: { angle: -0.79, near: 0.92, high: 0.24 },
  // Decals sit on the sides.
  flank: { angle: -1.24, near: 0.76, high: 0.18 },
};
const HOP = 0.34;

const bangs = {
  nose: ["SNAP!", "SMACK!"], wheels: ["VRRT!", "ZZIP!"], engine: ["CLUNK!", "KA-CHAK!"], exhaust: ["POP!", "FOOMP!"],
  tail: ["CLACK!", "THWACK!"], topper: ["PLINK!", "BOING!"], paint: ["PSSST!", "FSSHT!"],
} satisfies Record<Bench, string[]>;

export function createGarage(
  kit: THREE.Group,
  initial: Setup,
  startRace: (s: Setup) => void,
  goBack: () => void,
  reward: () => void,
  ghostAvailable?: (choice: Setup) => boolean,
) {
  // The race reads the parts once, when the page loads. If the same kart drives
  // differently by now, the page has to load again before anybody races.
  const drives = ({ driver, kart }: Build) => JSON.stringify(tune({ driver, kart, gear: loadLoadout(kart) }));
  const loaded = drives(initial);
  const refitted = () => drives(initial) !== loaded;
  function start(choice: Setup) {
    // Cups load a page of their own in any case.
    if (choice.cup || !refitted()) return startRace(choice);
    const url = new URL(location.href);
    url.hash = "";
    url.search = new URLSearchParams({
      track: choice.track, course: choice.mode, driver: String(choice.driver), kart: String(choice.kart), start: "1",
    }).toString();
    if (choice.ghost) url.searchParams.set("trial", "1");
    location.assign(url);
  }
  function back() {
    if (!refitted()) return goBack();
    const url = new URL(location.href);
    url.hash = "";
    for (const key of ["garage", "start"]) url.searchParams.delete(key);
    location.replace(url);
  }
  const el = document.createElement("section");
  el.className = "hangar";
  el.setAttribute("aria-label", "Race garage");
  const traits = {
    driver: ["Balanced", "Weight", "Speed", "Drift"],
    kart: chassis.map((c) => c.tag),
  };
  // A kart that is still being built only shows if somebody came here in it.
  const shown = (key: keyof typeof traits, i: number) => key === "driver" || i < kartsOut() || i === initial.kart;
  const options = (key: keyof typeof traits, list: readonly { name: string; role?: string }[]) =>
    list
      .map(
        (d, i) =>
          !shown(key, i) ? "" : '<button class="g-row" data-' +
          key +
          '="' +
          i +
          '">' +
          patch(key, i) +
          "<strong>" +
          d.name +
          "</strong><em>" +
          traits[key][i] +
          "</em></button>",
      )
      .join("");
  el.innerHTML = `
 <div class="g-left" data-page="driver">
   <header><button data-exit aria-label="Back to title">‹</button><h1>Tab 13</h1><span class="g-mark">CHOP<br>SHOP</span></header>
   <nav class="garage-tabs"><button data-pagepick="driver" aria-pressed="true"><span class="tab-narrow"><i>01 / </i>Driver</span><span class="tab-wide">Driver &amp; Kart</span><small></small></button><button data-pagepick="kart" aria-pressed="false"><i>02 / </i>Chassis<small></small></button><button data-pagepick="parts" aria-pressed="false"><span class="tab-narrow"><i>03 / </i>Parts</span><span class="tab-wide">Parts &amp; Paint</span><small>Build it</small></button></nav>
   <h2>01 &nbsp; / &nbsp; Driver</h2>${options("driver", drivers)}
   <h2>02 &nbsp; / &nbsp; Chassis<span class="g-below" aria-hidden="true"></span></h2><div class="g-bay">${options("kart", chassis)}</div>
   <div class="g-reward g-ink" hidden><i aria-hidden="true"></i><span><small></small><strong></strong></span></div>
   <div class="g-reward g-thread" hidden><i aria-hidden="true"></i><span><small></small><strong></strong></span></div>
 </div>
 <div class="g-spin" aria-label="Drag to rotate the preview"></div>
 <div class="g-talk" hidden></div>
 <div class="g-bang" aria-hidden="true"><b></b></div>
 <div class="g-class" role="group" aria-label="Race class and mode">
 <button data-cups aria-haspopup="dialog">${tabCup}<span>Cups<small></small></span></button>
 <button data-trial aria-pressed="false" aria-label="Time Trial" aria-describedby="trial-status">
   ${tapeIcon}<span>Time Trial<small id="trial-status"></small></span><b aria-hidden="true"></b>
 </button>
 <span>Class</span>${courses.map((c) => '<button data-mode="' + c.id + '">' + c.name + "</button>").join("")}</div>
 <div class="g-stats">${reading(tune({ driver: 0, kart: 0 })).map(({ trait, name }) => `<div data-trait="${trait}">${name}<span><b></b><em></em></span><i><b></b><u></u></i></div>`).join("")}</div>
 <footer><h2>04 &nbsp; / &nbsp; Circuit</h2><span class="g-hint" aria-live="polite"></span><span class="picker-guide"><kbd>I</kbd> Index <kbd>G</kbd> Goals <kbd>1–9, 0</kbd> Select</span><div class="g-tracks">
 <button data-all-routes aria-haspopup="dialog" aria-label="All circuits and trail goals" aria-keyshortcuts="I G">
<svg aria-hidden="true" viewBox="0 0 28 17"><path d="M0 0H8V7H0ZM10 0H18V7H10ZM20 0H28V7H20ZM0 10H8V17H0ZM10 10H18V17H10ZM20 10H28V17H20Z"/></svg>
All ${circuits.length}</button>
 <button data-step="-1" aria-label="Previous circuit"><i aria-hidden="true">‹</i></button>
 <div class="g-routes" role="group" aria-label="Circuits">
   ${circuits
     .map(
       (
         c,
         i,
       ) => `<button data-track="${c.id}" data-art="${art[c.id] ? "ink" : "photo"}" style="--photo:url(${art[c.id] ?? `/assets/cards/${c.id}.webp`});--stamp:${tickets[c.id].color}">
   <small>${String(i + 1).padStart(2, "0")} &nbsp; / &nbsp; ${(trace(c.id).length / 1000).toFixed(2)} km</small><strong>${c.name}</strong>${ticketMap(c.id)}</button>`,
     )
     .join("")}
   </div>
   <button data-step="1" aria-label="Next circuit"><i aria-hidden="true">›</i></button>
   <button data-launch><span>Race</span> <i>››</i><small aria-live="polite"></small></button>
 </div></footer>`;
  const setup: Setup = { ...initial, cup: undefined, resume: undefined };
  const trial = el.querySelector<HTMLButtonElement>("[data-trial]")!;
  const status = el.querySelector("#trial-status")!;
  const launch = el.querySelector("[data-launch] span")!;
  const route = el.querySelector(".g-hint")!;
  const statsBox = el.querySelector(".g-stats")!;
  const ink = el.querySelector<HTMLElement>(".g-ink")!;
  const thread = el.querySelector<HTMLElement>(".g-thread")!;
  const trackBar = el.querySelector<HTMLElement>(".g-tracks")!;
  const launchButton = el.querySelector<HTMLElement>("[data-launch]")!;
  const allButton = el.querySelector<HTMLElement>("[data-all-routes]")!;
  const receipt = launchButton.querySelector("small")!;
  const strip = el.querySelector<HTMLElement>(".g-routes")!;
  const cards = Array.from(strip.querySelectorAll<HTMLButtonElement>("[data-track]"));
  const indexOfTrack = () =>
    Math.max(
      0,
      circuits.findIndex((c) => c.id === setup.track),
    );
  const showTrack = (index: number, focus = false) => {
    const card = cards[(index + cards.length) % cards.length];
    if (focus) card.focus({ preventScroll: true });
    card.click();
  };
  // Give each card its full print area. On narrower displays, bookend
  // the strip with repeatable 48px controls and keep Race anchored.
  let visible = cards.length;
  function fitTickets() {
    const gap = parseFloat(getComputedStyle(trackBar).columnGap);
    const stacked = getComputedStyle(trackBar).display === "grid";
    const room = trackBar.clientWidth - launchButton.offsetWidth - allButton.offsetWidth - 2 * gap;
    const ticketWidth = 130;
    const paged = stacked || room + gap < (ticketWidth + gap) * cards.length;
    trackBar.classList.toggle("paged", paged);
    visible = paged ? Math.max(1, Math.floor((strip.clientWidth + gap) / (ticketWidth + gap))) : cards.length;
    strip.style.setProperty("--visible", String(visible));
    cards[indexOfTrack()].scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }
  // Native horizontal swipes keep their momentum. If the active ticket slides
  // away, select the nearest remaining ticket so Race always matches the view.
  strip.addEventListener("scroll", () => {
    // Rotation can queue a snap event before the new ticket widths have
    // been measured. Preserve the race choice until fitTickets runs.
    if (viewportWidth !== innerWidth || viewportHeight !== innerHeight) return;
    if (visible >= cards.length || !strip.clientWidth) return;
    const max = strip.scrollWidth - strip.clientWidth;
    if (max <= 0) return;
    const first = Math.min(
      cards.length - visible,
      Math.max(0, Math.round((strip.scrollLeft / max) * (cards.length - visible))),
    );
    const picked = indexOfTrack();
    const nearest = Math.min(first + visible - 1, Math.max(first, picked));
    if (picked === nearest) return;
    setup.track = circuits[nearest].id;
    printRoute();
  });
  strip.addEventListener("keydown", (e) => {
    const target = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-track]");
    if (!target) return;
    const i = cards.indexOf(target);
    const jump: Record<string, number> = {
      Home: 0,
      End: cards.length - 1,
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
    };
    if (!(e.key in jump)) return;
    e.preventDefault();
    showTrack(jump[e.key], true);
  });
  const statRows = [...statsBox.querySelectorAll<HTMLElement>("[data-trait]")];
  const dress = (build: Build, gear = loadLoadout(build.kart)): Build => ({ driver: build.driver, kart: build.kart, gear });
  /** The bars of the kart on the lift. With something to compare, what would be
   * won is green and what would be lost is red. */
  function printStats(selection: Build, candidate?: Build) {
    const now = reading(tune(selection)),
      next = candidate ? reading(tune(candidate)) : now;
    statRows.forEach((row, i) => {
      const a = now[i],
        b = next[i];
      const show = (n: number) => n.toFixed(a.digits);
      const change = b.value - a.value;
      const moved = Math.abs(change) > 1e-6;
      const text = row.querySelector("span b")!,
        delta = row.querySelector("em")!;
      text.textContent = show(b.value);
      // Never call a small change nothing.
      const size = Math.max(Math.abs(change), 10 ** -a.digits);
      delta.textContent = moved ? (change > 0 ? "+" : "−") + show(size) : "";
      row.dataset.change = moved ? (change > 0 ? "up" : "down") : "";
      row.querySelector<HTMLElement>("i b")!.style.width = Math.min(a.points, b.points).toFixed(1) + "%";
      const slice = row.querySelector("u")!;
      slice.style.left = Math.min(a.points, b.points).toFixed(1) + "%";
      slice.style.width = Math.abs(a.points - b.points).toFixed(1) + "%";
    });
  }
  const stage = new THREE.Scene(),
    lens = new THREE.PerspectiveCamera(34, 1, 0.1, 45);
  const sun = new THREE.DirectionalLight(0xffeedb, 2.2);
  sun.position.set(4, 7, -5);
  const stand = new THREE.Group();
  function setupStand() {
    stand.add(podium());
  }
  stage.add(stand, sun, new THREE.HemisphereLight(0xfff2fa, 0x954dda, 0.9));
  let model: THREE.Group | undefined,
    angle = -0.79,
    drag = 0,
    hold = 0;
  let currentId = -1;
  // What hangs on the lift now, and what somebody is only looking at.
  let trying: Loadout | undefined,
    changeAt = 0,
    clock = 0;
  let hop = -1,
    landing: (() => void) | undefined,
    focus: Bench | "flank" | null = null,
    near = 0,
    home = false,
    speech = "",
    speechFor = 0,
    cheer = 0;
  let gear: CupId | null = null;
  const left = el.querySelector<HTMLElement>(".g-left")!;
  const pageBtns = el.querySelectorAll<HTMLElement>("[data-pagepick]");
  let inventory = loadInventory(),
    locker = loadTrails();
  // The heading says how many karts lie below the edge of the bay.
  const bay = el.querySelector<HTMLElement>(".g-bay")!,
    below = el.querySelector<HTMLElement>(".g-below")!;
  function peekBay() {
    const end = bay.scrollTop + bay.clientHeight;
    const n = [...bay.children].filter((c) => (c as HTMLElement).offsetTop - bay.offsetTop + 12 > end).length;
    below.textContent = n && bay.clientHeight ? `${n} more ▾` : "";
  }
  /** Bring the chosen kart into view, without moving anything but the bay. */
  function showKart() {
    const row = bay.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && bay.clientHeight) {
      const top = row.offsetTop - bay.offsetTop;
      if (top < bay.scrollTop) bay.scrollTop = top;
      else if (top + row.offsetHeight > bay.scrollTop + bay.clientHeight)
        bay.scrollTop = top + row.offsetHeight - bay.clientHeight + 4;
    }
    peekBay();
  }
  bay.addEventListener("scroll", peekBay, { passive: true });
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(showKart).observe(bay);
  function update() {
    inventory = loadInventory();
    locker = loadTrails();
    for (const key of ["driver", "kart", "mode"] as const)
      el.querySelectorAll<HTMLElement>("[data-" + key + "]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset[key] === String(setup[key])));
      });
    el.querySelector("[data-pagepick=driver] small")!.textContent = drivers[setup.driver].name;
    el.querySelector("[data-pagepick=kart] small")!.textContent = chassis[setup.kart].name;
    printRoute();
    rack.load(setup.kart, drivers[setup.driver].name, chassis[setup.kart].name);
    trying = undefined;
    printStats(dress(setup));
    const id = setup.driver * chassis.length + setup.kart;
    if (id !== currentId) showKart();
    if (id !== currentId || !model) {
      if (model) disposeRacer(model);
      currentId = id;
      model = createRacer(kit, undefined, setup.driver, setup.kart, undefined, rack.wear);
      stand.add(model);
      wearDesign(model, setup.kart, rack.wear, !!kit.userData.mobile);
      if (!focus) angle = -0.79;
      hold = 1;
    } else if (!sameLoadout(loadoutOf(model), rack.wear)) refitRacer(model, rack.wear);
    equipRacer(model, inventory.equippedCosmetic);
    const cabinet = loadTrophies();
    if (gear !== cabinet.equipped) viewportHeight = 0;
    gear = cabinet.equipped;
    setCupGear(model, gear, wearsGold(cabinet));
  }
  function printRoute() {
    cards.forEach((card, index) =>
      card.setAttribute("aria-pressed", String(circuits[index].id === setup.track)),
    );
    const picked = circuits.find((c) => c.id === setup.track) ?? circuits[0];
    const prize = districtPaint.find((p) => p.track === picked.id);
    ink.hidden = !prize || !!setup.ghost;
    if (prize && !ink.hidden) {
      ink.querySelector("small")!.textContent =
        inventory.equippedCosmetic === prize.id
          ? "Paint fitted"
          : inventory.ownedCosmetics.includes(prize.id)
            ? "Paint earned"
            : "Finish to unlock";
      ink.querySelector("strong")!.textContent = prize.name;
      ink.style.setProperty(
        "--ink-set",
        "linear-gradient(90deg," +
          prize.inks[0] +
          " 0 40%, " +
          prize.inks[1] +
          " 40% 71%, " +
          prize.inks[2] +
          " 71%)",
      );
    }
    // Solo laps award the course challenge, never the race livery.
    const ribbon = trails.find((t) => t.track === picked.id);
    thread.hidden = !setup.ghost || !ribbon;
    if (ribbon && !thread.hidden) {
      if (thread.dataset.trackId !== ribbon.track) {
        thread.dataset.trackId = ribbon.track;
        thread.querySelector("i")!.innerHTML = trailPrint(ribbon);
        thread.querySelector("strong")!.textContent = ribbon.name;
      }
      thread.querySelector("small")!.textContent =
        locker.equipped === ribbon.track
          ? "Trail fitted"
          : locker.owned.includes(ribbon.track)
            ? "Trail earned"
            : ribbon.goal;
    }
    const hasTape = ghostAvailable?.(setup) ?? false;
    trial.setAttribute("aria-pressed", String(!!setup.ghost));
    trial.classList.toggle("has-tape", hasTape);
    trial.querySelector("b")!.textContent = setup.ghost ? "On" : "Off";
    const note = hasTape ? tapeNote(setup.track, setup.mode) : null;
    status.textContent = note === "parts" ? "Ghost with parts" : hasTape ? "PB ghost ready" : "Record a ghost";
    const order = String(indexOfTrack() + 1).padStart(2, "0");
    const total = String(cards.length).padStart(2, "0");
    launchButton.classList.toggle("solo", !!setup.ghost);
    launch.textContent = setup.ghost ? "Run solo" : "Race";
    receipt.textContent = order + " / " + total;
    launchButton.setAttribute(
      "aria-label",
      launch.textContent + " · " + picked.name + ", circuit " + order + " of " + total,
    );
    route.textContent = setup.ghost
      ? hasTape
        ? note === "parts"
          ? "Three solo laps against your ghost and its parts. No items."
          : "Three solo laps against your ghost, a kart as built. No items."
        : "Three solo laps. Your fastest lap becomes the ghost."
      : tickets[picked.id].tip;
  }
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const bang = el.querySelector<HTMLElement>(".g-bang")!;
  const talk = el.querySelector<HTMLElement>(".g-talk")!;
  function say(line: string, seconds = Infinity) {
    speech = line;
    speechFor = line ? seconds : 0;
  }
  function fitted({ bench, part, shuffled }: Fitting) {
    const rare = !!part && ["epic", "legendary", "exclusive"].includes(part.rarity);
    if (bench === "paint" && !shuffled) playSpray();
    else if (shuffled) playShuffle(HOP);
    else playFit(HOP, rare);
    if (shuffled) say("One moment. I have dropped everything on purpose.", 3);
    const word = shuffled ? "KA-CHUNK!" : bangs[bench][Math.floor(Math.random() * 2)];
    landing = () => {
      if (!model) return;
      bounceRacer(model, 1.5);
      cheer = 0.5;
      const at = stand.localToWorld(spotOf(shuffled ? "engine" : bench)).project(lens);
      bang.style.left = ((at.x + 1) / 2) * innerWidth + "px";
      bang.style.top = ((1 - at.y) / 2) * innerHeight + "px";
      bang.querySelector("b")!.textContent = word;
      bang.dataset.rarity = part?.rarity ?? "base";
      bang.classList.remove("is-on");
      void bang.offsetWidth;
      bang.classList.add("is-on");
    };
    // Paint needs no jack. It shakes where it stands.
    hop = reduced || (bench === "paint" && !shuffled) ? HOP : 0;
  }
  const spotOf = (bench: Bench | "flank") => {
    const spot = bench === "paint" || bench === "flank" ? new THREE.Vector3(0, 0.8, -0.5) : slotSpot(setup.kart, bench);
    // The turntable shows the other rear wheel.
    if (bench === "wheels") spot.x *= -1;
    return spot;
  };
  const rack = mountPartsRack(left, el, {
    preview(wear) {
      trying = wear;
      changeAt = clock + (wear ? 0.07 : 0.12);
      printStats(dress(setup), wear && dress(setup, wear));
      statsBox.classList.toggle("comparing", !!wear);
    },
    fitted,
    sprayRoom,
    made: (part) => hasPart(kit, part.slot, part.id),
    say: (line) => (line ? say(line) : speechFor === Infinity && say("")),
    look(bench) {
      focus = bench;
      hold = 0;
    },
  });
  rack.decals = [...(Object.values(prints)[0]?.decals ?? [])];
  /** Our own scene stops while somebody sprays: the room borrows the renderer. */
  let room: { readonly open: boolean; close(): void } | undefined,
    painter: THREE.WebGLRenderer | undefined,
    opening = false,
    leaving = false;
  async function sprayRoom() {
    if (!painter || opening || room?.open) return;
    opening = true;
    try {
      const { openSprayRoom } = await import("./sprayRoom");
      if (!el.classList.contains("is-active")) return;
      hushRack();
      say("");
      trying = undefined;
      room = openSprayRoom({
        kit, renderer: painter, driver: setup.driver, kart: setup.kart,
        onClose() {
          if (leaving) return;
          room = undefined;
          viewportHeight = 0;
          el.classList.add("is-active");
          update();
          left.querySelector<HTMLElement>("[data-spray-room]")?.focus({ preventScroll: true });
          say("Very bold. I shall tell the neighbours to look away.", 4);
        },
      });
      // Out of sight, and out of reach for the keys of the garage.
      el.classList.remove("is-active");
    } finally {
      opening = false;
    }
  }
  /** Hang the wanted parts on the kart, once the pointer has rested a moment. */
  function dressModel() {
    const want = trying ?? rack.wear;
    if (!model || clock < changeAt || sameLoadout(loadoutOf(model), want)) return;
    refitRacer(model, want);
    equipRacer(model, inventory.equippedCosmetic);
  }
  const indexBook = mountCircuitIndex(el, cards, showTrack);
  mountPickerKeys(el, showTrack, cards.length);
  const championship = mountCupGarage(el, setup, start, update);
  el.addEventListener("click", (ev) => {
    const button = (ev.target as Element).closest("button");
    if (!button) return;
    const d = button.dataset;
    if ("cups" in d || "allRoutes" in d) return;
    if (rack.press(button)) return update();
    if (d.pagepick) {
      left.dataset.page = d.pagepick;
      pageBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pagepick === d.pagepick)));
      const parts = d.pagepick === "parts";
      if (parts && focus === null) say("Good evening. Do take whatever you like.", 3.5);
      focus = parts ? rack.bench : null;
      hold = 0;
      home = !parts;
      // The panel has another width on a phone, so the stage has to be framed again.
      viewportHeight = 0;
      update();
      return;
    }
    if (d.step) return showTrack(indexOfTrack() + Number(d.step));
    if ("exit" in d) return back();
    if ("launch" in d) return start({ ...setup });
    if ("trial" in d) setup.ghost = !setup.ghost;
    if (d.driver) {
      setup.driver = +d.driver;
      say(drivers[setup.driver].line, 4);
    }
    if (d.kart) {
      setup.kart = +d.kart;
      say(chassis[setup.kart].line, 4);
    }
    if (d.track) {
      setup.track = d.track;
      button.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    if (d.mode) setup.mode = d.mode;
    update();
  });
  // A single marker compares a candidate against the installed parts.
  function compare(e: Event) {
    const row = (e.target as Element).closest<HTMLButtonElement>("[data-kart],[data-driver]");
    if (!row || row.matches('[aria-pressed="true"]')) return;
    const { driver, kart } = row.dataset;
    printStats(
      dress(setup),
      dress({
        driver: driver === undefined ? setup.driver : +driver,
        kart: kart === undefined ? setup.kart : +kart,
      }),
    );
    statsBox.classList.add("comparing");
    if (kart !== undefined) say(chassis[+kart].line);
    else if (driver !== undefined) say(drivers[+driver].line);
  }
  function resetStats(e: Event) {
    // The rack looks after its own cards.
    if ((e.target as Element).closest(".rack")) return;
    statsBox.classList.remove("comparing");
    printStats(dress(setup));
    if (speechFor === Infinity) say("");
  }
  left.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && !statsBox.classList.contains("comparing")) compare(e);
  });
  left.addEventListener("focusin", compare);
  for (const event of ["pointerout", "focusout", "click"]) left.addEventListener(event, resetStats);
  let hub: ReturnType<typeof tab13> | undefined;
  const spin = el.querySelector<HTMLElement>(".g-spin")!;
  // Escape reaches the game before any button here. Catch it on the way in when
  // the new parts still have to be loaded.
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || !el.classList.contains("is-active") || championship.open || indexBook.open) return;
      if (!refitted()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      back();
    },
    true,
  );
  window.addEventListener("keydown", (e) => {
    if (
      !championship.open &&
      !indexBook.open &&
      !e.repeat &&
      e.code === "KeyH" &&
      el.classList.contains("is-active")
    )
      hub?.tap();
  });
  let dragging = false;
  spin.onlostpointercapture = () => {
    dragging = false;
  };
  spin.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    hub?.touch(e.clientX, e.clientY, lens);
    dragging = true;
    hold = 2;
    drag = e.clientX;
    spin.setPointerCapture(e.pointerId);
  };
  spin.onpointermove = (e) => {
    if (spin.hasPointerCapture(e.pointerId)) {
      hub?.turn(0.011 * (e.clientX - drag));
      angle += 0.011 * (e.clientX - drag);
      hold = 2;
      drag = e.clientX;
    }
  };
  let viewportWidth = 0,
    viewportHeight = 0;
  const frame = { target: 0.73, reach: 8, close: 0.7, high: 0.24, aim: new THREE.Vector3(0, 0.7, 0) };
  const spot = new THREE.Vector3(),
    aim = new THREE.Vector3();
  let tick: THREE.Object3D | undefined;
  const screen = smoothStage();
  function render(renderer: THREE.WebGLRenderer, dt: number) {
    painter = renderer;
    if (room?.open) return;
    if (!hub) {
      setupStand();
      stage.background = new THREE.Color(0x170c27);
      hub = tab13(stage, kit, stand, reward);
    }
    clock += dt;
    const oi = hub.tick(dt);
    speechFor -= dt;
    if (speechFor <= 0) speech = "";
    const line = oi || speech;
    talk.classList.toggle("is-tick", !oi);
    talk.hidden = !line;
    if (talk.textContent !== line) talk.textContent = line;
    if (!model) update();
    dressModel();
    if (focus) rack.develop(renderer, kit);
    // Tick hops along when a part goes on.
    tick ??= stage.getObjectByName("Tick");
    cheer = Math.max(0, cheer - dt);
    if (tick && !reduced) tick.position.y += 0.16 * Math.abs(Math.sin(cheer * 4 * Math.PI));
    if (!dragging) hold -= dt;
    if (hold <= 0) {
      if (focus) {
        // The short way round, then a slow sway so the light plays on the paint.
        const goal = looks[focus].angle + (reduced ? 0 : 0.09 * Math.sin(clock * 0.7));
        const turn = THREE.MathUtils.euclideanModulo(goal - angle + Math.PI, Math.PI * 2) - Math.PI;
        angle += turn * (reduced ? 1 : 1 - Math.exp(-5.5 * dt));
      } else if (home) {
        const turn = THREE.MathUtils.euclideanModulo(-0.79 - angle + Math.PI, Math.PI * 2) - Math.PI;
        angle += turn * (reduced ? 1 : 1 - Math.exp(-5.5 * dt));
        home = Math.abs(turn) > 0.03;
        if (!home) hold = 1;
      } else if (!reduced) angle += dt * 0.4;
    }
    stand.rotation.y = angle;
    if (hop >= 0) {
      hop += dt;
      const u = Math.min(1, hop / HOP);
      model!.position.y = 0.95 * u * (1 - u);
      if (u === 1) {
        hop = -1;
        landing?.();
        landing = undefined;
      }
    }
    animateRacer(model!, dt, 0, 0, 0, 0, false);
    if (viewportWidth !== innerWidth || viewportHeight !== innerHeight) {
      fitTickets();
      const box = spin.getBoundingClientRect(),
        w = innerWidth,
        h = innerHeight;
      const compact = w > h && h <= 500;
      const dist = Math.max(
        ((compact ? 4.0 : 5.2) * h) / box.height,
        ((w / h < 1.45 ? 7.32 : 6.2) * h) / box.width,
      );
      // A flying trophy sits above the antennae. Leave it clear of the class controls.
      frame.target = gear ? 0.91 : 0.73;
      frame.reach = gear ? dist * (compact ? 1.12 : 1.06) : dist;
      lens.setViewOffset(w, h, (w - box.width) / 2 - box.x, (h - box.height) / 2 - box.y, w, h);
      viewportWidth = w;
      viewportHeight = h;
    }
    // Walk up to the bench in question, and back again.
    const ease = reduced ? 1 : 1 - Math.exp(-5 * dt);
    near += ((focus ? 1 : 0) - near) * ease;
    if (focus) {
      const { near: by, high } = looks[focus];
      // A phone has no room to spare between the buttons.
      const close = Math.min(innerWidth, innerHeight) < 500 ? 0.6 + by * 0.4 : by;
      spot.copy(spotOf(focus)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, looks[focus].angle);
      // The driver stays in the picture. It is about a whole kart, after all.
      spot.set(spot.x * 0.42 - 0.12, frame.target * 0.62 + spot.y * 0.38 + 0.06, 0);
      frame.aim.lerp(spot, ease);
      frame.close += (close - frame.close) * ease;
      frame.high += (high - frame.high) * ease;
    }
    aim.set(-0.52, frame.target, 0).lerp(frame.aim, near);
    const reach = frame.reach * (1 + (frame.close - 1) * near);
    lens.position.set(aim.x, aim.y + reach * (0.225 + (frame.high - 0.225) * near), -reach);
    lens.lookAt(aim);
    screen.render(renderer, stage, lens);
  }
  function release() {
    const busy = room;
    room = undefined;
    leaving = true;
    busy?.close();
    leaving = false;
    if (indexBook.open) indexBook.close();
    if (championship.open) championship.close();
    if (model) disposeRacer(model);
    screen.dispose();
    releaseGraph(stage, kit.userData.racerAtlas);
    stand.clear();
    for (const n of stage.children.slice())
      if (n !== stand && !(n instanceof THREE.Light)) n.removeFromParent();
    model = undefined;
    viewportWidth = viewportHeight = 0;
    currentId = -1;
    hub = undefined;
    tick = undefined;
    hop = -1;
    landing = undefined;
    say("");
    hushRack();
    stand.position.set(0, 0, 0);
  }
  return { el, update, render, release };
}
