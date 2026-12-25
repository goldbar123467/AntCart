import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:4175/";
const args = [
  "--use-angle=d3d11",
  "--enable-webgl",
  "--enable-gpu",
  "--disable-frame-rate-limit",
  "--disable-gpu-vsync",
];
const browser = await chromium.launch({ args });
const viewport = { width: 1600, height: 900 };
const report = { args, viewport, browser: browser.version(), errors: [], runs: [] };
const dir = "test-results/surfaces/";
await mkdir(dir, { recursive: true });
try {
  for (const [track, driver, kart] of [
    ["tokyo", 3, 1],
    ["roof", 2, 2],
    ["metro", 1, 4],
  ]) {
    const page = await browser.newPage({ viewport });
    page.on("pageerror", (e) => report.errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) report.errors.push(r.url());
    });
    page.on("console", (m) => {
      if (["warning", "error"].includes(m.type())) report.errors.push(m.text());
    });
    await page.goto(base + "?track=" + track + "&driver=" + driver + "&kart=" + kart + "&start=1");
    await page.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
    await page.keyboard.down("w");
    const run = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const intervals = { road: [], air: [], water: [] };
          const gl = document.querySelector("canvas").getContext("webgl2");
          const ext = gl?.getExtension("WEBGL_debug_renderer_info");
          const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
          const ticks = [],
            outliers = [];
          let anchor = 0,
            minRollingFps = Infinity;
          let last,
            minimumDeck = 99,
            minCamera = 99,
            worst = 0,
            slowest;
          const stats = (arr) => {
            arr.sort((a, b) => a - b);
            const n = arr.length;
            const percentile = (p) => arr[Math.ceil(p * n) - 1];
            return {
              samples: n,
              fps: (1000 * n) / arr.reduce((a, b) => a + b, 0),
              p95ms: percentile(0.95),
              p99ms: percentile(0.99),
              p999ms: percentile(0.999),
              maxMs: percentile(1),
              overBudget: arr.filter((d) => d > 1000 / 60).length,
            };
          };
          function sample(t) {
            const s = window.antcartsDebug();
            if (s.simTime > 0) {
              minimumDeck = Math.min(minimumDeck, s.deckClearance);
              minCamera = Math.min(minCamera, s.camClearance);
              ticks.push(t);
              if (t - ticks[0] >= 1000) {
                while (ticks[anchor] <= t - 1000) anchor++;
                minRollingFps = Math.min(minRollingFps, ticks.length - anchor);
              }
              if (last != null) {
                const dt = t - last;
                if (dt > 1000 / 60) outliers.push({ d: s.routeMeters, dt, surface: s.surface });
                if (dt > worst) {
                  worst = dt;
                  slowest = { d: s.routeMeters, mode: s.surface, dt };
                }
                intervals[s.surface].push(dt);
              }
              last = t;
            }
            if (s.lap >= 1 || s.phase === "results" || s.simTime > 110) {
              resolve({
                gpu,
                lap: s.lap,
                seconds: s.simTime,
                flights: s.flights,
                landings: s.landings,
                clean: s.clean,
                dips: s.dips,
                exits: s.exits,
                minimumDeck,
                minCamera,
                slowest,
                minRollingFps,
                outliers,
                stats: Object.fromEntries(
                  Object.entries({ ...intervals, all: Object.values(intervals).flat() }).map(
                    ([mode, arr]) => [mode, stats(arr)],
                  ),
                ),
              });
            } else requestAnimationFrame(sample);
          }
          sample();
        }),
    );
    report.runs.push({ track, driver, kart, ...run });
    console.log(track, JSON.stringify(run));
    await page.close();
  }
  assert.deepEqual(report.errors, []);
  for (const r of report.runs) {
    assert.deepEqual([r.lap, r.flights, r.landings, r.dips, r.exits], [1, 1, 1, 1, 1]);
    assert.ok(r.minimumDeck >= -1e-6 && r.minCamera > 1.6);
    assert.ok(r.minRollingFps >= 60);
    for (const stat of Object.values(r.stats)) assert.ok(stat.fps >= 60);
  }
} finally {
  await writeFile(dir + "frames.json", JSON.stringify(report, null, 2));
  await browser.close();
}
