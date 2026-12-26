// Use fresh storage and HTTP caches. Pair launches in alternating order to
// avoid always giving the newest build the warmer browser process.
import { chromium } from "playwright";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { joystick } from "./joystick.mjs";

const output = join("test-results", process.env.START_OUT ?? "startup");
await mkdir(output, { recursive: true });
const report = { samples: [], errors: [] };
const tracks = (process.env.TRACKS ?? "garage,tokyo,metro,tilt").split(",");
const cpu = Number(process.env.CPU ?? 4);
const repeat = Number(process.env.REPEAT ?? 1);
const servers = [];
const scenery = {
  tokyo: "tokyoWorld", roof: "transitWorld", metro: "transitWorld", yuzu: "yuzuHarbor",
  onsen: "onsenValley", press: "misprintWorld", ice: "iceColony", loom: "loomFestival", tilt: "tiltClub",
};
async function host(dir) {
  if (dir.startsWith("http")) return dir;
  const child = spawn(process.execPath, [join(dir, "launch.mjs"), "--no-open"], { windowsHide: true });
  servers.push(child);
  const [buffer] = await once(child.stdout, "data");
  return String(buffer).match(/http:\/\/127\.0\.0\.1:\d+\//)[0];
}

const browser = await chromium.launch({ args: ["--enable-webgl", "--enable-gpu", "--use-angle=d3d11"] });
report.browser = browser.version();
try {
  const versions = [];
  for (const dir of process.argv.slice(2)) versions.push(await host(dir));
  if (!versions.length) versions.push(process.env.ANTCARTS_URL ?? "http://127.0.0.1:4175/");
  for (let lap = 0; lap < repeat; lap++) {
    for (const track of tracks) {
      const order = [...versions.keys()];
      if (lap % 2) order.reverse();
      for (const build of order) {
        const page = await browser.newPage({
          viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2.5,
        });
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
        page.on("pageerror", (e) => report.errors.push(String(e)));
        page.on("console", (m) => { if (m.type() === "error") report.errors.push(m.text()); });
        page.on("response", (r) => { if (r.status() >= 400) report.errors.push(r.url()); });
        await page.addInitScript(() => {
          window.stalls = [];
          new PerformanceObserver((batch) => {
            for (const t of batch.getEntries()) window.stalls.push({ start: t.startTime, duration: t.duration });
          }).observe({ type: "longtask", buffered: true });
          const observer = new MutationObserver((changes) => {
            for (const change of changes) {
              if (Array.from(change.removedNodes).some((n) => n.id === "loading")) {
                window.readyStamp = performance.now();
                observer.disconnect();
              }
            }
          });
          observer.observe(document, { subtree: true, childList: true });
        });
        const garage = track === "garage";
        const query = garage ? "?garage=1" : "?start=1&track=" + track;
        await page.goto(versions[build] + query, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => window.readyStamp && window.antcartsDebug, null, { timeout: 16000 });
        await page.waitForTimeout(210);
        const sample = await page.evaluate(() => {
          const s = window.antcartsDebug();
          const files = performance.getEntriesByType("resource")
            .filter((r) => r.name.startsWith(location.origin + "/") && r.startTime < window.readyStamp)
            .map((r) => ({ path: new URL(r.name).pathname, bytes: r.encodedBodySize, ms: r.responseEnd }));
          const blocks = window.stalls.filter((t) => t.start < window.readyStamp);
          const sum = (items) => items.reduce((a, b) => a + b.bytes, 0);
          return {
            readyMs: Math.round(window.readyStamp), phase: s.phase, course: s.trackId,
            jsBytes: sum(files.filter((r) => r.path.endsWith(".js"))), bytes: sum(files),
            longestTask: Math.max(0, ...blocks.map((b) => b.duration)),
            blocks, files,
          };
        });
        assert.equal(sample.phase, garage ? "trackSelect" : "race");
        assert.equal(sample.course, garage ? "tokyo" : track);
        assert.ok(sample.jsBytes > 100000 && sample.readyMs > 0);
        if (!garage && lap === 0 && process.env.DRIVE) {
          await page.waitForFunction(() => window.antcartsDebug().speedMps > 16);
          const stick = await joystick(page);
          await stick.drag(-32, 0, true);
          await page.waitForTimeout(450);
          sample.driving = await page.evaluate(() => {
            const s = window.antcartsDebug();
            return { speed: s.speedMps, pad: s.pad, calls: s.calls };
          });
          assert.ok(sample.driving.pad.drifting && sample.driving.calls < 100);
          await stick.release();
        }
        if (lap === 0) await page.screenshot({ path: join(output, build + "-" + track + ".jpg"), quality: 92, scale: "css" });
        if (process.env.SPLIT && build === versions.length - 1) {
          const chunks = sample.files.filter((f) => f.path.endsWith(".js"))
            .map((f) => f.path.split("/").at(-1).split("-")[0]);
          const worlds = Object.values(scenery);
          const roads = ["night", "yuzu", "onsen", "press", "ice", "loom", "tilt"];
          const family = roads.includes(track) ? track : "night";
          assert.deepEqual(chunks.filter((c) => worlds.includes(c)), garage ? [] : [scenery[track]]);
          assert.deepEqual(chunks.filter((c) => roads.includes(c)), garage ? [] : [family]);
          if (garage) assert.ok(!sample.files.some((f) => /\/(maps|props)\/.*\.glb$/.test(f.path)));
        }
        report.samples.push({ build, track, lap, cpu, ...sample });
        console.log(build, track, lap, sample.readyMs, sample.jsBytes, sample.bytes, sample.longestTask);
        await page.close();
      }
    }
  }
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(join(output, "samples.json"), JSON.stringify(report, null, 2));
  await browser.close();
  for (const child of servers) child.kill();
}
