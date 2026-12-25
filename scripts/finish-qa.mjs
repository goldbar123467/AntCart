import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  args: [
    "--use-angle=d3d11",
    "--enable-webgl",
    "--enable-gpu",
    "--disable-frame-rate-limit",
    "--disable-gpu-vsync",
  ],
});
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const results = [],
  errors = [];
await mkdir("test-results", { recursive: true });
async function run(mode) {
  const page = await browser.newPage({ viewport: { width: 860, height: 516 } });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  // Compress wall time by delivering five fixed ticks per RAF. This never sets
  // race state. Performance measurements require a separate real-time run.
  await page.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window);
    let clock = 0,
      prev = -1;
    window.requestAnimationFrame = (cb) =>
      raf((t) => {
        if (prev !== t) {
          clock = (clock || t) + 1000 / 12;
          prev = t;
        }
        cb(clock);
      });
  });
  await page.goto(base + (["pro", "elite"].includes(mode) ? "?course=" + mode : ""));
  await page.waitForFunction(() => !!window.antcartsDebug);
  await page.click("[data-action=start]");
  if (mode !== "timeout") await page.keyboard.down("w");
  await page.evaluate((mode) => {
    const held = new Set();
    let peak = 0,
      off = 0,
      drifts = 0,
      boosts = 0,
      use = 0,
      wasBoost = false;
    const send = (code, on) => {
      if (on === held.has(code)) return;
      if (on) held.add(code);
      else held.delete(code);
      dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { code }));
    };
    function steer() {
      const s = window.antcartsDebug();
      if (s.phase !== "race") return;
      peak = Math.max(peak, s.speedMps);
      off = Math.max(off, Math.abs(s.lateral));
      if (s.boostTimer > 0 && !wasBoost) boosts++;
      wasBoost = s.boostTimer > 0;
      if (!["coast", "timeout"].includes(mode)) {
        const turn = s.lateral;
        const correct = Math.abs(turn) > 1.75 && s.speedMps > 13;
        send("KeyA", correct && turn > 0);
        send("KeyD", correct && turn < 0);
        send("ShiftLeft", correct);
        if (s.drift > 0.46) drifts++;
        if (document.querySelector(".ac-powerup-slot:not(.is-empty)") && s.simTime - use > 2.2) {
          send("Space", true);
          send("Space", false);
          use = s.simTime;
        }
      }
      window.metrics = { peak, off, drifts, boosts, use };
      requestAnimationFrame(steer);
    }
    steer();
  }, mode);
  await page.waitForSelector(".ac-results.is-active", { timeout: 130000 });
  const state = await page.evaluate(() => ({ state: window.antcartsDebug(), ...window.metrics }));
  const s = state.state;
  console.log(mode, s.rank, s.lap, s.simTime.toFixed(1), state.off.toFixed(2), state.boosts, state.drifts);
  results.push({ mode, ...state });
  await page.screenshot({ path: "test-results/" + mode + "-results.png" });
  assert.equal(s.phase, "results");
  if (mode === "timeout") {
    assert.ok(Math.abs(s.distance + 17) < 0.1, "Unattended car pushed off the start grid");
    assert.equal(await page.locator(".ac-results__place").innerText(), "DNF");
    assert.equal(await page.locator(".ac-results__earned").innerText(), "+0");
  } else {
    assert.equal(s.lap, 3);
    assert.ok(state.peak > 30);
    assert.ok(state.off < 11.02);
  }
  const fits = () =>
    page.evaluate(() => {
      const panel = document.querySelector(".ac-screen.is-active [class$='__card']");
      return panel.scrollHeight <= panel.clientHeight + 1;
    });
  assert.equal(await fits(), true, "Results clipping");
  await page.click(".ac-results [data-action=continue]");
  await page.screenshot({ path: "test-results/" + mode + "-standings.png" });
  assert.equal(await fits(), true, "Standings clipping");
  await page.click(".ac-between [data-action=continue]");
  await page.click(".ac-track-card button >> nth=0");
  await page.waitForSelector("body[data-phase=race]");
  await page.keyboard.press("r");
  const grid = await page.evaluate(() => window.antcartsDebug());
  assert.equal(grid.lap, 0);
  assert.equal(grid.rank, 8);
  assert.equal(grid.speedMps, 0);
  await page.close();
}
try {
  for (const mode of (process.env.MODES ?? "coast,driver,timeout").split(",")) await run(mode);
  assert.deepEqual(errors, []);
} finally {
  console.log(errors.slice(0, 4));
  await writeFile("test-results/finish.json", JSON.stringify({ results, errors }, null, 2));
  await browser.close();
}
