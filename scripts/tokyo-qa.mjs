import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({ args: ["--enable-webgl", "--enable-gpu", "--use-angle=d3d11"] });
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const dir = "test-results/tokyo/";
await mkdir(dir, { recursive: true });
const errors = [];
const states = {};
const fork = process.env.FORK === "1";
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (["warning", "error"].includes(m.type())) errors.push(m.text());
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.status(), r.url()]);
});
// Use keyboard driving and five 60 Hz ticks per render. Stop the clock on each
// requested view, including the drifting instant, without editing race state.
await page.addInitScript(() => {
  const raf = requestAnimationFrame.bind(window);
  let clock = 0,
    prev = -1;
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      if (prev !== t) {
        if (!window.stopClock) clock = (clock || t) + 1000 / 12;
        prev = t;
      }
      cb(clock);
    });
});
const shot = async (name) => {
  const state = await page.evaluate(() => window.antcartsDebug());
  states[name] = state;
  console.log(
    name,
    state.distance.toFixed(),
    state.lateral.toFixed(1),
    state.height.toFixed(1),
    state.bank.toFixed(1),
    state.speedMps,
    state.drift.toFixed(2),
    state.shortcut,
  );
  await page.screenshot({ path: dir + name + ".png" });
};
async function go(distance, name) {
  await page.evaluate(() => (window.stopClock = false));
  await page.waitForFunction(
    (d) => {
      const s = window.antcartsDebug();
      if (s.distance >= d || s.phase === "results") {
        window.stopClock = true;
        return true;
      }
    },
    distance,
    { timeout: 40000 },
  );
  if (name) await shot(name);
}
try {
  await page.goto(base);
  await page.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
  await page.evaluate(() => document.fonts.ready);
  if (!fork) await shot("Title");
  await page.click("[data-action=start]");
  await page.keyboard.down("w");
  if (!fork) {
    await page.waitForFunction(() => {
      if (window.antcartsDebug().countdown < 1.7) {
        window.stopClock = true;
        return true;
      }
    });
    await shot("Grid");
    await go(65, "Underpass");
    await go(205, "Entry");
    await go(264);
    await page.keyboard.down("Shift");
    await page.keyboard.down("d");
    await go(283, "Bank");
    await page.keyboard.up("d");
    await page.keyboard.up("Shift");
    await go(293, "Boost");
    await go(400, "Exit");
    await go(520, "Climb");
    await go(582, "Bridge");
    await go(625, "Overpass");
    await go(654, "Split");
    await go(720, "Drop");
    await go(895, "Chicane");
    await go(965, "Merge");
    await go(1050, "West");
    await go(1200, "Home");
    await go(1281, "Lap");
    assert.equal(states.Lap.lap, 1);
  } else {
    await go(637, "Approach");
    await page.keyboard.down("a");
    await go(659, "Left");
    await page.keyboard.up("a");
    await go(690, "Fork");
    await go(787, "Upper");
    await go(886, "Descent");
    await go(969, "Return");
    await go(1010, "Rejoin");
    await go(1282, "ShortLap");
    assert.ok(states.Upper.shortcut);
    assert.equal(states.Rejoin.shortcut, false);
    assert.equal(states.ShortLap.lap, 1);
  }
  assert.deepEqual(errors, []);
} finally {
  await writeFile(dir + (fork ? "express" : "main") + ".json", JSON.stringify({ states, errors }, null, 2));
  console.log(errors.slice(0, 3));
  await browser.close();
}
