import { releaseGraph } from "../../render/dispose";
import * as THREE from "three";
import { drivers, chassis, circuits, tune, type Build } from "../../game/simulation/roster";
import { courses } from "../../game/simulation/grandPrix";
import { loadInventory } from "../../game/economy/inventory";
import { disposeRacer, createRacer, animateRacer, equipRacer } from "../../render/karts";
import "./garage.css";

export type Setup = Build & { track: string; mode: string };

import { tab13 } from "../../render/tab13";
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
) {
  const el = document.createElement("section");
  el.className = "hangar";
  el.setAttribute("aria-label", "Race garage");
  const options = (key: string, list: readonly { name: string; role?: string }[]) =>
    list
      .map(
        (d, i) =>
          "<button data-" +
          key +
          '="' +
          i +
          '"><small>0' +
          (i + 1) +
          "</small>" +
          d.name +
          (d.role ? "<em>" + d.role + "</em>" : "") +
          "</button>",
      )
      .join("");
  el.innerHTML = `
 <div class="g-left" data-page="driver">
   <header><button data-exit aria-label="Back to title">‹</button><h1>Tab 13</h1><span class="g-mark">CHOP<br>SHOP</span></header>
   <nav class="garage-tabs"><button data-pagepick="driver" aria-pressed="true">01 / Driver</button><button data-pagepick="kart" aria-pressed="false">02 / Chassis</button></nav>
   <h2>01 &nbsp; / &nbsp; Driver</h2>${options("driver", drivers)}
   <h2>02 &nbsp; / &nbsp; Chassis</h2>${options("kart", chassis)}
 </div>
 <div class="g-spin" aria-label="Drag to rotate the preview"></div>
 <div class="g-talk" hidden></div><div class="g-class"><span>Race class</span>${courses.map((c) => '<button data-mode="' + c.id + '">' + c.name + "</button>").join("")}</div>
 <div class="g-stats">${["Top speed", "Accel", "Drift", "Weight"].map((t) => "<div>" + t + "<i><b></b></i></div>").join("")}</div>
 <footer><h2>03 &nbsp; / &nbsp; Circuit</h2><div class="g-tracks">
   ${circuits.map((c, i) => '<button data-track="' + c.id + '" style="--photo:url(/assets/cards/' + c.id + '.webp)"><small>0' + (i + 1) + "  /  " + c.width + " M</small>" + c.name + "</button>").join("")}
   <button data-launch>Race <i>››</i></button>
 </div></footer>`;
  const setup = { ...initial };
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
  const left = el.querySelector<HTMLElement>(".g-left")!;
  const pageBtns = el.querySelectorAll<HTMLElement>("[data-pagepick]");
  function update() {
    for (const key of ["driver", "kart", "track", "mode"] as const)
      el.querySelectorAll<HTMLElement>("[data-" + key + "]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset[key] === String(setup[key])));
      });
    const stats = tune(setup);
    const values = [
      (stats.maxSpeed - 21) / 12,
      (stats.acceleration - 7) / 12,
      (stats.turnRate - 1.16) / 0.95,
      stats.mass / 162,
    ];
    el.querySelectorAll<HTMLElement>(".g-stats b").forEach(
      (b, i) => (b.style.width = (100 * values[i]).toFixed(1) + "%"),
    );
    const id = setup.driver * chassis.length + setup.kart;
    if (id !== currentId || !model) {
      if (model) disposeRacer(model);
      currentId = id;
      model = createRacer(kit, undefined, setup.driver, setup.kart);
      stand.add(model);
      angle = -0.79;
      hold = 1;
    }
    equipRacer(model, loadInventory().equippedCosmetic);
  }
  el.addEventListener("click", (ev) => {
    const button = (ev.target as Element).closest("button");
    if (!button) return;
    const d = button.dataset;
    if (d.pagepick) {
      left.dataset.page = d.pagepick;
      pageBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pagepick === d.pagepick)));
      return;
    }
    if ("exit" in d) return back();
    if ("launch" in d) return start({ ...setup });
    if (d.driver) setup.driver = +d.driver;
    if (d.kart) setup.kart = +d.kart;
    if (d.track) setup.track = d.track;
    if (d.mode) setup.mode = d.mode;
    update();
  });
  let hub: ReturnType<typeof tab13> | undefined;
  const talk = el.querySelector<HTMLElement>(".g-talk")!;
  const spin = el.querySelector<HTMLElement>(".g-spin")!;
  window.addEventListener("keydown", (e) => {
    if (!e.repeat && e.code === "KeyH" && el.classList.contains("is-active")) hub?.tap();
  });
  spin.onpointerdown = (e) => {
    hub?.touch(e.clientX, e.clientY, lens);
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
    hold -= dt;
    if (hold <= 0 && !reduced) angle += dt * 0.4;
    stand.rotation.y = angle;
    animateRacer(model!, dt, 0, 0, 0, 0, false);
    const box = spin.getBoundingClientRect(),
      w = innerWidth,
      h = innerHeight;
    const dist = Math.max((5.2 * h) / box.height, ((w < h ? 7.48 : 6.2) * h) / box.width);
    lens.position.set(-0.52, 0.73 + dist * 0.225, -dist);
    lens.lookAt(-0.52, 0.73, 0);
    lens.setViewOffset(w, h, (w - box.width) / 2 - box.x, (h - box.height) / 2 - box.y, w, h);
    renderer.render(stage, lens);
  }
  function release() {
    if (model) disposeRacer(model);
    releaseGraph(stage, kit.userData.racerAtlas);
    stand.clear();
    for (const n of stage.children.slice())
      if (n !== stand && !(n instanceof THREE.Light)) n.removeFromParent();
    model = undefined;
    currentId = -1;
    hub = undefined;
    stand.position.set(0, 0, 0);
  }
  return { el, update, render, release };
}
