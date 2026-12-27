// Ranks a frame's draws by the time each takes with a forced sync after it.
// In software that is roughly pixels times shader length, so only the shares
// mean anything. Use it to find what fills the screen, never as "ms on a GPU".
// The last column draws the finished world over itself: what a draw no longer
// costs the second time was spent on pixels that something else then covered.
//   TRACK=tokyo AT=60,300,560 node scripts/draw-cost.mjs
import { openRace } from "./pump.mjs";
const track = process.env.TRACK ?? "tokyo";
const at = (process.env.AT ?? "60,300,560").split(",").map(Number);
const { browser, page } = await openRace({
  track, viewport: { width: 1920, height: 1080 }, skipDraws: true, observe: true, preset: process.env.PRESET ?? "high",
});
const rows = await page.evaluate(async (at) => {
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  const renderer = window.__three.filter((x) => x.isWebGLRenderer || x.renderBufferDirect).at(-1);
  const gl = renderer.getContext(), px = new Uint8Array(4), sum = new Map();
  let timing = false, again = false;
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const draw = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    if (!timing) return draw.call(this, camera, scene, geometry, material, object, group);
    sync();
    const t = performance.now();
    draw.call(this, camera, scene, geometry, material, object, group);
    sync();
    const ms = performance.now() - t, target = renderer.getRenderTarget();
    const pass = !target ? "screen" : material.isMeshDepthMaterial || camera.isOrthographicCamera && target.depthBuffer ? "shadow" : target.width < 1920 ? "glow" : "world";
    let name = object.name, p = object;
    while (!name && p.parent) { p = p.parent; name = p.name && p.name + "/"; }
    const k = `${pass} ${name || object.type} [${material.name || material.type}]${material.transparent ? " blend" : ""}${object.isInstancedMesh ? " x" + object.count : ""}`;
    const s = sum.get(k) ?? { ms: 0, n: 0, seen: 0 };
    if (again) s.seen += ms;
    else { s.ms += ms; s.n++; }
    sum.set(k, s);
  };
  key("keydown", "KeyW");
  let stop = 0, total = 0;
  for (let i = 0; i < 60 * 120 && stop < at.length; i++) {
    window.__pump(1000 / 60);
    const s = window.antcartsDebug();
    key(s.lateral > 0.7 ? "keydown" : "keyup", "KeyA");
    key(s.lateral < -0.7 ? "keydown" : "keyup", "KeyD");
    if (i % 200 === 0) await new Promise((r) => setTimeout(r));
    if (s.distance < at[stop]) continue;
    stop++;
    window.__rasterize = true;
    window.__pump(0);
    timing = true;
    for (let k = 0; k < 3; k++) {
      window.__pump(0);
      // A clear between the two would bring the hidden pixels back.
      const clear = gl.clear;
      gl.clear = () => {};
      again = true;
      window.__pump(0);
      again = false;
      gl.clear = clear;
    }
    timing = false;
    window.__rasterize = false;
  }
  for (const s of sum.values()) { s.ms /= 3 * stop; s.seen /= 3 * stop; s.n /= 3 * stop; total += s.ms; }
  return { total, rows: [...sum].map(([k, s]) => ({ k, ...s })).sort((a, b) => b.ms - a.ms) };
}, at);
const passes = {};
for (const r of rows.rows) passes[r.k.split(" ")[0]] = (passes[r.k.split(" ")[0]] ?? 0) + r.ms;
const world = rows.rows.filter((r) => r.k.startsWith("world") && !r.k.includes(" blend"));
const hidden = world.reduce((a, r) => a + Math.max(0, r.ms - r.seen), 0);
console.log(track, "software ms", rows.total.toFixed(0), Object.entries(passes).map(([k, v]) => `${k} ${((100 * v) / rows.total).toFixed(0)}%`).join(", "), `| hidden ${((100 * hidden) / rows.total).toFixed(0)}%`);
for (const r of rows.rows.slice(0, Number(process.env.TOP ?? 14))) console.log(`  ${((100 * r.ms) / rows.total).toFixed(1).padStart(5)}%  ${r.ms.toFixed(1).padStart(6)}  ${r.n.toFixed(1).padStart(4)}x  ${(r.k.startsWith("world") && !r.k.includes(" blend") ? "hidden " + Math.max(0, r.ms - r.seen).toFixed(1) : "").padEnd(12)}  ${r.k}`);
await browser.close();
