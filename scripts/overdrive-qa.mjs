import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const root = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const browser = await chromium.launch({
  args: [
    "--use-angle=d3d11",
    "--enable-webgl",
    "--enable-gpu",
    "--disable-frame-rate-limit",
    "--disable-gpu-vsync",
  ],
});
const out = "test-results/overdrive/";
await mkdir(out, { recursive: true });
const report = { errors: [], states: {}, runs: [], previews: [] };
const tools = [
  "sugar-cube-boost",
  "aphid-launcher",
  "marble-drop",
  "formic-acid-spray",
  "leaf-shield",
  "pheromone-magnet",
];
const viewport = { width: 1600, height: 900 };
let page;
async function open() {
  page = await browser.newPage({ viewport });
  page.on("pageerror", (e) => report.errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) report.errors.push(r.url());
  });
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) report.errors.push(m.text());
  });
  // Isolated shop stock for repeatable item checks. Never edit race state.
  await page.addInitScript((tools) => {
    localStorage.setItem(
      "antcarts:inventory",
      JSON.stringify({ powerupStock: Object.fromEntries(tools.map((t) => ["powerup-" + t, 3])) }),
    );
    // Keep rival kits, pickups and contact events reproducible between runs.
    let n = 0x1300;
    Math.random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
    const raf = requestAnimationFrame.bind(window);
    let now = 0,
      last = -1;
    window.requestAnimationFrame = (cb) =>
      raf((t) => {
        if (t !== last) {
          if (!window.freeze) now = (now || t) + (window.slow ? 1000 / 60 : 1000 / 12);
          last = t;
        }
        cb(now);
      });
  }, tools);
}
const state = () => page.evaluate(() => window.antcartsDebug());
async function ready() {
  await page.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
  await page.evaluate(() => document.fonts.ready);
}
async function snap(id) {
  const s = (report.states[id] = await state());
  console.log(id, Math.round(s.distance), Math.round(s.speedMps), s.item, s.boxesTaken, s.combat[0].fired);
  await page.screenshot({ path: out + id + ".jpg", quality: 95 });
}
async function hub() {
  await open();
  await page.goto(root);
  await ready();
  await page.click("[data-action=circuit]");
  await page.evaluate(() => {
    window.slow = true;
  });
  for (let driver = 0; driver < 4; driver++)
    for (let kart = 0; kart < 5; kart++) {
      await page.click("[data-driver='" + driver + "']");
      await page.click("[data-kart='" + kart + "']");
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const s = await state();
      assert.ok(s.triangles > 14000);
      report.previews.push({ driver, kart, triangles: s.triangles });
    }
  await page.evaluate(() => (window.freeze = true));
  await page.click("[data-driver='3']");
  await page.click("[data-kart='1']");
  await page.click("[data-track=roof]");
  await page.mouse.move(5, 4);
  await page.evaluate(() => (window.freeze = true));
  await snap("Tab13");
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("Pocket");
  await page.setViewportSize(viewport);
  for (let n = 0; n < 3; n++) await page.keyboard.press("h");
  await page.evaluate(() => {
    window.freeze = false;
    window.slow = false;
  });
  await page.waitForSelector(".g-talk:not([hidden])", { timeout: 3000 });
  await snap("Tick");
  await page.evaluate(() => {
    window.freeze = true;
    window.slow = true;
  });
  await page.mouse.move(610, 398);
  await page.mouse.down();
  await page.mouse.move(1330, 398, { steps: 5 });
  await page.mouse.up();
  await page.evaluate(() => (window.freeze = false));
  await page.waitForFunction(() => document.querySelector(".g-talk").textContent.includes("legs"), null, {
    timeout: 3000,
  });
  await snap("Lift");
  await page.click("[data-launch]");
  await page.waitForURL(/track=roof/);
  await ready();
  const s = await state();
  assert.equal(s.trackId, "roof");
  assert.deepEqual(s.build, { driver: 3, kart: 1 });
  assert.equal(s.phase, "race");
  await page.close();
}
async function go(m, id) {
  await page.evaluate(() => (window.freeze = false));
  await page.waitForFunction(
    (m) => {
      const s = window.antcartsDebug();
      if (s.distance >= m || s.phase === "results") {
        window.freeze = true;
        return true;
      }
    },
    m,
    { timeout: 80000 },
  );
  if (id) await snap(id);
}
async function use(n) {
  for (let i = 0; i < 6 && (await state()).item !== n; i++) await page.keyboard.press("q");
  const before = await state();
  assert.equal(before.item, n);
  await page.keyboard.press("Space");
  const s = await state();
  assert.equal(s.combat[0].fired, before.combat[0].fired + 1);
}
async function test(track, driver, kart) {
  await open();
  await page.goto(root + "?track=" + track + "&driver=" + driver + "&kart=" + kart + "&start=1");
  await ready();
  await page.keyboard.down("w");
  const grid = await state();
  assert.equal(new Set([...grid.entries, grid.build].map((e) => JSON.stringify(e))).size, 8);
  await go(8);
  if (track === "roof") {
    await use(0);
    await go(34, "Rain");
    await go(60, "Umbrella");
    await go(144, "Air");
    await go(177);
    await use(1);
    await go(181, "Volt");
  } else if (track === "metro") {
    await use(4);
    await go(48, "Station");
    await go(62, "Metro");
    await go(138);
    await use(2);
    await go(169);
    await use(3);
    await go(176, "Bass");
    await go(265, "Canal");
    await go(519, "Laundry");
    await go(595, "Tunnel");
  } else {
    await use(5);
    await go(129, "Radio");
    await go(147, "SideA");
  }
  if (process.env.SHORT) return page.close();
  await page.setViewportSize({ width: 960, height: 540 });
  const length = grid.lapLengthMeters;
  await go(length * 2 + 10);
  assert.equal((await state()).lap, 2);
  await page.setViewportSize(viewport);
  await go(length * 2 + { tokyo: 125, roof: 39, metro: 520 }[track], track + "Final");
  if (track === "metro") await go(length * 2 + 630, "Switched");
  if (track === "roof") {
    await go(length * 2 + 119, "Deluge");
    assert.ok((await state()).finalKick);
  }
  await page.setViewportSize({ width: 960, height: 540 });
  await go(length * 3 + 10);
  const s = await state(),
    bots = s.combat.slice(1);
  const fired = bots.reduce((n, b) => n + b.fired, 0),
    collected = bots.reduce((n, b) => n + b.collected, 0);
  report.runs.push({
    track,
    rank: s.rank,
    lap: s.lap,
    time: s.simTime,
    fired,
    collected,
    playerPickups: s.combat[0].collected,
    trainHits: s.trainHits,
  });
  console.log(report.runs.at(-1));
  assert.equal(s.lap, 3);
  assert.ok(fired > 0 && collected >= fired);
  await page.close();
}
async function fork(track) {
  const { cutIn, cutOut, length } = JSON.parse(
    await (await fetch(root + "assets/maps/" + track + ".json")).text(),
  );
  await open();
  await page.goto(root + "?track=" + track + "&driver=3&kart=1&start=1");
  await ready();
  await page.keyboard.down("w");
  await go(length * cutIn - 45);
  if ((await state()).combat[0].spin <= 0) await use(5);
  await page.evaluate((entry) => {
    let held = false;
    function steer() {
      const s = window.antcartsDebug();
      const left = s.distance < entry && !s.shortcut && s.lateral > -7.9;
      if (left !== held) {
        held = left;
        dispatchEvent(new KeyboardEvent(left ? "keydown" : "keyup", { code: "KeyA" }));
      }
      if (s.distance < entry + 3) requestAnimationFrame(steer);
    }
    steer();
  }, length * cutIn);
  await go(length * cutIn + 6);

  await go(length * cutIn + 41, track + "Fork");
  await go(length * cutOut + 20, track + "Merge");
  const fork = report.states[track + "Fork"],
    merge = report.states[track + "Merge"];
  console.log(track, fork.shortcut, merge.shortcut);
  report.runs.push({ track, entered: fork.shortcut, rejoined: !merge.shortcut });
  await page.close();
}
try {
  for (const name of (process.env.ONLY ?? "hub,roof,metro,tokyo").split(",")) {
    if (name === "fork") for (const t of ["roof", "metro", "tokyo"]) await fork(t);
    if (name === "hub") await hub();
    if (name === "roof") await test(name, 2, 2);
    if (name === "metro") await test(name, 1, 4);
    if (name === "tokyo") await test(name, 3, 1);
  }
  if (process.env.ONLY === "fork")
    assert.ok(report.runs.length === 3 && report.runs.every((f) => f.entered && f.rejoined));
  assert.deepEqual(report.errors, []);
} finally {
  console.log(report.errors.slice(0, 4));
  await writeFile(out + (process.env.ONLY ?? "run") + ".json", JSON.stringify(report, null, 2));
  await browser.close();
}
