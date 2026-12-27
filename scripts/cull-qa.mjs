// Looks for holes left by street culling. Drives each circuit, freezes a frame
// and draws it twice: once as the game does, once with every street forced on.
// Any pixel that differs is geometry the culling dropped while it was in view.
// The second draw also undoes the front to back order and the skipping of faded
// glass, neither of which may change the picture.
//   npm run build && npm run preview, then: node scripts/cull-qa.mjs tokyo metro
import { openRace } from "./pump.mjs";
const all = ["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt", "maki"];
const tracks = process.argv.length > 2 ? process.argv.slice(2) : all;
const stops = Number(process.env.STOPS ?? 9);
let bad = 0;
async function check(track) {
  const { browser, page, errors } = await openRace({
    track, viewport: { width: 480, height: 270 }, skipDraws: true, observe: true,
    seed: Number(process.env.SEED ?? 1),
  });
  const out = await page.evaluate(async (stops) => {
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    key("keydown", "KeyW");
    const scene = window.__three.find((x) => x.isScene && x.getObjectByName("Girders")) ??
      window.__three.filter((x) => x.isScene).sort((a, b) => b.children.length - a.children.length)[0];
    const streets = [];
    const sorted = [], glass = [];
    scene.traverse((m) => {
      if (m.isMesh && m.userData.layer !== undefined) sorted.push([m, m.userData.layer]);
      if (m.userData.fade) glass.push(m);
    });
    scene.traverse((m) => { if (m.isMesh && Array.isArray(m.material) && m.geometry.groups.length) streets.push(m.geometry); });
    const cull = scene.onBeforeRender;
    let full = false;
    scene.onBeforeRender = function (...a) {
      // Streets past the end of the fog are skipped on purpose. Lift that limit
      // in both draws and judge only what the view test does.
      const far = scene.fog?.far;
      if (window.__rasterize && far) scene.fog.far = 1e5;
      cull.apply(this, a);
      if (far) scene.fog.far = far;
      if (full) for (const m of glass) m.visible = true;
      if (full) for (const g of streets) g.groups = [{ start: 0, count: g.index.count, materialIndex: 0 }];
    };
    const canvas = document.querySelector("canvas"), copy = document.createElement("canvas");
    copy.width = canvas.width; copy.height = canvas.height;
    const ctx = copy.getContext("2d", { willReadFrequently: true });
    // The same instant both times, including the water that reads the clock.
    const grab = (all) => {
      full = all;
      for (const [m, order] of sorted) {
        // The city's culling refines the order by distance if there is a layer.
        m.userData.layer = all ? undefined : order;
        m.renderOrder = !all ? order : m.material.depthWrite === false ? -10 : 0;
      }
      window.__rasterize = true;
      window.__pump(0);
      window.__rasterize = false;
      full = false;
      ctx.drawImage(canvas, 0, 0);
      return ctx.getImageData(0, 0, copy.width, copy.height).data;
    };
    const clock = performance.now.bind(performance);
    const rows = [];
    let s = window.antcartsDebug();
    const lap = s.lapLength ?? 1400;
    let next = 20;
    for (let i = 0; i < 60 * 90 && rows.length < stops; i++) {
      window.__pump(1000 / 60);
      s = window.antcartsDebug();
      key(s.lateral > 0.7 ? "keydown" : "keyup", "KeyA");
      key(s.lateral < -0.7 ? "keydown" : "keyup", "KeyD");
      if (i % 200 === 0) await new Promise((r) => setTimeout(r));
      if (s.distance < next) continue;
      next += lap / stops;
      const at = clock();
      performance.now = () => at;
      grab(false);
      const control = grab(false), a = grab(false), b = grab(true);
      delete performance.now;
      let holes = 0, noise = 0, lit = 0;
      for (let p = 0; p < a.length; p += 4) {
        const apart = (x, y) => Math.abs(x[p] - y[p]) + Math.abs(x[p + 1] - y[p + 1]) + Math.abs(x[p + 2] - y[p + 2]) > 24;
        // Bubbles and sparks may still move between two draws of one instant.
        if (apart(a, b) && !apart(a, control)) holes++;
        if (apart(a, control)) noise++;
        if (a[p] + a[p + 1] + a[p + 2] > 60) lit++;
      }
      rows.push({ d: Math.round(s.distance), on: s.surface, holes, noise, lit: +(lit / (a.length / 4)).toFixed(2) });
    }
    return { streets: streets.length, sorted: sorted.length, rows };
  }, stops);
  await browser.close();
  const real = errors.filter((e) => !/ReadPixels|KHR_parallel/.test(e));
  const holes = Math.max(0, ...out.rows.map((r) => r.holes));
  // Distant faces that share a plane may swap: a few dozen specks at most.
  if (holes > 130 || real.length || out.rows.length < stops || !out.streets || !out.sorted) bad++;
  console.log(track.padEnd(6), `${out.streets} batches, worst difference ${holes} of 129600 px`,
    out.rows.map((r) => `${r.d}m ${r.on} ${r.holes}${r.noise ? ` (noise ${r.noise})` : ""}`).join(" | "), real.length ? "ERRORS " + real.join(" / ") : "");
}
const queue = [...tracks];
await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) await check(queue.shift()); }));
if (bad) process.exitCode = 1;
