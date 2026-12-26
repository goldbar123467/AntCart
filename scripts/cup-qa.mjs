// One blank profile. Use the real touch pad and let the game award every
// point and trophy. The stepped clock is for functional tests only.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { joystick, sweep } from "./joystick.mjs";
import { ripjawLines } from "./ripjaw-lines.mjs";

const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const out = process.env.CUP_OUT ?? "test-results/cups/";
const browser = await chromium.launch({
  args: [
    "--use-angle=d3d11",
    "--enable-webgl",
    "--enable-gpu",
    "--disable-frame-rate-limit",
    "--disable-gpu-vsync",
  ],
});
const p = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
const report = { errors: [], races: [], gear: [] };
const tours = [
  ["pirate", "Reel Reaper", ["tokyo", "roof", "metro"]],
  ["fold", "Dawn Ray", ["yuzu", "onsen", "press"]],
  ["rip", "Tidebreaker", ["ice", "loom", "tilt"]],
];
await mkdir(out, { recursive: true });
p.on("pageerror", (e) => report.errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") report.errors.push(m.text());
});
p.on("response", (r) => {
  if (r.status() >= 400) report.errors.push(r.url());
});
await p.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, (ws) => {
  ws.onMessage(() => {});
  ws.send(JSON.stringify({ type: "connected" }));
});
await p.addInitScript(() => {
  const raf = requestAnimationFrame.bind(window);
  let clock = 0,
    last = -1,
    seed = 31;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // The random grid must not depend on preview frame count or Vite tooling.
  addEventListener(
    "click",
    (e) => {
      if (e.target.closest("[data-cup]")) seed = 31;
    },
    true,
  );
  window.stopAt = -17;
  window.peak = 0;
  window.requestAnimationFrame = (f) =>
    raf((t) => {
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
const snap = (label) => p.screenshot({ path: out + label + ".jpg", quality: 94 });
const state = () => p.evaluate(() => window.antcartsDebug());
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem("antcarts:cups1")));
async function go(distance) {
  await p.evaluate((d) => {
    window.stopAt = d;
    window.frozen = false;
  }, distance);
  await p.waitForFunction(() => window.frozen || window.antcartsDebug()?.phase === "results", null, {
    timeout: 90000,
  });
  return state();
}
const lines = ripjawLines({ p, go, snap, finger: await sweep(p), report });
async function series(id, trophy, tracks, previous) {
  let field,
    totals = {};
  await p.tap("[data-cup=" + id + "]");
  for (let i = 0; i < 3; i++) {
    await p.waitForFunction(() => window.frozen && window.antcartsDebug?.().phase === "race");
    const slate = p.locator(".cup-slate");
    assert.ok((await state()).countdown > 0 && await slate.isVisible());
    if (i) assert.match(await slate.innerText(), new RegExp("You " + totals.You, "i"));
    assert.match(await p.locator(".arcade-hud").innerText(), new RegExp((totals.You ?? 0) + " PTS", "i"));
    await snap(id + "-" + (i + 1) + "-grid");
    const start = await go(24);
    assert.equal(await slate.isVisible(), false);
    assert.equal(start.cup.id, id);
    assert.equal(start.cup.round, i + 1);
    assert.equal(start.trackId, tracks[i]);
    assert.equal(start.gear, previous);
    assert.equal(start.foil, !!previous && !!(await save()).gold.includes(previous));
    assert.deepEqual(start.build, { driver: 2, kart: 2 });
    assert.ok(start.pad.auto);
    if (!field) field = start.entries;
    assert.deepEqual(start.entries, field);
    assert.match(await p.locator(".arcade-hud").innerText(), /CUP/i);
    const stick = await joystick(p);
    await stick.drag(start.lateral > 0 ? -41 : 41, 0, true);
    const bend = await go(52);
    assert.ok(bend.pad.drifting && bend.pad.touches === 2);
    await snap(id + "-" + (i + 1) + "-stick");
    await stick.release();
    const length = start.lapLengthMeters;
    for (let lap = 0; lap < 3; lap++) {
      if (id === "rip") {
        if (i === 0) await lines.carve(stick, lap, length);
        if (i === 1) await lines.whiskers(start.surfaces.flight, lap, length);
        if (i === 2) {
          await lines.jackpot(lap, length);
          await lines.tiltRoute(lap, length, start.cut.start);
        } else {
          await lines.cut(lap * length, start.cut.start, start.trackId + "-" + lap);
        }
        assert.equal((await state()).trail.ready, true);
      }
      for (const d of id !== "rip" ? [97, 319, 561, 958] : i === 2 ? [1150] : [958, 1190]) {
        const leg = await go(lap * start.lapLengthMeters + d);
        if (leg.phase === "results") break;
        if (await p.locator("[data-pad=item].loaded").isVisible()) await p.tap("[data-pad=item]");
      }
    }
    const s = await go(1e5);
    const peak = await p.evaluate(() => window.peak);
    const result = s.cup.result;
    console.log(tracks[i], s.simTime.toFixed(2), s.rank, s.cup.projected, result?.trophy, peak);
    await p.waitForTimeout(250);
    await snap(id + "-" + (i + 1) + "-finish");
    assert.ok(result?.saved && s.phase === "results");
    assert.equal(result.rows.findIndex((r) => r.player) + 1, s.cup.projected);
    assert.equal(
      result.rows.reduce((sum, r) => sum + r.gained, 0),
      43,
    );
    for (const r of result.rows) {
      totals[r.name] = (totals[r.name] ?? 0) + r.gained;
      assert.equal(r.points, totals[r.name]);
    }
    assert.ok(peak > 0 && peak < 100);
    const saved = await save();
    report.races.push({
      track: tracks[i],
      build: start.build,
      field,
      place: s.rank,
      peak,
      time: s.simTime,
      result,
      saved,
    });
    await p.waitForSelector("[data-cup-table=" + id + "]", { timeout: 5000 });
    await p.tap("[data-action=flip-slip]");
    assert.equal(await p.locator(".ac-results .dispatch-roll").isVisible(), true);
    await snap(id + "-" + (i + 1) + "-details");
    await p.tap("[data-action=flip-slip]");
    if (i === 0) {
      // Resume in the garage with a different requested build.
      await p.goto(base + "?garage=1&kart=0&driver=1");
      await p.tap("[data-cups]");
      await snap(id + "-resume");
      await p.tap("[data-resume=" + id + "]");
    } else {
      if (i === 2) {
        assert.equal(result.trophy, trophy);
        assert.equal(!!result.gold, result.rows[0].player);
        assert.equal(saved.gold.includes(id), result.rows[0].player);
        assert.ok(saved.owned.includes(id));
        assert.equal(saved.active[id], undefined);
      }
      await p.tap(".ac-results [data-action=continue]");
    }
  }
  await p.tap("[data-cups]");
  const wear = p.locator("[data-gear=" + id + "]");
  for (const active of [true, false, true]) {
    await wear.tap();
    assert.equal(await wear.getAttribute("aria-pressed"), String(active));
    assert.equal((await save()).equipped, active ? id : null);
  }
  await snap(id + "-fitted");
  const gold = (await save()).gold.includes(id);
  const toggle = p.locator("[data-foil]");
  assert.equal(await toggle.isVisible(), gold);
  if (gold) {
    for (const active of [false, true]) {
      await toggle.tap();
      assert.equal(await toggle.getAttribute("aria-pressed"), String(active));
      assert.equal((await save()).foil, active);
      await p.tap("[data-close-cups]");
      await p.waitForTimeout(320);
      await snap(id + (active ? "-foil" : "-ink"));
      await p.tap("[data-cups]");
    }
  }
  await p.tap("[data-close-cups]");
  await p.waitForTimeout(450);
  await snap(id + "-preview");
  await p.reload();
  await p.waitForSelector("body[data-phase=trackSelect]");
  assert.equal((await state()).gear, id);
  assert.equal((await state()).foil, gold);
  report.gear.push(await save());
  await p.tap("[data-cups]");
}
try {
  await p.goto(base + "?garage=1&kart=2&driver=2");
  await p.tap("[data-cups]");
  await snap("cups");
  let previous = null;
  for (const [id, name, tracks] of tours) {
    if (process.env.CUP && id !== process.env.CUP) continue;
    await series(id, name, tracks, previous);
    previous = id;
  }
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(out + "run.json", JSON.stringify(report, null, 2));
  await browser.close();
}
