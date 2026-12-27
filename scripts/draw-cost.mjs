// Ranks a frame's draws by the time each takes with a forced sync after it.
// In software that is roughly pixels times shader length, so only the shares
// mean anything. Use it to find what fills the screen, never as "ms on a GPU".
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
  let timing = false;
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
    const s = sum.get(k) ?? { ms: 0, n: 0, tris: 0 };
    s.ms += ms; s.n++; sum.set(k, s);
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
    for (let k = 0; k < 3; k++) window.__pump(0);
    timing = false;
    window.__rasterize = false;
  }
  for (const s of sum.values()) { s.ms /= 3 * stop; s.n /= 3 * stop; total += s.ms; }
  return { total, rows: [...sum].map(([k, s]) => ({ k, ...s })).sort((a, b) => b.ms - a.ms) };
}, at);
const passes = {};
for (const r of rows.rows) passes[r.k.split(" ")[0]] = (passes[r.k.split(" ")[0]] ?? 0) + r.ms;
console.log(track, "software ms", rows.total.toFixed(0), Object.entries(passes).map(([k, v]) => `${k} ${((100 * v) / rows.total).toFixed(0)}%`).join(", "));
for (const r of rows.rows.slice(0, Number(process.env.TOP ?? 14))) console.log(`  ${((100 * r.ms) / rows.total).toFixed(1).padStart(5)}%  ${r.ms.toFixed(1).padStart(6)}  ${r.n.toFixed(1).padStart(4)}x  ${r.k}`);
await browser.close();
