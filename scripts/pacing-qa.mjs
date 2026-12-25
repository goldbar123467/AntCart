// Production preview, real animation timestamps. Run without concurrent GPU tests.
// node scripts/pacing-qa.mjs [label] [desktop|touch|webkit] [tokyo|roof|metro]
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const [label = "current", profile = "desktop", track = "tokyo"] = process.argv.slice(2);
const browser = await (profile === "webkit" ? webkit : chromium).launch(
  profile === "webkit"
    ? {}
    : {
        args: ["--enable-gpu", "--enable-webgl", "--use-angle=d3d11"],
      },
);
const folder = "test-results/pacing";
const prefix = folder + "/" + label + "-" + profile + "-" + track;
await mkdir(folder, { recursive: true });
const errors = [];
const mobile = profile !== "desktop";
const report = { label, profile, track, version: browser.version(), errors };
try {
  const page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1600, height: 900 },
    deviceScaleFactor: mobile ? 3 : 1,
    hasTouch: mobile,
    isMobile: mobile,
  });
  if (profile === "touch") {
    const client = await page.context().newCDPSession(page);
    await client.send("Emulation.setCPUThrottlingRate", { rate: 2 });
  }
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (res) => {
    if (res.status() >= 400) errors.push(res.url());
  });
  await page.addInitScript(() => {
    let seed = 0x170;
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const gl = WebGL2RenderingContext.prototype;
    const profile = (window.metrics = { links: [], buffers: [], longTasks: [], frameWork: [], frames: [] });
    for (const fn of ["linkProgram", "bufferData"]) {
      const call = gl[fn];
      gl[fn] = function (...args) {
        if (fn === "linkProgram") profile.links.push(performance.now());
        else if (args[1]?.byteLength) profile.buffers.push([performance.now(), args[1].byteLength]);
        return call.apply(this, args);
      };
    }
    if (PerformanceObserver.supportedEntryTypes?.includes("longtask")) {
      new PerformanceObserver((list) => {
        for (const task of list.getEntries()) profile.longTasks.push([task.startTime, task.duration]);
      }).observe({ type: "longtask" });
    }
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      raf((t) => {
        const a = performance.now();
        callback(t);
        if (profile.start) profile.frameWork.push([t, a, performance.now() - a]);
      });
  });
  const url = new URL(
    "?track=" + track + "&driver=3&kart=1&start=1",
    process.env.ANTCARTS_URL || "http://127.0.0.1:4175/",
  );
  await page.goto(url.href);
  await page.waitForFunction(
    () => window.antcartsDebug?.().phase === "race" && !document.querySelector("#loading"),
    null,
    { timeout: 30000 },
  );
  report.readyMs = await page.evaluate(() => performance.now());
  await page.keyboard.down("w");
  const data = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const m = window.metrics;
        const frame = (t) => {
          const s = window.antcartsDebug();
          if (s.simTime > 0.1) {
            m.start ??= t;
            m.frames.push([
              t,
              s.simTime,
              s.distance,
              s.calls,
              s.triangles,
              s.quality.scale,
              s.resources.programs,
            ]);
          }
          if (s.simTime < 7.6) requestAnimationFrame(frame);
          else resolve(m);
        };
        requestAnimationFrame(frame);
      }),
  );
  const { frames, frameWork, start } = data;
  const intervals = frames.slice(1).map(([t], i) => t - frames[i][0]);
  const sorted = intervals.slice().sort((a, b) => a - b);
  const max = (fn) => Math.max(...frames.map(fn));
  const stats = (report.stats = {
    fps: (1000 * intervals.length) / (frames.at(-1)[0] - frames[0][0]),
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
    worst: sorted.at(-1),
    peakCalls: max((f) => f[3]),
    peakTriangles: max((f) => f[4]),
    peakPrograms: max((f) => f[6]),
    links: data.links.length,
    raceLinks: data.links.filter((t) => t >= start).length,
    uploadedBytes: data.buffers.filter(([t]) => t >= start).reduce((bytes, [, size]) => bytes + size, 0),
    jsLongTasks: data.longTasks.filter(([t]) => t >= start).length,
    slowCallbacks: frameWork.filter((row) => row[2] > 16.67).length,
    delays: intervals.filter((d) => d > 50).length,
  });
  report.samples = data;
  console.log(label, profile, JSON.stringify(stats));
  await page.screenshot({ path: prefix + ".jpg", scale: "css", quality: 92 });
  assert.deepEqual(errors, []);
  assert.ok(stats.peakCalls < 100);
  assert.ok(frames.at(-1)[2] > 65);
  if (process.env.NO_LATE_LINKS === "1")
    assert.equal(stats.raceLinks, 0, "Shader compiled during the opening race");
} finally {
  await browser.close();
  await writeFile(prefix + ".json", JSON.stringify(report));
}
