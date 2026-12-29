import { releaseGraph } from "../../render/dispose";
import * as THREE from "three";
import { drivers, chassis, circuits, tune, type Build } from "../../game/simulation/roster";
import { courses } from "../../game/simulation/grandPrix";
import { districtPaint } from "../../game/economy/districtPaint";
import { loadTrails, trails } from "../../game/economy/trails";
import { trailPrint } from "./trailInk";
import { loadInventory } from "../../game/economy/inventory";
import { disposeRacer, createRacer, animateRacer, equipRacer, setCupGear } from "../../render/karts";
import { getSpeedGaugeState } from "../../game/speedGauge";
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

export function createGarage(
  kit: THREE.Group,
  initial: Setup,
  start: (s: Setup) => void,
  back: () => void,
  reward: () => void,
  ghostAvailable?: (choice: Setup) => boolean,
) {
  const el = document.createElement("section");
  el.className = "hangar";
  el.setAttribute("aria-label", "Race garage");
  const traits = {
    driver: ["Balanced", "Weight", "Speed", "Drift"],
    kart: ["Balanced", "Drift", "Speed", "Launch", "Weight"],
  };
  const options = (key: keyof typeof traits, list: readonly { name: string; role?: string }[]) =>
    list
      .map(
        (d, i) =>
          "<button data-" +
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
   <nav class="garage-tabs"><button data-pagepick="driver" aria-pressed="true">01 / Driver<small></small></button><button data-pagepick="kart" aria-pressed="false">02 / Chassis<small></small></button></nav>
   <h2>01 &nbsp; / &nbsp; Driver</h2>${options("driver", drivers)}
   <h2>02 &nbsp; / &nbsp; Chassis</h2>${options("kart", chassis)}
   <div class="g-reward g-ink" hidden><i aria-hidden="true"></i><span><small></small><strong></strong></span></div>
   <div class="g-reward g-thread" hidden><i aria-hidden="true"></i><span><small></small><strong></strong></span></div>
 </div>
 <div class="g-spin" aria-label="Drag to rotate the preview"></div>
 <div class="g-talk" hidden></div>
 <div class="g-class" role="group" aria-label="Race class and mode">
 <button data-cups aria-haspopup="dialog">${tabCup}<span>Cups<small></small></span></button>
 <button data-trial aria-pressed="false" aria-label="Time Trial" aria-describedby="trial-status">
   ${tapeIcon}<span>Time Trial<small id="trial-status"></small></span><b aria-hidden="true"></b>
 </button>
 <span>Class</span>${courses.map((c) => '<button data-mode="' + c.id + '">' + c.name + "</button>").join("")}</div>
 <div class="g-stats">${["Top speed", "Accel", "Drift", "Weight"].map((t) => "<div>" + t + "<span></span><i><b></b></i></div>").join("")}</div>
 <footer><h2>03 &nbsp; / &nbsp; Circuit</h2><span class="g-hint" aria-live="polite"></span><span class="picker-guide"><kbd>I</kbd> Index <kbd>G</kbd> Goals <kbd>1–9, 0</kbd> Select</span><div class="g-tracks">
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
  function printStats(selection: Build, compare = false) {
    const { maxSpeed, acceleration, turnRate, mass } = tune(selection);
    const values = [
      [(maxSpeed - 21) / 12, getSpeedGaugeState(maxSpeed).valueText + " MPH"],
      [(acceleration - 7) / 12, acceleration.toFixed(1)],
      [(turnRate - 1.16) / 0.95, turnRate.toFixed(2)],
      [mass / 162, String(mass)],
    ] as const;
    statsBox.querySelectorAll<HTMLElement>("div").forEach((div, i) => {
      const [fraction, text] = values[i];
      const width = Math.min(100, Math.max(0, 100 * fraction)).toFixed(1) + "%";
      if (compare) {
        div.style.setProperty("--candidate", width);
      } else {
        div.querySelector("span")!.textContent = text;
        div.querySelector("b")!.style.width = width;
      }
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
  let gear: CupId | null = null;
  const left = el.querySelector<HTMLElement>(".g-left")!;
  const pageBtns = el.querySelectorAll<HTMLElement>("[data-pagepick]");
  let inventory = loadInventory(),
    locker = loadTrails();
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
    printStats(setup);
    const id = setup.driver * chassis.length + setup.kart;
    if (id !== currentId || !model) {
      if (model) disposeRacer(model);
      currentId = id;
      model = createRacer(kit, undefined, setup.driver, setup.kart);
      stand.add(model);
      angle = -0.79;
      hold = 1;
    }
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
    status.textContent = hasTape ? "PB ghost ready" : "Record a ghost";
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
        ? "Three solo laps against your ghost. No items."
        : "Three solo laps. Your fastest lap becomes the ghost."
      : tickets[picked.id].tip;
  }
  const indexBook = mountCircuitIndex(el, cards, showTrack);
  mountPickerKeys(el, showTrack, cards.length);
  const championship = mountCupGarage(el, setup, start, update);
  el.addEventListener("click", (ev) => {
    const button = (ev.target as Element).closest("button");
    if (!button) return;
    const d = button.dataset;
    if ("cups" in d || "allRoutes" in d) return;
    if (d.pagepick) {
      left.dataset.page = d.pagepick;
      pageBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pagepick === d.pagepick)));
      return;
    }
    if (d.step) return showTrack(indexOfTrack() + Number(d.step));
    if ("exit" in d) return back();
    if ("launch" in d) return start({ ...setup });
    if ("trial" in d) setup.ghost = !setup.ghost;
    if (d.driver) setup.driver = +d.driver;
    if (d.kart) setup.kart = +d.kart;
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
      {
        driver: driver === undefined ? setup.driver : +driver,
        kart: kart === undefined ? setup.kart : +kart,
      },
      true,
    );
    statsBox.classList.add("comparing");
  }
  function resetStats() {
    statsBox.classList.remove("comparing");
  }
  left.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && !statsBox.classList.contains("comparing")) compare(e);
  });
  left.addEventListener("focusin", compare);
  for (const event of ["pointerout", "focusout", "click"]) left.addEventListener(event, resetStats);
  let hub: ReturnType<typeof tab13> | undefined;
  const talk = el.querySelector<HTMLElement>(".g-talk")!;
  const spin = el.querySelector<HTMLElement>(".g-spin")!;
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
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let viewportWidth = 0,
    viewportHeight = 0;
  const screen = smoothStage();
  function render(renderer: THREE.WebGLRenderer, dt: number) {
    if (!hub) {
      setupStand();
      stage.background = new THREE.Color(0x170c27);
      hub = tab13(stage, kit, stand, reward);
    }
    const line = hub.tick(dt);
    talk.hidden = !line;
    if (talk.textContent !== line) talk.textContent = line;
    if (!model) update();
    if (!dragging) hold -= dt;
    if (hold <= 0 && !reduced) angle += dt * 0.4;
    stand.rotation.y = angle;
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
      const target = gear ? 0.91 : 0.73;
      const reach = gear ? dist * (compact ? 1.12 : 1.06) : dist;
      lens.position.set(-0.52, target + reach * 0.225, -reach);
      lens.lookAt(-0.52, target, 0);
      lens.setViewOffset(w, h, (w - box.width) / 2 - box.x, (h - box.height) / 2 - box.y, w, h);
      viewportWidth = w;
      viewportHeight = h;
    }
    screen.render(renderer, stage, lens);
  }
  function release() {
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
    stand.position.set(0, 0, 0);
  }
  return { el, update, render, release };
}
