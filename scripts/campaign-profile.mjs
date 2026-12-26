// Real time. No clock overrides, cache priming, arena shortcuts or frame limiting flags.
// Use after npm run build and npm run preview -- --port 4190.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:4190/";
const folder = "test-results/story-profile";
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ args: ["--enable-webgl", "--enable-gpu", "--use-angle=d3d11"] });
const report = { version: browser.version(), base, errors: [], profiles: [] };
async function measure(name, width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch });
  const cdp = await page.context().newCDPSession(page);
  page.on("pageerror", e => report.errors.push(e.message));
  page.on("console", m => { if (["error", "warning"].includes(m.type())) report.errors.push(m.text()); });
  const profile = { name, width, height, touch, cycles: [] };
  report.profiles.push(profile);
  const snap = label => page.screenshot({ path: folder + "/" + name + "-" + label + ".jpg", quality: 93 });
  const ready = async () => {
    await page.waitForSelector("#loading", { state: "detached" });
    return page.evaluate(() => {
      const { quality, resources } = window.antcartsDebug();
      const gl = document.querySelector("#app canvas").getContext("webgl2");
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        loadMs: performance.now(), quality, resources,
        gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        models: performance.getEntriesByType("resource").filter(e => e.name.includes("/assets/story/")).length,
      };
    });
  };
  async function sample(n) {
    return page.evaluate(async count => {
      const dt = [];
      let prev = 0, maxCalls = 0, maxTriangles = 0;
      await new Promise(done => {
        function tick(t) {
          if (prev) dt.push(t - prev);
          prev = t;
          const s = window.antcartsDebug();
          maxCalls = Math.max(maxCalls, s.calls);
          maxTriangles = Math.max(maxTriangles, s.triangles);
          if (dt.length < count) requestAnimationFrame(tick);
          else done();
        }
        requestAnimationFrame(tick);
      });
      dt.sort((a, b) => a - b);
      const { resources, phase, quality, speedMps, distance } = window.antcartsDebug();
      return {
        n: count, phase, speedMps, distance, quality, maxCalls, maxTriangles, resources,
        fps: count * 1000 / dt.reduce((a, b) => a + b), p95ms: dt[Math.ceil(0.95 * count) - 1],
      };
    }, n);
  }
  // Returning ElementHandles from waitForSelector roots the discarded canvases
  // in the browser automation session, contaminating the memory sample.
  const preview = () => page.waitForFunction(() => !!document.querySelector(".fm-preview [data-ready=true] canvas"));
  const act = key => page.locator(".frequency [data-do=" + key + "]").first().click();
  const enter = async () => { await page.click(".story-entry"); await preview(); };
  const memory = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    const { usedSize } = await cdp.send("Runtime.getHeapUsage");
    const { nodes, jsEventListeners } = await cdp.send("Memory.getDOMCounters");
    return { usedSize, nodes, jsEventListeners, canvases: await page.locator("canvas").count() };
  };
  await page.goto(base);
  profile.menu = await ready();
  assert.equal(profile.menu.models, 0, "No story GLB on ordinary startup");
  profile.idle = await sample(120);
  await snap("menu");
  profile.before = await memory();
  for (let i = 0; i < 5; i++) {
    await enter();
    if (!i) await snap("invitation");
    await act("parts");
    await preview();
    if (!i) {
      await snap("shop");
      profile.inset = await sample(120);
    }
    await act("home");
    await preview();
    await act("back");
    await page.waitForSelector("body[data-phase=menu]");
    await page.waitForTimeout(350);
    const after = await memory();
    assert.equal(after.canvases, profile.before.canvases);
    profile.cycles.push(after);
  }
  await enter();
  await act("race");
  await page.waitForURL("**/*story=*&start=1");
  profile.grid = await ready();
  await page.keyboard.down("KeyW");
  await page.waitForFunction(() => window.antcartsDebug().distance > 2);
  profile.driving = await sample(300);
  await snap("driving");
  await page.keyboard.up("KeyW");
  await page.close();
  console.log(name, profile.driving, profile.cycles);
}
try {
  await measure("desktop", 1365, 768, false);
  await measure("touch", 844, 390, true);
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(folder + "/measurements.json", JSON.stringify(report, null, 2));
  await browser.close();
}
