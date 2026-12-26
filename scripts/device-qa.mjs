import { chromium, webkit } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import assert from "node:assert/strict";
const url = process.env.ANTCARTS_URL || "http://127.0.0.1:4175/";
const out = "test-results/devices/";
const label = process.argv[2] || "after";
await mkdir(out, { recursive: true });
const cases = {
  desktop: [1600, 900, 1, 1],
  iphone: [844, 390, 3, 2],
  android: [800, 360, 2.5, 4],
  tablet: [1024, 768, 2, 2],
  chromebook: [1366, 768, 1, 4],
  webkit: [844, 390, 3, 1],
};
const track = process.env.TRACK || "tokyo";
const seconds = Number(process.env.RUN_SECONDS || 7.6);
const trail = process.env.TRAIL;
const gear = process.env.GEAR;
assert.ok(seconds >= 3 && seconds <= 100);
const results = [];
for (const id of (process.env.DEVICES || Object.keys(cases).join(",")).split(",")) {
  const wk = id === "webkit";
  const [width, height, dpr, cpu] = cases[id],
    mobile = dpr > 1;
  const browser = await (wk ? webkit : chromium).launch(
    wk
      ? {}
      : {
          channel: process.env.CHANNEL || undefined,
          args: ["--enable-gpu", "--enable-webgl", "--use-angle=d3d11", "--enable-precise-memory-info"],
        },
  );
  const errors = [];
  const r = { id, track, seconds, version: browser.version(), width, height, dpr, cpu, errors };
  results.push(r);
  try {
    const p = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: dpr,
      hasTouch: mobile,
      isMobile: mobile,
    });
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 450));
    });
    p.on("response", (m) => {
      if (m.status() >= 400) errors.push(m.url());
    });
    const c = wk ? null : await p.context().newCDPSession(p);
    if (c) await c.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    await p.addInitScript(() => {
      // Count physical submissions independently of renderer.info resets at shadow and post passes.
      window.glCalls = 0;
      const gl = window.WebGL2RenderingContext?.prototype;
      if (!gl) return;
      for (const name of [
        "drawArrays",
        "drawElements",
        "drawArraysInstanced",
        "drawElementsInstanced",
        "drawRangeElements",
      ]) {
        const orig = gl[name];
        gl[name] = function (...a) {
          window.glCalls++;
          return orig.apply(this, a);
        };
      }
      let n = 0x170;
      Math.random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    if (trail) {
      await p.addInitScript((id) => {
        localStorage.setItem("antcarts:trails", JSON.stringify({ owned: [id], equipped: id }));
      }, trail);
    }
    if (gear) {
      await p.addInitScript(({ id, gold }) => {
        localStorage.setItem("antcarts:cups1", JSON.stringify({ owned: [id], gold, equipped: id, active: {} }));
      }, { id: gear, gold: process.env.FOIL ? [gear] : [] });
    }
    await p.goto(url + "?track=" + encodeURIComponent(track) + "&driver=3&kart=1&start=1");
    await p.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"), null, {
      timeout: 24000,
    });
    r.readyMs = await p.evaluate(() => performance.now());
    assert.equal(await p.evaluate(() => window.antcartsDebug().trackId), track);
    if (gear) {
      r.gear = await p.evaluate(() => window.antcartsDebug().gear);
      assert.equal(r.gear, gear);
      if (process.env.FOIL) {
        r.foil = await p.evaluate(() => window.antcartsDebug().foil);
        assert.equal(r.foil, true);
      }
    }
    if (trail) {
      r.trail = await p.evaluate(() => window.antcartsDebug().trail.equipped);
      assert.equal(r.trail, trail);
    }
    if (!mobile) await p.keyboard.down("w");
    await p.waitForFunction(() => window.antcartsDebug().simTime > 0.1);
    Object.assign(
      r,
      await p.evaluate(
        (seconds) =>
          new Promise((resolve) => {
            const calls = [],
              intervals = [],
              submissions = [];
            const canvas = document.querySelector("#app canvas");
            const gl = canvas.getContext("webgl2"),
              ext = gl.getExtension("WEBGL_debug_renderer_info");
            let prev;
            function frame(t) {
              const s = window.antcartsDebug();
              if (prev !== undefined) {
                intervals.push(t - prev);
                calls.push(s.calls);
                submissions.push(window.glCalls);
              }
              window.glCalls = 0;
              prev = t;
              if (s.simTime < seconds) return requestAnimationFrame(frame);
              const stats = (arr) => {
                arr.sort((a, b) => a - b);
                return {
                  mean: arr.reduce((a, b) => a + b, 0) / arr.length,
                  p95: arr[Math.ceil(0.95 * arr.length) - 1],
                  max: arr.at(-1),
                };
              };
              resolve({
                renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unavailable",
                size: [canvas.width, canvas.height],
                frames: intervals.length,
                fps: 1000 / stats(intervals).mean,
                ms: stats(intervals),
                calls: stats(calls),
                gl: stats(submissions),
                distance: s.routeMeters,
                quality: s.quality,
                resources: s.resources,
                triangles: s.triangles,
              });
            }
            requestAnimationFrame(frame);
          }),
        seconds,
      ),
    );
    if (c) {
      await c.send("HeapProfiler.collectGarbage");
      r.heap = await c.send("Runtime.getHeapUsage");
      r.dom = await c.send("Memory.getDOMCounters");
    }
    const shot = await p.screenshot({ path: out + label + "-" + id + ".jpg", quality: 91, scale: "css" });
    // Catch a blank composited WebGL layer even when readPixels succeeds and the HTML HUD still draws.
    const probe = await sharp(shot)
      .extract({
        left: Math.floor(width * 0.37),
        top: Math.floor(height * 0.32),
        width: Math.floor(width * 0.26),
        height: Math.floor(height * 0.4),
      })
      .removeAlpha()
      .raw()
      .toBuffer();
    let min = 255,
      max = 0;
    for (const byte of probe) {
      if (byte > max) max = byte;
      if (byte < min) min = byte;
    }
    r.sceneRange = max - min;
    assert.ok(r.sceneRange > 70, "Blank scene under the HTML instruments");
    assert.ok(r.gl.max < 100 || label === "before", "Draw call budget exceeded");
    assert.ok(r.distance > 50);
  } catch (e) {
    r.failed = String(e).slice(0, 370);
  } finally {
    await browser.close();
    console.log(id, JSON.stringify(r).slice(0, 720));
    await writeFile(out + label + ".json", JSON.stringify(results, null, 2));
  }
}
if (results.some((r) => r.failed || r.errors.length)) process.exitCode = 1;
