// Real touch contacts and simulation, accelerated presentation clock.
// Use STORY_RUN=stock to finish the championship without any upgrades.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { joystick, sweep } from "./joystick.mjs";
import { ripjawLines } from "./ripjaw-lines.mjs";

const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5190/";
const stock = process.env.STORY_RUN === "stock";
const folder = "test-results/story-" + (stock ? "stock" : "workshop");
const report = { stock, errors: [], races: [] };
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=d3d11", "--enable-webgl", "--enable-gpu", "--disable-frame-rate-limit", "--disable-gpu-vsync"],
});
const p = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
p.on("pageerror", e => report.errors.push(e.message));
p.on("console", m => {
  if (m.type() === "error" || m.type() === "warning") report.errors.push(m.text());
});
p.on("dialog", async d => { report.errors.push(d.message()); await d.dismiss(); });
await p.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, ws => {
  ws.onMessage(() => {});
  ws.send(JSON.stringify({ type: "connected" }));
});
await p.addInitScript(() => {
  let seed = 31;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  addEventListener("click", e => {
    if (e.target.closest("[data-do=advance], [data-action=story]")) seed = 31;
  }, true);
  const raf = requestAnimationFrame.bind(window);
  let clock = 0, last = -1;
  window.stopAt = -17;
  window.peak = 0;
  window.requestAnimationFrame = f => raf(t => {
    if (t !== last) {
      const s = window.antcartsDebug?.();
      if (s?.phase === "race") {
        window.peak = Math.max(window.peak, s.calls);
        if (s.countdown < 1.4 && s.distance >= window.stopAt) window.frozen = true;
      }
      if (!window.frozen) clock = (clock || t) + 1000 / 12;
      last = t;
    }
    f(clock);
  });
});
const snap = name => p.screenshot({ path: folder + "/" + name + ".jpg", quality: 92, animations: "disabled" });
const preview = () => p.waitForSelector(".frequency .fm-preview [data-ready=true] canvas", { timeout: 7000 });
const tap = action => p.locator(".frequency [data-do=" + action + "]").first().tap({ timeout: 8000 });
const state = () => p.evaluate(() => window.antcartsDebug());
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem("antcarts:story1")));
const oldSaves = () => p.evaluate(() => Object.fromEntries(Object.entries(localStorage)
  .filter(([k]) => /^(antcarts:(cups1|gp1|races|inventory|coins|wallet|trails|tape))/.test(k))));
async function go(d) {
  await p.evaluate(x => { window.stopAt = x; window.frozen = false; }, d);
  await p.waitForFunction(() => window.frozen || window.antcartsDebug()?.phase === "story", null, { timeout: 90000 });
  return state();
}
const lines = ripjawLines({ p, go, snap, finger: await sweep(p), report });
async function drive(track) {
  await tap("race");
  await p.waitForFunction(() => window.frozen && window.antcartsDebug?.().phase === "race");
  await snap(track + "-grid");
  const start = await go(24);
  assert.equal(start.trackId, track);
  assert.ok(start.pad.auto && start.story.event);
  if (stock) assert.equal(start.story.kit.motor, 0);
  if (track === "roof" && !stock) {
    assert.equal(start.story.kit.motor, 1);
    assert.ok(Math.abs(start.story.tune.acceleration - 13.905) < 1e-6);
    assert.equal(start.story.kit.paint, (await save()).workshop.receipts[0].paint);
  }
  const stick = await joystick(p);
  await stick.drag(start.lateral > 0 ? -41 : 41, 0, true);
  const bend = await go(52);
  assert.ok(bend.pad.drifting && bend.pad.touches === 2);
  await snap(track + "-stick");
  await stick.release();
  const length = start.lapLengthMeters;
  for (let lap = 0; lap < 3; lap++) {
    if (track === "ice") await lines.carve(stick, lap, length);
    if (track === "loom") await lines.whiskers(start.surfaces.flight, lap, length);
    if (track === "tilt") {
      await lines.jackpot(lap, length);
      await lines.tiltRoute(lap, length, start.cut.start);
    } else if (track === "ice" || track === "loom") {
      await lines.cut(lap * length, start.cut.start, track + "-" + lap);
    }
    for (const meters of track === "tilt" ? [1150] : start.cup.id === "rip" ? [958, 1190] : [97, 319, 561, 958]) {
      const s = await go(lap * length + meters);
      if (s.phase !== "race") break;
      if (await p.locator("[data-pad=item].loaded").isVisible()) await p.tap("[data-pad=item]");
    }
  }
  const finish = await go(1e5);
  await p.waitForSelector(".frequency.is-active .fm-place", { timeout: 6000 });
  const saved = await save();
  assert.equal(saved.last.place, finish.rank);
  assert.equal(saved.last.track, track);
  assert.equal(saved.last.rank, finish.cup.projected);
  assert.equal(saved.active, undefined);
  const peak = await p.evaluate(() => window.peak);
  await snap(track + "-finish");
  report.races.push({ track, peak, kit: start.story.kit, tune: start.story.tune, result: saved.last });
  console.log(track, "place", finish.rank, "cup", saved.last.rank, "time", finish.simTime.toFixed(2), "peak calls", peak);
  assert.ok(!saved.last.rewind, "Missed cut. Inspect saved standings.");
}

try {
  await p.goto(base);
  await p.waitForSelector("body[data-phase=menu] .story-entry");
  await p.waitForSelector("#loading", { state: "hidden" });
  const original = await oldSaves();
  await snap("menu");
  await p.tap(".story-entry");
  await p.waitForSelector(".frequency.is-active");
  await preview();
  await p.waitForTimeout(450);
  await snap("opening");
  if (stock) {
    await tap("build");
    for (const action of ["driver-next", "driver-next", "kart-next", "kart-next", "set-build"]) await tap(action);
  }
  for (const track of ["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt"]) {
    await drive(track);
    assert.deepEqual(await oldSaves(), original);
    if (track === "tokyo" && !stock) {
      const result = await save();
      await p.reload();
      await p.waitForSelector(".frequency.is-active .fm-place");
      assert.deepEqual(await save(), result);
      await tap("parts");
      await preview();
      await p.waitForTimeout(500);
      await snap("motor");
      await tap("buy");
      await p.waitForSelector(".frequency [data-do=remove]");
      assert.equal((await save()).workshop.rivets, result.workshop.rivets - 30);
      await tap("parcels");
      await preview();
      await p.waitForTimeout(450);
      await snap("odds");
      await tap("open");
      await p.waitForSelector(".frequency[data-page=reveal]");
      await preview();
      await p.waitForTimeout(1250);
      await snap("open");
      const reveal = await save();
      await p.reload();
      await p.waitForSelector(".frequency.is-active .fm-place");
      assert.deepEqual(await save(), reveal);
      for (const action of ["parts", "parcels", "history", "receipt-0", "fit", "home"]) await tap(action);
    }
    if (track === "metro" && !stock) {
      for (const action of ["parts", "abilities", "buy", "home"]) await tap(action);
      assert.equal((await save()).workshop.active, "splice");
    }
    await tap("advance");
    if (track === "tokyo" && !stock) {
      await p.waitForSelector("[data-do=race]");
      await p.reload();
      await p.waitForSelector(".frequency.is-active [data-do=race]");
      await snap("resume");
    }
    if (!stock && track === "roof" && process.env.STORY_RUN !== "upgraded") break;
  }
  if (report.races.length === 9) {
    await p.waitForSelector(".frequency [data-do=replays]");
    await preview();
    assert.ok((await save()).champion);
    await p.waitForTimeout(550);
    await snap("credits");
    for (const action of ["replays", "mode-elite", "cup-rip", "replay"]) await tap(action);
    await p.waitForSelector(".frequency [data-do=race]");
    assert.equal((await save()).run.mode, "elite");
    await snap("elite");
  }
  assert.deepEqual(report.errors, []);
} finally {
  await snap("last").catch(() => {});
  report.final = await save().catch(() => null);
  if (report.errors.length) console.log("Browser errors", report.errors.slice(0, 6));
  await writeFile(folder + "/run.json", JSON.stringify(report, null, 2));
  await browser.close();
}
