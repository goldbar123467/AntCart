import * as T from "three";
import { chassisIds, loadLoadout } from "../../game/kartParts";
import { loadInventory } from "../../game/economy/inventory";
import { chassis as karts } from "../../game/simulation/roster";
import {
  cleanName, deleteDesign, deletePicture, inventName, listDesigns, listPictures, loadDesign, MOST_DESIGNS, newId, PICTURE_TYPES,
  saveDesign, savePicture, troubleOf, wearDesignId, wornDesign, type Design, type Picture,
} from "../../game/economy/designs";
import { animateRacer, createRacer, disposeRacer, equipRacer } from "../../render/karts";
import { hideMarks, skinOf, sprayRacer, type Mark } from "../../render/racerBatch";
import {
  blobOf, cast, covered, cutPieces, drip, freshPaint, layPieces, piecesOn, SheetTexture, sheetSize, Sight, SprayPaint,
  type Art, type Brush, type Hit, type Lay, type Rgb, type Vec,
} from "../../render/sprayPaint";
import { artCanvas, hasFront, houseArt, houseStickers, pictureArt, takePicture } from "../../render/stickerArt";
import { smoothStage } from "../../render/smoothStage";
import { closeSound, hiss, hush, rattle, slap } from "./spraySound";
import "./sprayRoom.css";

// The spray room. The kart stands on old newspaper and takes paint wherever you
// point: cans, stickers and pictures of your own. All the painting itself is in
// render/sprayPaint.ts, this is the room round it.

export interface SprayRoomOptions {
  kit: T.Group;
  /** The game's own renderer. It is borrowed until the room closes. */
  renderer: T.WebGLRenderer;
  driver: number;
  kart: number;
  onClose?(): void;
}
export interface SprayRoom {
  readonly open: boolean;
  /** Close at once, without asking. */
  close(): void;
  /** Where a point of the kart is on the page. scripts/spray-qa.mjs aims with it. */
  spot(p: Vec): [number, number];
}

type Tool = "spray" | "fill" | "sticker" | "pick" | "thinner" | "turn";
const icon = (body: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;
const tools: Record<Tool, { name: string; key: string; tip: string; icon: string }> = {
  spray: { name: "Spray", key: "B", tip: "Point at the kart and spray. Stay too long and it runs.", icon: icon('<path d="M9 13h12v17H9Z"/><path d="M11 7h8v4h-8Zm2-4h4v3h-4Z"/><path d="M22 3h3v3h-3Zm5-1h3v3h-3Zm-5 5h3v3h-3Zm5 0h3v3h-3Z" opacity=".65"/>') },
  fill: { name: "Fill", key: "F", tip: "Tap a panel to paint all of it.", icon: icon('<path d="m13 3 14 14-11 11L4 16 14 6Z"/><path d="M28 19q4 6 1 9t-5-1q-1-3 4-8Z" opacity=".7"/>') },
  sticker: { name: "Stickers", key: "S", tip: "Choose a sticker or a picture of your own.", icon: icon('<path fill-rule="evenodd" d="M3 3h26v17l-9 9H3Zm13 4-2.6 5.6-6 .8 4.4 4.3-1 6 5.2-2.9 5.3 2.9-1.1-6 4.4-4.3-6-.8Z"/><path d="M21 21h8l-8 8Z" opacity=".6"/>') },
  pick: { name: "Pick", key: "I", tip: "Tap a colour on the kart to use it.", icon: icon('<path d="M20 3q5-3 8 1t0 8l-4 3-8-8Z"/><path d="m14 9 9 9-3 2-1-1L9 29H4v-5L14 13l-2-1Z" opacity=".8"/>') },
  thinner: { name: "Thinner", key: "E", tip: "Rubs the paint off again.", icon: icon('<path d="M18 4 29 15 17 27H9l-6-6Z"/><path d="M4 28h25v2H4Z" opacity=".6"/>') },
  turn: { name: "Turn", key: "T", tip: "Drag to walk round the kart.", icon: icon('<path d="M16 5a11 11 0 0 1 10.5 7.7L30 12l-4 8-7-5 3.5-1.1A7 7 0 0 0 10 12L6 9.5A11 11 0 0 1 16 5Z"/><path d="M16 27A11 11 0 0 1 5.5 19.3L2 20l4-8 7 5-3.5 1.1A7 7 0 0 0 22 20l4 2.5A11 11 0 0 1 16 27Z" opacity=".7"/>') },
};
// Whoever opens the room has to stop drawing with the renderer until onClose. The
// room itself only draws when something moved, which keeps a phone cool.

/** Names a child can shout across the room. */
const cans: [string, string][] = [
  ["#ff2e63", "Cherry"], ["#ff7a1a", "Traffic cone"], ["#ffc91f", "Yolk"], ["#c4f51d", "Wasabi"], ["#1fbf5c", "Matcha"], ["#1fe0ee", "Ramune"],
  ["#2f6bff", "Night bus"], ["#8a4dff", "Grape gum"], ["#ff8fd0", "Sakura"], ["#8a4b2a", "Soy sauce"], ["#fff6e2", "Rice"], ["#2a2150", "Midnight"],
];
const caps = [
  { id: "needle", name: "Needle cap", radius: 0.014 }, { id: "thin", name: "Thin cap", radius: 0.028 },
  { id: "wide", name: "Wide cap", radius: 0.055 }, { id: "fat", name: "Fat cap", radius: 0.105 },
];
/** Where to stand: turn and tilt in degrees. 0 looks at the tail. */
const views = [
  { name: "Left", turn: 270, tilt: 14 }, { name: "Right", turn: 90, tilt: 14 }, { name: "Nose", turn: 180, tilt: 24 },
  { name: "Tail", turn: 0, tilt: 20 }, { name: "Top", turn: 158, tilt: 64 },
];
const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const hexOf = (c: Rgb) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const safe = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function newspaper() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const pen = canvas.getContext("2d")!;
  let seed = 7;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  pen.fillStyle = "#33264f";
  pen.beginPath();
  pen.arc(512, 512, 508, 0, 7);
  pen.fill();
  for (let i = 0; i < 9; i++) {
    pen.save();
    const a = (i / 9) * 6.283;
    pen.translate(512 + Math.cos(a) * 235, 512 + Math.sin(a) * 235);
    pen.rotate(a + roll() - 0.5);
    pen.fillStyle = ["#c9bfd8", "#d8cfe2", "#bdb2d0"][i % 3];
    pen.fillRect(-150, -105, 300, 210);
    pen.fillStyle = "#8b7da8";
    pen.fillRect(-134, -90, 180, 18);
    for (let c = 0; c < 4; c++) for (let l = 0; l < 13; l++) if (c < 2 || l > 7) pen.fillRect(-134 + c * 69, -58 + l * 11.5, 40 + roll() * 20, 3);
    pen.fillStyle = "#a093bb";
    pen.fillRect(4, -60, 130, 74);
    pen.restore();
  }
  // Somebody was here before.
  for (let i = 0; i < 46; i++) {
    pen.fillStyle = cans[Math.floor(roll() * cans.length)][0];
    const a = roll() * 6.283, d = 250 + roll() * 215, r = 3 + roll() ** 3 * 24;
    pen.beginPath();
    pen.arc(512 + Math.cos(a) * d, 512 + Math.sin(a) * d, r, 0, 7);
    pen.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new T.Mesh(new T.PlaneGeometry(6, 6), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.008;
  return mesh;
}

let current: SprayRoom | undefined;

export function openSprayRoom({ kit, renderer, driver, kart, onClose }: SprayRoomOptions): SprayRoom {
  if (current?.open) return current;
  const chassis = chassisIds[kart];
  const wear = loadLoadout(kart);
  const phone = !!kit.userData.mobile || matchMedia("(pointer: coarse)").matches;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const before = document.activeElement as HTMLElement | null;

  // ---------------------------------------------------------------- the stage
  const scene = new T.Scene();
  scene.background = new T.Color("#1d1333");
  const lens = new T.PerspectiveCamera(30, 1, 0.1, 40);
  const sun = new T.DirectionalLight(0xffeedb, 2.2);
  const floor = newspaper();
  scene.add(sun, new T.HemisphereLight(0xfff2fa, 0x954dda, 0.9), floor);
  const racer = createRacer(kit, undefined, driver, kart, undefined, { ...wear, glow: null });
  equipRacer(racer, loadInventory().equippedCosmetic);
  animateRacer(racer, 1 / 60, 0, 0, 0, 0, false);
  scene.add(racer);
  const skin = skinOf(racer)!;
  const size = sheetSize(phone);
  let paint = new SprayPaint(skin, size);
  let sheet = new SheetTexture(paint);
  sprayRacer(racer, sheet.texture);
  const screen = smoothStage();
  // Shows how large the cap is, right on the panel.
  const ring = new T.Mesh(
    new T.RingGeometry(0.93, 1, 48),
    new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: T.DoubleSide, toneMapped: false }),
  );
  ring.renderOrder = 9;
  ring.visible = false;
  scene.add(ring);
  const bare = paint.empty;
  /** Frames that have to be drawn although nothing seems to move. */
  let again = 0;

  // ------------------------------------------------------------- what is chosen
  let tool: Tool = "spray", color = cans[0][0], cap = caps[2], dots = false, mirror = true, asSticker = true;
  let turn = T.MathUtils.degToRad(292), tilt = T.MathUtils.degToRad(17), near = 1;
  const goal = { turn, tilt, near };
  /** What steps aside for a picture. `aside` has the stroke that asked for it, so
   * that taking the picture back brings the number back. */
  let hides: Mark[] = [], aside: { step: number; before: Mark[]; after: Mark[] } | undefined;
  const marks: Mark[] = [...(wear.number !== null && skin.marks.number.length ? ["number" as const] : []), ...(wear.decal && skin.marks.decal.length ? ["decal" as const] : [])];
  function hide(next: Mark[]) {
    hides = next;
    hideMarks(racer, next);
    again = 2;
  }
  let design: Design | null = null, changed = false, busy = false;
  let pictures: Picture[] = [];
  let sticker: { art: Art; source: { house?: string; picture?: Picture }; lay: Lay; name: string } | undefined;

  // ------------------------------------------------------------------ the panel
  const el = document.createElement("section");
  el.className = "sr";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "Spray room");
  el.tabIndex = -1;
  el.innerHTML = `
  <header class="sr-top">
    <button class="sr-back" data-leave aria-label="Leave the spray room">‹</button>
    <h1>Spray room</h1>
    <div class="sr-steps"><button data-undo aria-label="Undo" title="Undo (Ctrl Z)">${icon('<path d="M13 5v6q15 0 16 16-5-8-16-8v6L2 15Z"/>')}</button>
    <button data-redo aria-label="Redo" title="Redo (Ctrl Y)">${icon('<path d="M19 5v6Q4 11 3 27q5-8 16-8v6l11-10Z"/>')}</button>
    <button data-wipe>Wipe</button></div>
    <button data-designs aria-expanded="false">Designs</button>
    <button class="sr-save" data-save></button>
  </header>
  <div class="sr-tools" role="radiogroup" aria-label="Tools">${(Object.keys(tools) as Tool[]).map((t) => `<button role="radio" data-tool="${t}" title="${tools[t].name} (${tools[t].key})">${tools[t].icon}<span>${tools[t].name}</span></button>`).join("")}</div>
  <div class="sr-stage" aria-label="The kart. Arrow keys turn it.">
    <p class="sr-tip" role="status" aria-live="polite"></p>
    <div class="sr-views" role="group" aria-label="Walk round the kart">${views.map((v, i) => `<button data-view="${i}">${v.name}</button>`).join("")}</div>
    <div class="sr-frame" hidden><i class="sr-knob" aria-hidden="true">${icon('<path d="M16 4a12 12 0 0 1 11 7l3-1-3 9-8-5 3.5-1A7.5 7.5 0 1 0 23 20l4 2A12 12 0 1 1 16 4Z"/>')}</i></div>
  </div>
  <div class="sr-shelf"></div>
  <aside class="sr-drawer" aria-label="Designs" hidden></aside>
  <div class="sr-ask" role="alertdialog" aria-modal="true" aria-labelledby="sr-ask" hidden><div><p id="sr-ask"></p><div></div></div></div>
  <input type="file" accept="${PICTURE_TYPES}" multiple hidden>`;
  document.body.append(el);
  const others = [...document.body.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c !== el && !c.inert && !c.contains(renderer.domElement));
  for (const other of others) other.inert = true;
  const $ = <E extends HTMLElement>(query: string) => el.querySelector<E>(query)!;
  const stage = $(".sr-stage"), shelf = $(".sr-shelf"), tip = $(".sr-tip"), drawer = $(".sr-drawer"), frame = $(".sr-frame"), knob = $(".sr-knob");
  const files = $<HTMLInputElement>("input[type=file]");

  let tipTimer = 0;
  function say(line: string, seconds = 5) {
    clearTimeout(tipTimer);
    tip.textContent = line;
    tip.classList.toggle("is-on", !!line);
    if (line && seconds < 100) tipTimer = window.setTimeout(() => say(""), seconds * 1000);
  }
  /** One question, in the middle of the room. Answers with the number of the button. */
  let answer: ((n: number) => void) | undefined;
  function ask(question: string, options: string[]): Promise<number> {
    const box = $(".sr-ask"), asker = document.activeElement as HTMLElement | null;
    box.querySelector("p")!.textContent = question;
    box.querySelector("div > div")!.innerHTML = options.map((o, i) => `<button data-answer="${i}">${safe(o)}</button>`).join("");
    box.hidden = false;
    box.querySelector<HTMLElement>(`[data-answer="${options.length - 1}"]`)!.focus();
    return new Promise((done) => {
      answer = (n) => {
        answer = undefined;
        box.hidden = true;
        asker?.focus();
        done(n);
      };
    });
  }

  function label() {
    for (const b of el.querySelectorAll<HTMLElement>("[data-tool]")) {
      const on = b.dataset.tool === tool;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    }
    $<HTMLButtonElement>("[data-undo]").disabled = !paint.canUndo;
    $<HTMLButtonElement>("[data-redo]").disabled = !paint.canRedo;
    const save = $<HTMLButtonElement>("[data-save]");
    save.disabled = busy || bare;
    save.innerHTML = busy ? "Drying…" : changed || !design ? "Save<span> &amp; wear</span>" : "Saved";
    save.classList.toggle("is-done", !changed && !!design);
    el.style.setProperty("--can", color);
    el.dataset.now = tool;
  }

  const toggle = (name: string, on: boolean, text: string) => `<button class="sr-switch" role="switch" data-${name} aria-checked="${on}"><i aria-hidden="true"></i>${text}</button>`;
  function canRow() {
    const free = !cans.some(([hex]) => hex === color);
    return `<div class="sr-cans" role="radiogroup" aria-label="Colour">${cans
      .map(([hex, name]) => `<button role="radio" aria-checked="${hex === color}" tabindex="${hex === color || (free && hex === cans[0][0]) ? 0 : -1}" data-color="${hex}" aria-label="${name}" title="${name}" style="--c:${hex}">${can}</button>`)
      .join("")}<label class="sr-mix${free ? " is-on" : ""}" title="Mix your own" style="--c:${free ? color : "#ffffff"}">${can}<input type="color" value="${color}" aria-label="Mix your own colour"></label></div>`;
  }
  const can = `<svg viewBox="0 0 34 60" aria-hidden="true"><path d="M13 1h8v7h-8Z" fill="#fff6e2"/><path d="M8 9h18l3 7H5Z" fill="var(--c)"/><path d="M4 17h26v41H4Z" fill="#e9e2f5"/><path d="M4 27h26v19H4Z" fill="var(--c)"/><path d="M24 17h6v41h-6Z" fill="#120b26" opacity=".2"/><path d="M8 20h3v35H8Z" fill="#fff" opacity=".55"/></svg>`;
  function dress() {
    let html = "";
    if (tool === "spray" || tool === "thinner")
      html = `${tool === "spray" ? canRow() : ""}<div class="sr-caps" role="radiogroup" aria-label="Cap">${caps
        .map((c) => `<button role="radio" data-cap="${c.id}" aria-checked="${c === cap}" tabindex="${c === cap ? 0 : -1}" aria-label="${c.name}" title="${c.name}"><i style="--r:${(6 + c.radius * 270).toFixed(0)}px"></i></button>`)
        .join("")}</div><div class="sr-switches">${toggle("dots", dots, "Dotty edge")}${toggle("mirror", mirror, "Both sides")}</div>`;
    else if (tool === "fill") html = `${canRow()}<div class="sr-switches">${toggle("mirror", mirror, "Both sides")}<button data-all>Whole kart</button></div>`;
    else if (tool === "pick" || tool === "turn") html = `<p class="sr-note">${tools[tool].tip}</p>`;
    else if (sticker)
      html = `<div class="sr-place"><strong>${safe(sticker.name)}</strong>
        <label>Size<input type="range" data-size min="0.06" max="1.4" step="0.01" value="${sticker.lay.width}"></label>
        <label>Turn<input type="range" data-turn min="-180" max="180" step="1" value="${Math.round(T.MathUtils.radToDeg(-sticker.lay.turn))}"></label></div>
        <div class="sr-switches">${sticker.source.picture ? toggle("cutout", asSticker, "Make it a sticker") : ""}${toggle("mirror", mirror, "Both sides")}${under.map((m) => toggle(`hide="${m}"`, hides.includes(m), `Hide ${m}`)).join("")}</div>
        <div class="sr-done"><button data-drop>Take it off</button><button class="is-go" data-stick>Stick it on</button></div>`;
    else
      html = `<div class="sr-album"><button class="sr-add" data-add>${icon('<path d="M13 3h6v10h10v6H19v10h-6V19H3v-6h10Z"/>')}<span>Add a picture</span></button>
        ${pictures.map((p) => `<span class="sr-photo"><button data-picture="${p.id}" aria-label="Stick on ${safe(p.name)}"></button><button data-toss="${p.id}" aria-label="Throw out ${safe(p.name)}">×</button></span>`).join("")}
        ${houseStickers.map((s) => `<button class="sr-house" data-house="${s.id}" aria-label="${safe(s.name)}" title="${safe(s.name)}"></button>`).join("")}</div>
        <div class="sr-foot"><p class="sr-private">Your pictures and designs stay on this device. Nobody else gets them.</p>${hides.map((m) => `<button data-show="${m}">Bring the ${m} back</button>`).join("")}</div>`;
    const had = shelf.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset : undefined;
    shelf.innerHTML = html;
    shelf.dataset.mode = tool === "sticker" ? (sticker ? "place" : "album") : tool;
    if (had) for (const [k, v] of Object.entries(had)) shelf.querySelector<HTMLElement>(`[data-${k}${v ? `="${CSS.escape(v)}"` : ""}]`)?.focus();
    if (tool === "sticker" && !sticker) void hangPictures();
    label();
  }
  const prints = new Map<string, HTMLCanvasElement>();
  const urls = new Map<string, string>();
  async function hangPictures() {
    for (const p of pictures) {
      const url = urls.get(p.id) ?? URL.createObjectURL(p.picture);
      urls.set(p.id, url);
      const button = shelf.querySelector<HTMLElement>(`[data-picture="${p.id}"]`);
      if (button) button.style.backgroundImage = `url(${url})`;
    }
    for (const button of shelf.querySelectorAll<HTMLElement>("[data-house]")) {
      const id = button.dataset.house!;
      const art = prints.get(id) ?? (await houseArt(id, [127, 98, 245], 1).catch(() => null));
      if (!open) return;
      const canvas = art && ("levels" in art ? artCanvas(art, 100) : art);
      if (canvas) prints.set(id, canvas), button.isConnected && button.append(canvas);
    }
  }

  // ----------------------------------------------------------------- the camera
  let open = true;
  const aim = new T.Vector3();
  let seen: Sight | undefined, seenFrom = "";
  function stand(dt: number) {
    const k = calm ? 1 : 1 - Math.exp(-14 * dt);
    const glide = (from: number, to: number) => (Math.abs(to - from) < 1e-4 ? to : from + (to - from) * k);
    turn = glide(turn, goal.turn);
    tilt = glide(tilt, goal.tilt);
    near = glide(near, goal.near);
    const box = stage.getBoundingClientRect(), all = renderer.domElement.getBoundingClientRect();
    const w = all.width || innerWidth, h = all.height || innerHeight;
    lens.aspect = w / h;
    const tan = Math.tan(T.MathUtils.degToRad(15));
    // The kart is about three metres long and two high. Fit it into the free part.
    const fit = Math.max((1.36 * h) / (tan * Math.max(80, box.height)), (1.62 * h) / (tan * Math.max(80, box.width)));
    aim.set(0, 0.86, 0);
    lens.setViewOffset(w, h, (w - box.width) / 2 - (box.x - all.x), (h - box.height) / 2 - (box.y - all.y), w, h);
    const reach = Math.max(1.9, fit * near);
    lens.position.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)).multiplyScalar(reach).add(aim);
    lens.lookAt(aim);
    lens.updateMatrixWorld();
    lens.matrixWorldInverse.copy(lens.matrixWorld).invert();
    sun.position.set(-4, 7, 5).applyAxisAngle(T.Object3D.DEFAULT_UP, turn);
  }
  const matrix = new T.Matrix4();
  function sight() {
    matrix.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse);
    const key = matrix.elements.map((v) => v.toFixed(4)).join();
    if (key !== seenFrom || !seen) (seen = new Sight(skin, matrix.elements, 720, lens.aspect)), (seenFrom = key);
    return seen;
  }
  const at = new T.Vector2(), finger = new T.Vector3();
  function hitAt(x: number, y: number): Hit | null {
    const all = renderer.domElement.getBoundingClientRect();
    at.set(((x - all.x) / all.width) * 2 - 1, 1 - ((y - all.y) / all.height) * 2);
    finger.set(at.x, at.y, 0.5).unproject(lens).sub(lens.position).normalize();
    return cast(skin, lens.position.toArray() as unknown as Vec, finger.toArray() as unknown as Vec);
  }
  function onScreen(p: Vec): [number, number] {
    const all = renderer.domElement.getBoundingClientRect();
    finger.set(...p).project(lens);
    return [all.x + ((finger.x + 1) / 2) * all.width, all.y + ((1 - finger.y) / 2) * all.height];
  }
  const pixelsPerMetre = (p: Vec) => {
    const all = renderer.domElement.getBoundingClientRect();
    return all.height / (2 * Math.tan(T.MathUtils.degToRad(15)) * lens.position.distanceTo(finger.set(...p)));
  };

  // --------------------------------------------------------------------- spraying
  const brush = (radius = cap.radius): Brush => ({ color: rgbOf(color), radius, dots, thinner: tool === "thinner" });
  let line: { x: number; y: number; travel: number; landed: boolean; rest: number; hit: Hit | null; view: Sight; used: Brush } | undefined;
  let drops: { drop: ReturnType<typeof drip>; used: Brush; speed: number }[] = [];
  function puff(hit: Hit | null) {
    if (!line || !hit) return;
    line.hit = hit;
    paint.puff(hit, line.used, line.view);
    if (mirror) paint.puff(hit, line.used, line.view, true);
    line.landed ||= hit.sprayable;
  }
  function startLine(x: number, y: number, hit: Hit) {
    settle();
    way = [];
    paint.begin();
    line = { x, y, travel: 0, landed: false, rest: 0, hit: null, view: sight(), used: brush() };
    puff(hit);
    if (tool === "spray") hiss(cap.radius);
  }
  // A quick hand asks for more puffs than a slow phone can paint in one frame. They
  // wait here and the line catches up.
  let way: { x: number; y: number }[] = [];
  function drain(budget = Infinity) {
    const start = performance.now();
    while (line && way.length && performance.now() - start < budget) {
      const next = way.shift()!;
      puff(hitAt(next.x, next.y));
    }
  }
  function drawLine(x: number, y: number) {
    if (!line) return;
    const from = line;
    const length = Math.hypot(x - from.x, y - from.y);
    const step = Math.max(1.5, (from.hit ? pixelsPerMetre(from.hit.at) : 200) * from.used.radius * 0.36);
    const n = Math.min(40, Math.max(1, Math.ceil(length / step)));
    for (let i = 1; i <= n; i++) way.push({ x: from.x + ((x - from.x) * i) / n, y: from.y + ((y - from.y) * i) / n });
    line.travel += length;
    if (length > 2) line.rest = 0;
    line.x = x;
    line.y = y;
  }
  /** Paint that stays in one place too long starts to run. */
  function run(hit: Hit, used: Brush) {
    const wide = Math.max(0.0055, used.radius * 0.15);
    const side = (Math.random() - 0.5) * used.radius * 1.3;
    const flat: Vec = [hit.normal[2], 0, -hit.normal[0]];
    const top = cast(skin, [hit.at[0] + flat[0] * side + hit.normal[0] * 0.05, hit.at[1] - used.radius * 0.5, hit.at[2] + flat[2] * side + hit.normal[2] * 0.05], [-hit.normal[0], -hit.normal[1], -hit.normal[2]]);
    if (!top?.sprayable || top.distance > 0.12) return;
    drops.push({ drop: drip(skin, top, used.radius * (0.9 + Math.random() * 1.9) + 0.03, wide), used: { ...used, dots: false, radius: wide }, speed: 0.12 + Math.random() * 0.1 });
  }
  function flow(dt: number) {
    drain(9);
    if (line?.hit && tool === "spray" && !line.used.dots) {
      line.rest += dt;
      if (line.rest > 0.62 && line.hit.sprayable && drops.length < 7) {
        run(line.hit, line.used);
        line.rest = 0.18;
      }
    }
    drops = drops.filter(({ drop, used, speed }) => {
      for (let left = speed * dt; left > 0; left -= 0.003) {
        const spot = drop.step(0.003);
        if (!spot) return false;
        paint.puff(spot, { ...used, radius: spot.radius }, null);
        if (mirror) paint.puff(spot, { ...used, radius: spot.radius }, null, true);
      }
      return true;
    });
    if (!line && !drops.length && running) settle();
  }
  let running = false;
  function endLine() {
    if (!line) return;
    drain();
    hush();
    if (!line.landed && !drops.length) say("Paint sticks to the painted panels. Tyres, metal and drivers stay clean.");
    line = undefined;
    running = true;
    if (!drops.length) settle();
  }
  /** Let every drop run out and close the stroke. */
  function settle() {
    for (let i = 0; i < 400 && drops.length; i++) flowOut();
    drops = [];
    running = false;
    if (paint.end()) soil();
  }
  function flowOut() {
    drops = drops.filter(({ drop, used }) => {
      const spot = drop.step(0.003);
      if (!spot) return false;
      paint.puff(spot, { ...used, radius: spot.radius }, null);
      if (mirror) paint.puff(spot, { ...used, radius: spot.radius }, null, true);
      return true;
    });
  }
  function soil() {
    // A new stroke instead of the picture that was taken back.
    if (aside && !paint.canRedo && hides !== aside.after) aside = undefined;
    changed = true;
    label();
  }
  function fillAt(hit: Hit) {
    if (!hit.sprayable) return say("That part keeps its own colour.");
    settle();
    paint.begin();
    paint.fill(hit.face, rgbOf(color));
    const twin = mirror ? paint.opposite(hit.face) : null;
    if (twin !== null) paint.fill(twin, rgbOf(color));
    if (paint.end()) soil();
    rattle(1);
  }

  // --------------------------------------------------------------------- stickers
  /** Marks that lie on the sticker in hand, and what was hidden before it came. */
  let under: Mark[] = [], held: Mark[] = [], redress = false;
  function pressSticker() {
    if (!sticker) return;
    const now = marks.filter((m) => covered(skin, sticker!.lay, m));
    if (now.join() !== under.join()) {
      // A number may cover our own prints. A picture of the player goes first.
      const mine = !!sticker.source.picture;
      hide([...hides.filter((m) => now.includes(m) || held.includes(m)), ...now.filter((m) => mine && !under.includes(m) && !hides.includes(m))]);
      under = now;
      if (hands.size) redress = true;
      else dress();
    }
    paint.restart();
    paint.press(sticker.lay);
    // On a lid the other one would lie on top of the first.
    if (mirror && (Math.abs(sticker.lay.at[0]) > sticker.lay.width * 0.55 || Math.abs(sticker.lay.normal[0]) > 0.7)) paint.press(sticker.lay, true);
  }
  /** Where a new picture goes: on the panel that shows it best from here. */
  function place(art: Art): Lay | null {
    const box = stage.getBoundingClientRect();
    const cx = box.x + box.width / 2, cy = box.y + box.height * 0.6, step = box.height * 0.06;
    const view = sight(), known = new Set<number>();
    let best: Lay | null = null, most = 0;
    for (let r = 0; r < 8; r++)
      for (let a = 0; a < Math.max(1, r * 6); a++) {
        const hit = hitAt(cx + Math.cos((a / (r * 6 || 1)) * 6.283) * r * step, cy + Math.sin((a / (r * 6 || 1)) * 6.283) * r * step);
        if (!hit?.sprayable || known.has(hit.face)) continue;
        for (const face of paint.panel(hit.face)) known.add(face);
        const lay = paint.centre(hit, art, upFor(hit.normal), view);
        const high = (lay.width * art.height) / art.width, k = pixelsPerMetre(lay.at);
        // How much of it can be seen: nine rays at the picture, as large as it looks.
        const away = lens.position.clone().sub(finger.set(...lay.at)).normalize();
        const flat = Math.abs(away.dot(finger.set(...lay.normal)));
        const [x, y] = onScreen(lay.at);
        let seen = 0;
        for (const i of [-0.3, 0, 0.3])
          for (const j of [-0.3, 0, 0.3]) {
            const next = hitAt(x + i * lay.width * k, y + j * high * k * flat);
            if (next?.sprayable && next.normal[0] * lay.normal[0] + next.normal[1] * lay.normal[1] + next.normal[2] * lay.normal[2] > 0.7) seen++;
          }
        if (!view.sees(...lay.at)) seen /= 3;
        const score = (seen / 9) ** 2 * Math.sqrt(lay.width * high) * k * flat * (1 - r * 0.05);
        if (score > most) (most = score), (best = lay);
      }
    return best;
  }
  const upFor = (normal: Vec): Vec => {
    // On a side, up is up. On a lid, up is away from whoever looks at it.
    if (Math.abs(normal[1]) < 0.75) return [0, 1, 0];
    const away = lens.getWorldDirection(finger);
    return [away.x, 0, away.z];
  };
  async function hold(source: { house?: string; picture?: Picture }, name: string) {
    settle();
    const art = source.house ? await houseArt(source.house, rgbOf(color)) : await pictureArt(source.picture!, asSticker);
    if (!open || !art) return;
    const spot = sticker ? null : place(art);
    if (!sticker && !spot) return say("Turn the kart until you see a panel first.");
    const old = sticker?.lay;
    paint.begin();
    sticker = {
      art, source, name,
      lay: old ? { ...old, art } : { ...spot!, forwards: !!source.house && hasFront(source.house) },
    };
    if (!old) held = hides;
    pressSticker();
    if (!old) say(hides.length > held.length ? `The ${hides.at(-1)} steps aside for it. Drag it about, the knob turns and sizes it.` : "Drag it about. The knob turns it and changes its size.", 6);
    dress();
  }
  function moveSticker(hit: Hit | null) {
    if (!sticker || !hit?.sprayable) return;
    sticker.lay.at = hit.at;
    sticker.lay.normal = hit.normal;
    sticker.lay.up = upFor(hit.normal);
    pressSticker();
  }
  function stick() {
    if (!sticker) return;
    sticker = undefined;
    under = [];
    if (paint.end()) {
      if (hides.join() !== held.join()) aside = { step: paint.steps, before: held, after: hides };
      soil();
    }
    slap();
    dress();
  }
  function dropSticker() {
    if (!sticker) return;
    sticker = undefined;
    under = [];
    hide(held);
    paint.cancel();
    dress();
  }
  function framePlace() {
    frame.hidden = !sticker;
    if (!sticker) return;
    const { lay, art } = sticker;
    const box = stage.getBoundingClientRect();
    const [x, y] = onScreen(lay.at);
    const k = pixelsPerMetre(lay.at);
    const w = Math.max(26, lay.width * k), h = Math.max(26, (lay.width * art.height * k) / art.width);
    frame.style.transform = `translate(${x - box.x}px,${y - box.y}px) rotate(${-lay.turn}rad)`;
    frame.style.width = w + "px";
    frame.style.height = h + "px";
    frame.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`;
  }
  async function bring(list: Iterable<File>) {
    let last: Picture | undefined;
    for (const file of [...list].slice(0, 8)) {
      try {
        const picture = await takePicture(file);
        if (!open) return;
        pictures.unshift(picture);
        last = picture;
        await savePicture(picture).catch((error) => say(troubleOf(error).message, 8));
      } catch (error) {
        say((error as Error).message, 8);
      }
    }
    if (!last || !open) return;
    choose("sticker");
    await hold({ picture: last }, last.name);
  }

  // ----------------------------------------------------------------------- hands
  const hands = new Map<number, { x: number; y: number }>();
  let doing: "paint" | "orbit" | "sticker" | "knob" | "pinch" | null = null;
  let since = 0, pinch = { d: 1, a: 0, x: 0, y: 0, near: 1, width: 1, turn: 0 };
  let space = false;
  function orbit(dx: number, dy: number) {
    goal.turn -= dx * 0.0085;
    goal.tilt = T.MathUtils.clamp(goal.tilt + dy * 0.0065, -0.08, 1.35);
    // A finger wants to feel the kart move with it.
    if (doing) (turn = goal.turn), (tilt = goal.tilt);
  }
  const spread = () => {
    const [a, b] = [...hands.values()];
    return { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  stage.addEventListener("pointerdown", (e) => {
    if ((e.target as Element).closest("button")) return;
    el.focus({ preventScroll: true });
    stage.setPointerCapture(e.pointerId);
    hands.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (hands.size === 2) {
      // The second finger came along to turn the kart. Whatever the first one
      // sprayed in the meantime was not meant.
      if (doing === "paint") {
        hush();
        const quick = performance.now() - since < 260 || (line?.travel ?? 0) < 14;
        line = undefined;
        if (quick) (drops = []), paint.cancel(), label();
        else settle();
      }
      doing = "pinch";
      pinch = { ...spread(), near: goal.near, width: sticker?.lay.width ?? 1, turn: sticker?.lay.turn ?? 0 };
      return;
    }
    if (hands.size > 2 || busy) return;
    since = performance.now();
    if ((e.target as Element).closest(".sr-knob")) return void (doing = "knob");
    const hit = e.button === 0 && !space && tool !== "turn" ? hitAt(e.clientX, e.clientY) : null;
    if (!hit) return void (doing = "orbit");
    if (tool === "sticker") {
      if (!sticker) return void (doing = "orbit");
      doing = "sticker";
      moveSticker(hit);
    } else if (tool === "fill") fillAt(hit);
    else if (tool === "pick") {
      const found = hit.sprayable ? paint.colorAt(hit) : null;
      if (found) {
        color = hexOf(found);
        choose("spray");
        rattle(3);
      } else say("There is only the kart's own colour here. Paint first, then pick.");
    } else {
      doing = "paint";
      startLine(e.clientX, e.clientY, hit);
    }
  });
  stage.addEventListener("pointermove", (e) => {
    const hand = hands.get(e.pointerId);
    if (!hand) {
      if (e.pointerType === "mouse") hover = { x: e.clientX, y: e.clientY };
      return;
    }
    const dx = e.clientX - hand.x, dy = e.clientY - hand.y;
    hand.x = e.clientX;
    hand.y = e.clientY;
    if (e.pointerType === "mouse") hover = { x: e.clientX, y: e.clientY };
    if (doing === "pinch" && hands.size === 2) {
      const now = spread();
      if (sticker) {
        sticker.lay.width = T.MathUtils.clamp((pinch.width * now.d) / pinch.d, 0.06, 1.4);
        sticker.lay.turn = pinch.turn - (now.a - pinch.a);
        fresh = true;
      } else {
        goal.near = near = T.MathUtils.clamp((pinch.near * pinch.d) / now.d, 0.34, 1.25);
        orbit(now.x - pinch.x, now.y - pinch.y);
      }
      pinch.x = now.x;
      pinch.y = now.y;
    } else if (doing === "orbit") orbit(dx, dy);
    else if (doing === "sticker") (stickerTo = { x: e.clientX, y: e.clientY }), (fresh = true);
    else if (doing === "knob" && sticker) {
      const [x, y] = onScreen(sticker.lay.at);
      const corner = Math.atan2(sticker.art.height, sticker.art.width);
      const reach = Math.hypot(e.clientX - x, e.clientY - y) / pixelsPerMetre(sticker.lay.at);
      sticker.lay.width = T.MathUtils.clamp(reach * 2 * Math.cos(corner), 0.06, 1.4);
      sticker.lay.turn = corner - Math.atan2(e.clientY - y, e.clientX - x);
      fresh = true;
    } else if (doing === "paint") {
      const steps = e.getCoalescedEvents?.() ?? [];
      for (const s of steps.length ? steps : [e]) drawLine(s.clientX, s.clientY);
    }
  });
  let fresh = false, stickerTo: { x: number; y: number } | undefined, hover: { x: number; y: number } | undefined;
  function lift(e: PointerEvent) {
    if (!hands.delete(e.pointerId)) return;
    if (doing === "paint") endLine();
    if ((doing === "knob" || doing === "pinch" || redress) && sticker) dress();
    redress = false;
    // The finger that stays after a pinch must not start to spray.
    doing = null;
  }
  stage.addEventListener("pointerup", lift);
  stage.addEventListener("pointercancel", lift);
  stage.addEventListener("lostpointercapture", lift);
  stage.addEventListener("pointerleave", () => (hover = undefined));
  stage.addEventListener("contextmenu", (e) => e.preventDefault());
  stage.addEventListener("wheel", (e) => {
    e.preventDefault();
    const k = Math.exp(Math.sign(e.deltaY) * 0.09);
    if (sticker) (sticker.lay.width = T.MathUtils.clamp(sticker.lay.width / k, 0.06, 1.4)), (fresh = true);
    else goal.near = T.MathUtils.clamp(goal.near * k, 0.34, 1.25);
  }, { passive: false });

  // --------------------------------------------------------------------- designs
  let shown: Design[] = [];
  const thumbs: string[] = [];
  async function showDesigns(on = drawer.hidden) {
    drawer.hidden = !on;
    $("[data-designs]").setAttribute("aria-expanded", String(on));
    for (const url of thumbs.splice(0)) URL.revokeObjectURL(url);
    if (!on) return;
    let worn: string | null = null;
    try {
      [shown, worn] = await Promise.all([listDesigns(chassis), wornDesign(chassis)]);
    } catch (error) {
      drawer.innerHTML = `<header><h2>Designs</h2><button data-designs aria-label="Close designs">×</button></header><p>${troubleOf(error).message}</p>`;
      return;
    }
    if (!open) return;
    drawer.innerHTML = `<header><h2>${safe(karts[kart].name)}</h2><button data-designs aria-label="Close designs">×</button></header>
      <label class="sr-name">Name<input maxlength="24" value="${safe(design?.name ?? "")}" placeholder="Not saved yet" autocomplete="off"></label>
      <button data-new>Start a new one</button>
      <ul><li class="${worn ? "" : "is-worn"}"><button data-wear=""><span class="sr-thumb is-bare"></span><b>Bare paint</b><small>${worn ? "Take the design off" : "Wearing it"}</small></button></li>
      ${shown.map((d) => `<li class="${d.id === worn ? "is-worn" : ""}"><button data-wear="${d.id}"><span class="sr-thumb"></span><b>${safe(d.name)}</b><small>${d.id === worn ? "Wearing it" : "Put it on"}</small></button><button data-delete="${d.id}" aria-label="Throw out ${safe(d.name)}">×</button></li>`).join("")}</ul>
      <p class="sr-private">Your pictures and designs stay on this device. Nobody else gets them.</p>`;
    for (const d of shown) {
      if (!d.thumb) continue;
      const url = URL.createObjectURL(d.thumb);
      thumbs.push(url);
      drawer.querySelector<HTMLElement>(`[data-wear="${d.id}"] .sr-thumb`)!.style.backgroundImage = `url(${url})`;
    }
    drawer.querySelector<HTMLElement>("[data-designs]")!.focus();
  }
  /** Bring a design into the room, or a bare kart. */
  async function unpack(next: Design | null) {
    dropSticker();
    settle();
    const pixels = next ? await layPieces(next, skin, piecesOn(kart, wear), size) : undefined;
    if (!open) return;
    const old = sheet;
    paint = new SprayPaint(skin, size, pixels);
    sheet = new SheetTexture(paint);
    sprayRacer(racer, sheet.texture);
    old.dispose();
    again = 3;
    design = next;
    changed = false;
    aside = undefined;
    hide((next?.hides ?? []).filter((m) => marks.includes(m)));
    dress();
  }
  async function portrait(): Promise<Blob | null> {
    const wide = 320, high = 200;
    const target = new T.WebGLRenderTarget(wide, high, { colorSpace: T.SRGBColorSpace, samples: 4 });
    const eye = new T.PerspectiveCamera(24, wide / high, 0.1, 30);
    const turn = T.MathUtils.degToRad(232);
    eye.position.set(Math.sin(turn) * 5.9, 2.5, Math.cos(turn) * 5.9);
    eye.lookAt(0, 0.72, 0);
    const old = sun.position.clone();
    sun.position.set(-4, 7, 5).applyAxisAngle(T.Object3D.DEFAULT_UP, turn);
    ring.visible = false;
    sheet.sync(renderer);
    const pixels = new Uint8Array(wide * high * 4), from = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(scene, eye);
    renderer.readRenderTargetPixels(target, 0, 0, wide, high, pixels);
    renderer.setRenderTarget(from);
    target.dispose();
    sun.position.copy(old);
    again = 3;
    const canvas = document.createElement("canvas");
    canvas.width = wide;
    canvas.height = high;
    const data = new ImageData(wide, high);
    for (let y = 0; y < high; y++) data.data.set(pixels.subarray((high - 1 - y) * wide * 4, (high - y) * wide * 4), y * wide * 4);
    canvas.getContext("2d")!.putImageData(data, 0, 0);
    return blobOf(canvas, "image/webp", 0.86).catch(() => null);
  }
  async function save(): Promise<boolean> {
    if (busy || bare) return false;
    stick();
    settle();
    busy = true;
    label();
    try {
      if (!design && (await listDesigns(chassis)).length >= MOST_DESIGNS) {
        say("The rack is full. Throw out a design first.", 8);
        return false;
      }
      const on = piecesOn(kart, wear);
      const pieces = { ...design?.pieces };
      // Parts that are not on the kart now keep the paint they had.
      for (const name of Object.values(on)) delete pieces[name];
      Object.assign(pieces, await cutPieces(paint, on));
      const typed = drawer.hidden ? undefined : drawer.querySelector<HTMLInputElement>(".sr-name input")?.value;
      const next: Design = {
        id: design?.id ?? newId(), chassis, name: cleanName(typed ?? design?.name ?? "", design?.name ?? inventName()),
        changed: Date.now(), size, pieces, thumb: await portrait(), hides,
      };
      await saveDesign(next);
      if (!open) return true;
      design = next;
      changed = false;
      freshPaint(kart);
      say(`${next.name} is dry. You are wearing it.`);
      if (!drawer.hidden) void showDesigns(true);
      return true;
    } catch (error) {
      say(troubleOf(error).message, 9);
      return false;
    } finally {
      busy = false;
      if (open) label();
    }
  }
  /** True when the paint in the room may go. */
  async function letGo(): Promise<boolean> {
    settle();
    if (sticker) stick();
    if (!changed) return true;
    const said = await ask("This paint is not saved yet.", ["Save it", "Throw it away", "Keep painting"]);
    return said === 0 ? save() : said === 1;
  }

  function choose(next: Tool) {
    if (tool === next) return;
    if (sticker && next !== "sticker" && next !== "turn") stick();
    settle();
    if (next === "spray") rattle(4);
    tool = next;
    dress();
    say(tools[next].tip, 4);
  }
  function stepBack(forward = false) {
    dropSticker();
    settle();
    if (!(forward ? paint.redo() : paint.undo())) return;
    if (aside) hide(paint.steps >= aside.step ? aside.after : aside.before);
    soil();
    if (tool === "sticker") dress();
  }
  el.addEventListener("click", async (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("button");
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.answer) return answer?.(+d.answer);
    if (d.tool) choose(d.tool as Tool);
    else if (d.view) {
      const v = views[+d.view];
      const by = T.MathUtils.degToRad(v.turn) - goal.turn;
      goal.turn += T.MathUtils.euclideanModulo(by + Math.PI, Math.PI * 2) - Math.PI;
      goal.tilt = T.MathUtils.degToRad(v.tilt);
    } else if (d.color) {
      color = d.color;
      rattle();
      dress();
    } else if (d.cap) {
      cap = caps.find((c) => c.id === d.cap)!;
      dress();
    } else if ("dots" in d) (dots = !dots), dress();
    else if ("mirror" in d) (mirror = !mirror), pressSticker(), dress();
    else if (d.hide) {
      const mark = d.hide as Mark;
      hide(hides.includes(mark) ? hides.filter((m) => m !== mark) : [...hides, mark]);
      dress();
    } else if (d.show) {
      hide(hides.filter((m) => m !== d.show));
      aside = undefined;
      soil();
      dress();
      shelf.querySelector<HTMLElement>("[data-add]")?.focus();
    } else if ("cutout" in d && sticker) (asSticker = !asSticker), await hold(sticker.source, sticker.name);
    else if ("all" in d) {
      settle();
      paint.begin();
      paint.flood(rgbOf(color));
      if (paint.end()) soil();
      rattle(2);
    } else if ("add" in d) files.click();
    else if (d.house) await hold({ house: d.house }, houseStickers.find((s) => s.id === d.house)!.name);
    else if (d.picture) {
      const picture = pictures.find((p) => p.id === d.picture);
      if (picture) await hold({ picture }, picture.name).catch(() => say("That picture seems to be broken. Please try another one."));
    } else if (d.toss) {
      const picture = pictures.find((p) => p.id === d.toss);
      if (!picture || (await ask(`Throw out ${picture.name}? Karts that wear it keep it.`, ["Throw it out", "Keep it"]))) return;
      pictures = pictures.filter((p) => p !== picture);
      await deletePicture(picture.id).catch((error) => say(troubleOf(error).message, 8));
      dress();
    } else if ("stick" in d) stick();
    else if ("drop" in d) dropSticker();
    else if ("undo" in d) stepBack();
    else if ("redo" in d) stepBack(true);
    else if ("wipe" in d) {
      if (await ask("Wipe all paint off the kart?", ["Wipe it", "Leave it"])) return;
      dropSticker();
      settle();
      paint.begin();
      paint.flood(null);
      if (paint.end()) soil();
    } else if ("save" in d) await save();
    else if ("designs" in d) {
      await showDesigns();
      if (drawer.hidden) $(".sr-top [data-designs]").focus();
    } else if ("new" in d) {
      if (!(await letGo())) return;
      await unpack(null);
      say("A fresh kart. Shake a can.");
      void showDesigns(false);
    } else if ("wear" in d) {
      if (!(await letGo())) return;
      try {
        await wearDesignId(chassis, d.wear || null);
        await unpack(d.wear ? await loadDesign(d.wear) : null);
        freshPaint(kart);
      } catch (error) {
        say(troubleOf(error).message, 8);
      }
      if (open && !drawer.hidden) await showDesigns(true);
    } else if (d.delete) {
      const gone = shown.find((s) => s.id === d.delete);
      if (!gone || (await ask(`Throw out ${gone.name}? It cannot come back.`, ["Throw it out", "Keep it"]))) return;
      try {
        await deleteDesign(gone);
        freshPaint(kart);
        // What is in the room stays there and can be saved as a new one.
        if (design?.id === gone.id) (design = null), (changed = true), label();
      } catch (error) {
        say(troubleOf(error).message, 8);
      }
      await showDesigns(true);
    } else if ("leave" in d) await leave();
  });
  el.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (input.type === "color") {
      color = input.value;
      label();
      input.parentElement!.style.setProperty("--c", color);
      input.parentElement!.classList.add("is-on");
      for (const b of shelf.querySelectorAll("[data-color]")) b.setAttribute("aria-checked", "false");
    } else if (sticker && "size" in input.dataset) (sticker.lay.width = +input.value), (fresh = true);
    else if (sticker && "turn" in input.dataset) (sticker.lay.turn = T.MathUtils.degToRad(-input.value)), (fresh = true);
  });
  el.addEventListener("change", async (e) => {
    const input = e.target as HTMLInputElement;
    if (input === files) {
      const list = [...(files.files ?? [])];
      files.value = "";
      await bring(list);
    } else if (input.closest(".sr-name") && design) {
      const name = cleanName(input.value, design.name);
      input.value = name;
      if (name === design.name) return;
      design.name = name;
      const kept = await loadDesign(design.id).catch(() => null);
      // Only the name. Fresh paint waits for the button.
      if (kept) await saveDesign({ ...kept, name }, false).catch((error) => say(troubleOf(error).message, 8));
      if (open && !drawer.hidden) await showDesigns(true);
    }
  });
  el.addEventListener("dragover", (e) => e.preventDefault());
  el.addEventListener("drop", (e) => {
    e.preventDefault();
    void bring(e.dataTransfer?.files ?? []);
  });
  function paste(e: ClipboardEvent) {
    const list = [...(e.clipboardData?.files ?? [])];
    if (!list.length) return;
    e.preventDefault();
    void bring(list);
  }
  document.addEventListener("paste", paste);

  async function leave() {
    if (answer) return;
    if (await letGo()) room.close();
  }
  // The game listens for keys on the window. Nothing pressed in here reaches it.
  el.addEventListener("keyup", (e) => {
    e.stopPropagation();
    if (e.code === "Space") space = false;
  });
  el.addEventListener("keydown", (e) => {
    e.stopPropagation();
    const target = e.target as HTMLElement;
    if (e.key === "Tab") {
      const root = answer ? $(".sr-ask") : el;
      const list = [...root.querySelectorAll<HTMLElement>("button:not(:disabled), input:not([type=file])")].filter((n) => n.tabIndex >= 0 && n.getClientRects().length);
      const first = list[0], last = list.at(-1);
      if (e.shiftKey && (target === first || !list.includes(target))) e.preventDefault(), last?.focus();
      else if (!e.shiftKey && target === last) e.preventDefault(), first?.focus();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (answer) answer(el.querySelectorAll("[data-answer]").length - 1);
      else if (sticker) dropSticker();
      else if (!drawer.hidden) void showDesigns(false), $(".sr-top [data-designs]").focus();
      else void leave();
      return;
    }
    if (answer) return;
    const typing = target instanceof HTMLInputElement;
    if ((e.ctrlKey || e.metaKey) && !typing) {
      const key = e.key.toLowerCase();
      if (key === "z" || key === "y") e.preventDefault(), stepBack(key === "y" || e.shiftKey);
      if (key === "s") e.preventDefault(), void save();
      return;
    }
    if (typing || e.altKey) return;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const arrow = arrows[e.key];
    const group = target.closest("[role=radiogroup]");
    if (arrow && group) {
      // Inside a row of choices the arrows walk along it, as everywhere else.
      e.preventDefault();
      const list = [...group.querySelectorAll<HTMLButtonElement>("[role=radio]")];
      const next = list[(list.indexOf(target as HTMLButtonElement) + arrow[0] + arrow[1] + list.length) % list.length];
      const same = next.dataset.tool ? `[data-tool="${next.dataset.tool}"]` : next.dataset.color ? `[data-color="${next.dataset.color}"]` : `[data-cap="${next.dataset.cap}"]`;
      next.click();
      el.querySelector<HTMLElement>(same)?.focus();
    } else if (arrow) {
      e.preventDefault();
      goal.turn += arrow[0] * 0.2;
      goal.tilt = T.MathUtils.clamp(goal.tilt - arrow[1] * 0.12, -0.08, 1.35);
    } else if (e.code === "Space" && target === el) e.preventDefault(), (space = true);
    else if (e.key === "+" || e.key === "=") goal.near = Math.max(0.34, goal.near * 0.88);
    else if (e.key === "-") goal.near = Math.min(1.25, goal.near / 0.88);
    else if (e.key === "[" || e.key === "]") {
      cap = caps[T.MathUtils.clamp(caps.indexOf(cap) + (e.key === "]" ? 1 : -1), 0, caps.length - 1)];
      dress();
    } else if (e.key.toLowerCase() === "m") (mirror = !mirror), pressSticker(), dress();
    else {
      const found = (Object.keys(tools) as Tool[]).find((t) => tools[t].key === e.key.toUpperCase());
      if (found) choose(found);
    }
  });

  // -------------------------------------------------------------------- every frame
  let last = performance.now(), frameId = 0, picture = "";
  function tick(now: number) {
    if (!open) return;
    frameId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stand(dt);
    flow(dt);
    if (fresh) {
      fresh = false;
      if (stickerTo) moveSticker(hitAt(stickerTo.x, stickerTo.y));
      else pressSticker();
      stickerTo = undefined;
    }
    const over = hover && !busy && (tool === "spray" || tool === "thinner") && doing !== "orbit" && !space ? hitAt(hover.x, hover.y) : null;
    ring.visible = !!over;
    if (over) {
      ring.position.set(...over.at).addScaledVector(finger.set(...over.normal), 0.01);
      ring.lookAt(finger.set(...over.normal).add(ring.position));
      ring.scale.setScalar(cap.radius);
      (ring.material as T.MeshBasicMaterial).opacity = over.sprayable ? 1 : 0.3;
    }
    stage.style.cursor = over ? "none" : tool === "sticker" ? "move" : tool === "spray" || tool === "thinner" ? "grab" : "crosshair";
    framePlace();
    ring.updateMatrixWorld();
    const view = [lens.matrixWorld.elements, lens.projectionMatrix.elements, ring.visible && [ring.matrixWorld.elements, over!.sprayable], renderer.domElement.width].join();
    if (sheet.sync(renderer) || view !== picture) {
      picture = view;
      again = 2;
    }
    if (again-- > 0) screen.render(renderer, scene, lens);
  }
  frameId = requestAnimationFrame(tick);

  const room: SprayRoom = {
    get open() {
      return open;
    },
    spot: onScreen,
    close() {
      if (!open) return;
      open = false;
      answer?.(-1);
      cancelAnimationFrame(frameId);
      clearTimeout(tipTimer);
      closeSound();
      document.removeEventListener("paste", paste);
      for (const url of [...thumbs, ...urls.values()]) URL.revokeObjectURL(url);
      disposeRacer(racer);
      sheet.dispose();
      screen.dispose();
      for (const mesh of [floor, ring]) {
        mesh.geometry.dispose();
        (mesh.material as T.MeshBasicMaterial).map?.dispose();
        (mesh.material as T.Material).dispose();
      }
      for (const other of others) other.inert = false;
      el.remove();
      current = undefined;
      before?.focus?.();
      onClose?.();
    },
  };
  current = room;

  dress();
  el.focus({ preventScroll: true });
  if (bare) say("The panels of this kart are not ready for paint yet.", 1000);
  else say(phone ? "Spray with one finger. Two fingers turn the kart." : "Point and spray. Drag beside the kart to walk round it.", 7);
  void (async () => {
    try {
      const [id, kept] = await Promise.all([wornDesign(chassis), listPictures()]);
      if (!open) return;
      pictures = kept;
      const found = id && !changed && !paint.canUndo ? await loadDesign(id) : null;
      if (found && open && !paint.canUndo && !line) await unpack(found);
    } catch (error) {
      if (open) say(troubleOf(error).message, 10);
    }
  })();
  return room;
}
