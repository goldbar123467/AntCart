// Drive onto each service lane with ordinary steering, without items or a ghost.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const folder = "test-results/junction";
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-gpu", "--use-angle=d3d11", "--disable-frame-rate-limit", "--disable-gpu-vsync"],
});
const runs = [],
  errors = [];
async function test(track) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 608 } });
  page.on("console", (msg) => {
    if (["error", "warning"].includes(msg.type())) errors.push(msg.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window);
    let clock = 0,
      stamp = -1;
    window.requestAnimationFrame = (f) =>
      raf((t) => {
        if (t !== stamp) {
          clock = (clock || t) + ((window.slow ? 1 : 5) * 1000) / 60;
          stamp = t;
        }
        f(clock);
      });
  });
  await page.goto(new URL("?start=1&trial=1&track=" + track + "&driver=3&kart=1", root).href);
  await page.waitForFunction(
    () => window.antcartsDebug?.().phase === "race" && !document.querySelector("#loading"),
  );
  await page.keyboard.down("w");
  await page.evaluate(() => {
    const stats = (window.stats = {
      swaps: [],
      minClearance: 1e3,
      maxCameraStep: 0,
      maxStep: 0,
      draws: 0,
      backwards: 0,
      maxLift: 0,
      peakSpeed: 0,
    });
    let prev,
      held = false;
    function measure() {
      const s = window.antcartsDebug(),
        d = s.distance,
        c = s.cut;
      if (d > c.end + 37) return;
      const left = d > c.start - 45 && d < c.start && !s.shortcut && s.lateral > -7.9;
      if (left !== held) {
        held = left;
        dispatchEvent(new KeyboardEvent(left ? "keydown" : "keyup", { code: "KeyA" }));
      }
      if (d > c.start - 65) {
        stats.minClearance = Math.min(stats.minClearance, s.camClearance);
        stats.draws = Math.max(stats.draws, s.calls);
        const near = Math.min(Math.abs(d - c.start), Math.abs(d - c.end));
        window.slow = near < 15;
        if (s.shortcut && near > 20) stats.peakSpeed = Math.max(stats.peakSpeed, s.speedMps);
        if (prev && near < 11) {
          const dt = s.simTime - prev.simTime,
            step = Math.hypot(s.position.x - prev.position.x, s.position.z - prev.position.z);
          const camera = Math.hypot(...s.camera.map((v, i) => v - prev.camera[i]));
          if (dt > 0 && dt < 0.02) {
            stats.maxCameraStep = Math.max(stats.maxCameraStep, camera);
            stats.maxStep = Math.max(stats.maxStep, step);
            stats.maxLift = Math.max(stats.maxLift, Math.abs(s.height - prev.height));
          }
          if (s.distance < prev.distance - 0.05) stats.backwards++;
          if (near < 7)
            (stats.log ??= []).push([s.shortcut, d, step, camera, s.lateral, s.heading, s.speedMps]);
          if (s.shortcut !== prev.shortcut)
            stats.swaps.push({ enter: s.shortcut, from: prev.lateral, lane: s.lateral, camera, step, dt });
        }
      }
      prev = s;
      requestAnimationFrame(measure);
    }
    measure();
  });
  for (const [label, n] of [
    ["entry", -15],
    ["lane", 35],
    ["merge", 14],
  ]) {
    await page.waitForFunction(
      ([label, n]) => {
        const s = window.antcartsDebug();
        return s.distance >= (label === "merge" ? s.cut.end : s.cut.start) + n;
      },
      [label, n],
      { timeout: 45000 },
    );
    await page.screenshot({ path: folder + "/" + track + "-" + label + ".jpg", quality: 90 });
  }
  const stats = await page.evaluate(() => window.stats);
  runs.push({ track, ...stats });
  console.log(track, JSON.stringify({ ...stats, log: undefined }));
  await page.close();
}
try {
  for (const track of (process.env.TRACKS ?? "tokyo,roof,metro,yuzu,onsen,press,ice,loom,tilt").split(",")) await test(track);
  assert.deepEqual(errors, []);
  for (const s of runs) {
    assert.deepEqual(
      s.swaps.map((v) => v.enter),
      [true, false],
      s.track,
    );
    assert.ok(s.minClearance >= 1.679 && s.draws < 100 && s.backwards === 0, s.track);
    assert.ok(s.maxStep < 1 && s.maxLift < 0.45 && s.maxCameraStep < 1.75, s.track);
  }
} finally {
  await browser.close();
  await writeFile(folder + "/results.json", JSON.stringify({ runs, errors }, null, 2));
}
