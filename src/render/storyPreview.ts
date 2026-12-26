import * as T from "three";
import { paintFor, type Part } from "../game/campaign/workshop";
import { releaseGraph } from "./dispose";
import { animateRacer, createRacer, disposeRacer, equipRacer } from "./karts";
import { mergeItem } from "./racerBatch";
import { renderRatio } from "./quality";
import {
  buildStoryGear, loadStoryModels, storyInk, storyPart, type Model, type StoryGear,
} from "./storyGear";

type Preview = "cassette" | "box" | "badge" | "kart" | Part;
interface Options extends StoryGear {
  progress?: number;
  opened?: boolean;
  driver?: number;
  paint?: string | number;
  kit?: T.Group;
}

// The circuit renderer pauses behind the opaque story deck. Give the transparent
// inset one small drawing buffer, reusing it across tab changes. The racer's
// decoded GLBs and atlas come from the already loaded game.
function studio() {
  const gl = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  const canvas = gl.domElement;
  canvas.style.cssText = "width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y";
  canvas.setAttribute("aria-hidden", "true");
  return { gl, source: loadStoryModels(), expiry: 0, atlas: undefined as T.Texture | undefined };
}
let idle: ReturnType<typeof studio> | undefined;

function pose(source: T.Group, item: Preview, o: Options, context: ReturnType<typeof studio>) {
  const scene = new T.Scene();
  const light = new T.DirectionalLight();
  light.position.set(2, 3, 5);
  const root = new T.Group();
  root.rotation.order = "ZXY";
  scene.add(root, light);
  const material = storyInk();
  const paint = typeof o.paint === "string" ? paintFor(o.paint) : undefined;
  const tint = o.color ?? (paint ? parseInt(paint.inks[0].slice(1), 16) : undefined);

  function draw(part: T.Group) {
    const mesh = new T.Mesh(mergeItem(part), material);
    mesh.name = part.name;
    root.add(mesh);
    return mesh;
  }
  function hinged(name: Model) {
    const part = storyPart(source, name);
    const at = part.position.clone();
    part.position.setScalar(0);
    const mesh = draw(part);
    mesh.position.copy(at);
    return mesh;
  }
  function emblem(crown: boolean) {
    const group = storyPart(source, "Badge13", tint);
    if (crown) group.add(storyPart(source, "BentCrown"));
    return draw(group);
  }

  let width = 2.81, height = 2.18, angle = 0.27;
  let update: (t: number, dt: number, reduced: boolean) => void = () => {};
  let racer: T.Group | undefined;
  if (item === "cassette") {
    const deck = storyPart(source, "Deck");
    for (let i = 0; i < Math.min(9, o.progress ?? 0); i++) {
      const stamp = storyPart(source, "Punch");
      stamp.position.set((i - 4) * 0.14 + (Math.floor(i / 3) - 1) * 0.072, -0.54, 0.264);
      deck.add(stamp);
    }
    draw(deck);
    const left = hinged("Spool");
    const right = left.clone();
    root.add(right);
    left.position.set(-0.482, 0.017, 0.313);
    right.position.set(0.482, 0.017, 0.313);
    root.position.y = -0.1;
    root.rotation.x = 0.17;
    root.rotation.z = 0.09;
    update = t => {
      left.rotation.z = -(o.progress ?? 0) * 0.36 - t * 1.13;
      right.rotation.z = left.rotation.z + 0.35;
    };
  } else if (item === "box") {
    draw(storyPart(source, "Tray"));
    const lid = hinged("Lid");
    const prize = o.opened ? emblem(false) : null;
    angle = -0.31;
    width = 2.2;
    height = o.opened ? 2.22 : 1.86;
    update = (t, _, reduced) => {
      const open = prize ? (reduced ? 1 : T.MathUtils.smoothstep(t, 0.04, 0.53)) : 0;
      lid.rotation.x = -1.92 * open;
      root.rotation.x = 0.86 - 0.52 * open;
      root.position.y = -0.062 - 0.363 * open;
      if (prize) {
        const lift = reduced ? 1 : T.MathUtils.smoothstep(t, 0.28, 0.76);
        prize.visible = lift > 0;
        prize.scale.setScalar(lift * 1.04);
        prize.position.set(0, 0.13 + lift * 0.54, 0.21);
        prize.rotation.set(-0.23, (1 - lift) * Math.PI + 0.1, 0.08);
      }
    };
  } else if (item === "badge") {
    emblem(true);
    width = 1.74;
    height = 1.54;
    root.position.y = -0.169;
    root.rotation.z = 0.12;
  } else {
    const part = item === "motor" ? "Motor" : item === "patch" ? "Patch" : "Spring";
    if (o.kit && o.kart !== undefined) {
      // Three binds a renderer-specific dispose listener to each uploaded
      // texture. Share the compressed pixels, not the main renderer's handle,
      // or the global atlas retains each closed preview canvas.
      context.atlas ??= (o.kit.userData.racerAtlas as T.Texture).clone();
      racer = createRacer(o.kit, undefined, o.driver ?? 0, o.kart, context.atlas);
      const solid = typeof o.paint === "number" ? "#" + o.paint.toString(16).padStart(6, "0") : undefined;
      equipRacer(racer, typeof o.paint === "string" ? o.paint : null,
        solid ? [solid, solid, "#fffedb"] : paint?.inks);
      if (o.motor || o.spring || o.patch || o.champion || item !== "kart") {
        const gear = { ...o, color: tint };
        if (item !== "kart") gear[item] = Math.max(1, gear[item] ?? 0);
        root.add(buildStoryGear(source, gear));
      }
      root.add(racer);
      root.position.y = -0.94;
      root.rotation.x = 0.24;
      angle = item === "kart" ? -2.42 : -1.89;
      width = 3.65;
      height = 2.76;
      update = (_, dt) => animateRacer(racer!, dt, 0, 0, 0, 0, false);
      if (item !== "kart") {
        // A magnified sample clears the driver and shows the pen clip, grit
        // marks or watch winding even on a short landscape viewport.
        const cutaway = draw(storyPart(source, part));
        scene.add(cutaway);
        cutaway.position.set(1.15, 0.76, 1.92);
        cutaway.scale.setScalar(item === "spring" ? 2.32 : 1.87);
        cutaway.rotation.set(0.34, item === "motor" ? -1.07 : -0.26, 0.13, "ZXY");
      }
    } else {
      if (item === "kart") throw new Error("No racer kit for the workshop");
      draw(storyPart(source, part));
      width = 0.582;
      height = 0.41;
      root.rotation.x = 0.38;
      root.rotation.z = 0.13;
      angle = item === "motor" ? -1.07 : -0.26;
    }
  }
  return {
    scene, width, height,
    tick(t: number, dt: number, reduced: boolean, turn: number) {
      root.rotation.y = angle + turn + (reduced ? 0 : 0.155 * Math.sin(t * 0.89));
      update(t, dt, reduced);
    },
    dispose() {
      if (racer) disposeRacer(racer);
      releaseGraph(scene);
    },
  };
}

/** One inset per page. Leave the caller's ink fallback in place on failure. */
export function mountStoryPreview(host: HTMLElement, item: Preview, options: Options = {}) {
  let active: ReturnType<typeof studio>;
  try {
    active = idle ?? studio();
  } catch (error) {
    console.warn("Workshop WebGL unavailable", error);
    return () => {};
  }
  idle = undefined;
  clearTimeout(active.expiry);
  const { gl } = active;
  const canvas = gl.domElement;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  camera.position.z = 6;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let view: ReturnType<typeof pose> | undefined;
  let ended = false, lost = false, last = 0, elapsed = 0, frame = 0;
  let pointer = -1, initial = 0, turn = 0;

  function render(now: number) {
    frame = 0;
    if (!view || ended || lost || !host.clientWidth || !host.clientHeight) return;
    const dt = last ? Math.min(0.066, (now - last) / 1000) : 0;
    last = now;
    if (!motion.matches) elapsed += dt;
    view.tick(elapsed, motion.matches ? 0 : dt, motion.matches, turn);
    gl.render(view.scene, camera);
    host.dataset.ready = "true";
    if (!motion.matches) frame = requestAnimationFrame(render);
  }
  function redraw() {
    if (!frame && !ended && !lost) frame = requestAnimationFrame(render);
  }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!view || !w || !h || lost) return;
    const size = 0.5 * Math.max(view.height, view.width * h / w);
    camera.top = size;
    camera.bottom = -size;
    camera.right = size * w / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    const dpr = renderRatio(devicePixelRatio, matchMedia("(pointer: coarse)").matches, "high", 1);
    gl.setDrawingBufferSize(w, h, Math.min(dpr, 900 / Math.max(w, h)));
    redraw();
  }
  const observer = new ResizeObserver(resize);
  const lifecycle = new AbortController();
  const listen = { signal: lifecycle.signal };
  canvas.addEventListener("pointerdown", e => {
    pointer = e.pointerId;
    initial = e.clientX - turn * 86;
    canvas.setPointerCapture(pointer);
  }, listen);
  canvas.addEventListener("pointermove", e => {
    if (e.pointerId !== pointer) return;
    turn = (e.clientX - initial) / 86;
    redraw();
  }, listen);
  canvas.addEventListener("lostpointercapture", () => { pointer = -1; }, listen);
  canvas.addEventListener("webglcontextlost", () => {
    lost = true;
    delete host.dataset.ready;
  }, listen);
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    resize();
  }, listen);
  motion.addEventListener("change", redraw, listen);
  active.source.then(source => {
    if (ended) return;
    view = pose(source, item, options, active);
    host.appendChild(canvas);
    observer.observe(host);
    resize();
  }).catch(error => {
    if (!ended) console.warn("Workshop preview unavailable", error);
  });
  return () => {
    if (ended) return;
    ended = true;
    delete host.dataset.ready;
    lifecycle.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    canvas.remove();
    view?.dispose();
    gl.renderLists.dispose();
    idle = active;
    active.expiry = window.setTimeout(() => {
      if (idle === active) idle = undefined;
      active.atlas?.dispose();
      gl.dispose();
      gl.forceContextLoss();
    }, 150);
  };
}
