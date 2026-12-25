import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const uncapped = process.env.UNCAPPED === "1";
const args = [
  "--use-angle=d3d11",
  "--enable-webgl",
  "--enable-gpu",
  ...(uncapped ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"] : []),
];
const browser = await chromium.launch({ args });
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const viewport = { width: 1600, height: 900 };
const page = await browser.newPage({ viewport });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (["warning", "error"].includes(m.type())) errors.push(m.text());
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.status(), r.url()]);
});
await mkdir("test-results", { recursive: true });
try {
  await page.goto(base);
  await page.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
  await page.click("[data-action=start]");
  await page.keyboard.down("w");
  await page.waitForFunction(() => window.antcartsDebug().simTime > 0.1);
  const track=await page.evaluate(()=>window.antcartsDebug().trackId);
  const report = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const gl = document.querySelector("#app canvas").getContext("webgl2");
        const info = gl.getExtension("WEBGL_debug_renderer_info");
        const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
        let start = 0,
          last = 0,
          held = false,
          triangles = 0,
          calls = 0;
        const intervals = [],
          stalls = [];
        function tick(t) {
          const s = window.antcartsDebug();
          if (!start) start = t;
          if (last) {
            intervals.push(t - last);
            if (t - last > 21) stalls.push([s.distance, t - last]);
          }
          last = t;
          triangles = Math.max(triangles, s.triangles);
          calls = Math.max(calls, s.calls);
          if ((s.distance >= 265 && s.distance < 285 && !held) || (held && s.distance >= 285)) {
            held = !held;
            for (const code of ["ShiftLeft", "KeyD"])
              dispatchEvent(new KeyboardEvent(held ? "keydown" : "keyup", { code }));
          }
          if (t - start < 30000) return requestAnimationFrame(tick);
          intervals.sort((a, b) => a - b);
          const q = (p) => +intervals[Math.floor(intervals.length * p)].toFixed(2);
          resolve({
            renderer,
            frames: intervals.length,
            elapsedMs: t - start,
            fps: (1000 * intervals.length) / (t - start),
            medianMs: q(0.5),
            p95Ms: q(0.95),
            p99Ms: q(0.99),
            worstMs: intervals.at(-1),
            over16_8: intervals.filter((x) => x > 16.81).length,
            maxTriangles: triangles,
            maxDrawCalls: calls,
            meters: s.distance,
            stalls,
          });
        }
        requestAnimationFrame(tick);
      }),
  );
  console.log({ ...report, stalls: report.stalls.slice(0, 5) }, errors);
  await writeFile(
    "test-results/frames-"+track+"-" + (uncapped ? "uncapped" : "vsync") + ".json",
    JSON.stringify({ browser: browser.version(), args, viewport, report, errors }, null, 2),
  );
  assert.deepEqual(errors, []);
  assert.ok(report.meters > 480);
} finally {
  await browser.close();
}
