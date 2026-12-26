// Fresh profile. Drive actual races via the floating stick, then equip each
// earned trail and take it into the following district. The clock steps
// between gestures, so these are progression checks, not frame benchmarks.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { joystick } from "./joystick.mjs";

const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const out = process.env.TRAILS_OUT ?? "test-results/trails/";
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
const report = { errors: [], races: [] };
const awards = {
  tokyo: "Bone Rush",
  roof: "Beat Skip",
  metro: "Rail Punch",
  yuzu: "Peel Out",
  onsen: "Koi Thread",
  press: "Panel Riot",
  ice: "Razor Flake",
  loom: "Kite Bite",
  tilt: "Extra Ball",
};
await mkdir(out, { recursive: true });
p.on("pageerror", (e) => report.errors.push(String(e)));
p.on("console", (m) => {
  if (["warning", "error"].includes(m.type())) report.errors.push(m.text());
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
  let now = 0,
    last = -1,
    seed = 19;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  window.stopAt = -5;
  window.peak = 0;
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      if (t !== last) {
        const s = window.antcartsDebug?.();
        if (s && s.phase === "race") window.peak = Math.max(window.peak, s.calls);
        if (s && (s.distance >= window.stopAt || s.phase === "results")) window.frozen = true;
        if (!window.frozen) now = (now || t) + 1000 / 12;
        last = t;
      }
      cb(now);
    });
});
const state = () => p.evaluate(() => window.antcartsDebug());
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem("antcarts:trails")));
const snap = (label) => p.screenshot({ path: out + label + ".jpg", quality: 94 });
async function go(meters) {
  await p.evaluate((d) => {
    window.stopAt = d;
    window.frozen = false;
  }, meters);
  await p.waitForFunction(() => window.frozen, null, { timeout: 90000 });
  return state();
}

async function drift(stick, at) {
  const begin = await go(at);
  await stick.drag(begin.lateral > 0 ? -62 : 62, 0, true);
  const held = await go(at + 28);
  await stick.release();
  const s = await go(at + 33);
  console.log("drift", at, held.surface, held.drift, s.trail);
}

const cdp = await p.context().newCDPSession(p);
const finger = (type, dx = 0, dy = 0) =>
  cdp.send("Input.dispatchTouchEvent", {
    type: "touch" + type,
    touchPoints: type === "End" ? [] : [{ x: 170 + dx, y: 247 + dy, id: 6 }],
  });

// Follow the guide rings using horizontal deflection and an upward pull.
async function aim(track, f) {
  const air = track === "roof";
  let s = await go(air ? f.start + 4 : 143);
  const span = f.end - f.start;
  let prev = s.lateral,
    clock = s.simTime,
    dx = 0,
    dy = 0,
    seen = false;
  await finger("Start");
  while (s.routeMeters < (air ? f.start + 0.69 * span : 282) && (air || s.koi.next < 3)) {
    const u = (s.routeMeters - f.start) / span;
    const lane = air ? (u < 0.3 ? -1.4 : u < 0.5 ? 3.6 : 5) : s.koi.stations[s.koi.next].lane;
    const error = lane - s.lateral - (0.3 * (s.lateral - prev)) / Math.max(0.01, s.simTime - clock);
    const x =
      Math.abs(error) < 0.38 ? 0 : Math.round(Math.sign(error) * Math.min(58, 11 + 7.4 * Math.abs(error)));
    const y = air && u >= 0.32 && u < 0.59 ? -37 : 0;
    if (dx !== x || dy !== y) {
      dx = x;
      dy = y;
      await finger("Move", x, y);
    }
    if (!seen && (air ? u >= 0.41 : s.koi.hits >= 2)) {
      await snap(track + "-stick");
      if (air) {
        assert.match(await p.locator(".flight-dial small").innerText(), /HIGH|LIFT/);
        assert.ok(await p.locator(".pad-origin .pitch-cues").isVisible());
      }
      seen = true;
    }
    prev = s.lateral;
    clock = s.simTime;
    s = await go(s.routeMeters + 1.3);
  }
  await finger("End");
  console.log(track, s.lateral, s.rings, s.onHighLine, s.koi?.hits);
}

async function ink(lap, length) {
  const base = lap * length;
  const line = [
    [-4.4, 4.4, -4.4],
    [4.4, -4.4, 4.4],
    [0, 5, -5],
  ][lap];
  let s = await go(base + 14);
  let prev = s.lateral,
    clock = s.simTime,
    dx = 0;
  await finger("Start");
  while (s.routeMeters < 236 && s.press.next < 3) {
    const i = s.press.next;
    const error = line[i] - s.lateral - (0.3 * (s.lateral - prev)) / Math.max(0.01, s.simTime - clock);
    const x =
      Math.abs(error) < 0.38 ? 0 : Math.round(Math.sign(error) * Math.min(66, 11 + 7.4 * Math.abs(error)));
    if (x !== dx) {
      dx = x;
      await finger("Move", x);
    }
    prev = s.lateral;
    clock = s.simTime;
    s = await go(s.distance + 2.6);
    if (s.press.next !== i) {
      console.log("ink", lap + 1, i, s.lateral.toFixed(2), s.press.coverage, s.press.prints);
      await snap("ink-" + (lap + 1) + "-" + i);
    }
  }
  await finger("End");
  assert.equal(s.press.mask, 7);
  assert.equal(s.press.prints, lap + 1);
  assert.ok(s.boostTimer > 2);
  if (lap === 2) assert.ok(s.finalKick);
}

async function carve(stick, lap, length) {
  const base = lap * length;
  let s;
  for (const start of [52, 131, 224, 300]) {
    s = await go(base + start);
    await stick.drag(s.lateral > 0 ? -41 : 41, 0, true);
    const held = await go(base + start + 29);
    await snap("ice-" + lap + "-carve-" + start);
    await stick.release();
    s = await go(base + start + 38);
    console.log("shave", lap + 1, start, held.drift.toFixed(3), s.shave.scoops, s.shave.launches);
    if (s.shave.scoops === 2) break;
  }
  assert.equal(s.shave.launches, lap + 1);
  assert.ok(s.shave.wave.life > 0 && s.boostTimer > 1.4);
  if (lap === 2) assert.ok(s.finalKick && s.shave.wave.width > 7);
  await snap("ice-" + lap + "-wave");
  if (process.env.ICE_GP) {
    const after = await go(s.distance + 40);
    console.log("wave", lap + 1, after.shave.hits, after.shave.shattered);
    await snap("ice-" + lap + "-front");
  }
}

async function whiskers(f, lap, length) {
  const start = lap * length;
  let s = await go(start + f.start - 16);
  const a = s.sailRun.targets,
    trace = [],
    prefix = "loom-" + lap;
  let prev = s.lateral,
    clock = s.simTime,
    next = 0;
  const marks = [f.start - 11, a[0].d - 20, a[0].d - 7, a[1].d - 29, a[1].d - 8, a[1].d + 9];
  await finger("Start");
  while (s.routeMeters < f.start + (f.end - f.start) * 0.68) {
    const goal = s.routeMeters < a[0].d + 1 ? a[0].lane : s.routeMeters < a[1].d + 1 ? a[1].lane : 5;
    const dx = goal - s.lateral - (0.31 * (s.lateral - prev)) / Math.max(0.01, s.simTime - clock);
    const x = Math.abs(dx) < 0.33 ? 0 : Math.round(Math.sign(dx) * Math.min(49, 12 + 7.6 * Math.abs(dx)));
    const y = s.routeMeters < a[1].d + 1 ? -57 : 0;
    await finger("Move", x, y);
    if (s.routeMeters >= marks[next]) {
      if (next === 1 || next === 3)
        assert.equal(await p.locator(".pad-origin").getAttribute("data-pitch"), "lift");
      await snap(prefix + "-silk-" + next++);
    }
    trace.push([
      s.routeMeters,
      s.lateral,
      s.flight.lift,
      s.flight.pitch,
      s.rings,
      s.sailRun.hits,
      s.pad.pitch,
    ]);
    prev = s.lateral;
    clock = s.simTime;
    s = await go(s.distance + 1.2);
  }
  await finger("End");
  s = await go(start + f.end + 12);
  assert.equal(s.pad.pitch, 0);
  assert.equal(await p.locator(".pad-origin").isHidden(), true);
  await snap(prefix + "-bank");
  (report.silk ??= []).push({ lap, trace, run: s.sailRun, landing: s.lastLanding });
  console.log("sail", lap, s.sailRun.hits, s.sailRun.banks, s.lastLanding, s.sailRun.boost);
  assert.equal(s.sailRun.hits, 2);
  assert.equal(s.sailRun.banks, lap + 1);
  return go(start + f.end + 46);
}

async function jackpot(lap, length) {
  const start = lap * length;
  let s = await go(start + 25);
  const trace = [],
    prefix = "tilt-" + lap;
  let prev = s.lateral,
    clock = s.simTime,
    next = 0;
  const marks = [31, 73, 95, 101, 119, 172, 196, 223, 291, 318];
  await finger("Start");
  while (s.routeMeters < 328) {
    const row = s.pinball.rows[s.pinball.next];
    const goal = row ? (row.twin ? 1 : Math.sign(row.lane)) * 4.1 : 0;
    const dx = goal - s.lateral - (0.31 * (s.lateral - prev)) / Math.max(0.01, s.simTime - clock);
    const x = Math.abs(dx) < 0.2 ? 0 : Math.round(Math.sign(dx) * Math.min(48, 12 + 7.7 * Math.abs(dx)));
    await finger("Move", x, 0);
    if (s.routeMeters >= marks[next]) await snap(prefix + "-" + marks[next++]);
    trace.push([s.routeMeters, s.lateral, row?.lane, s.pinball.grazes, s.pinball.hits, s.pad.axis]);
    prev = s.lateral;
    clock = s.simTime;
    s = await go(s.distance + 1.3);
  }
  await finger("End");
  (report.tilt ??= []).push({ lap, trace, bank: s.pinball });
  console.log("graze", lap, s.pinball.grazes, s.pinball.hits, s.pinball.total, s.pinball.paid);
  assert.ok(s.pinball.grazes >= 2);
}

async function tiltRoute(lap, length) {
  const offset = lap * length,
    prefix = "tilt-" + lap;
  let s = await go(offset + 642);
  await finger("Start");
  await finger("Move", -64, 0);
  while (s.lateral > -8.3 && s.routeMeters < 672) s = await go(s.distance + 1.45);
  await finger("End");
  s = await go(offset + 731);
  await snap(prefix + "-drain");
  assert.ok(s.shortcut);
  await go(offset + 960);
  await finger("Start");
  await finger("Move", 0, -55);
  s = await go(offset + 1010);
  await finger("Move", 64, -46);
  while (s.lateral < 4.6 && s.routeMeters < 1039) s = await go(s.distance + 1.45);
  await finger("End");
  s = await go(offset + 1090);
  await snap(prefix + "-upper");
  console.log("Drain + deck", lap, s.rank, s.rings, s.onHighLine, s.lastLanding);
  (report.routes ??= []).push({
    lap,
    rank: s.rank,
    rings: s.rings,
    upper: s.onHighLine,
    landing: s.lastLanding,
  });
  assert.ok(s.onHighLine && s.lastLanding === "clean");
}

async function race(track, previous) {
  const trial =
    track !== "tokyo" &&
    !(track === "ice" && process.env.ICE_GP) &&
    !(track === "loom" && process.env.LOOM_GP) &&
    !(track === "tilt" && process.env.TILT_GP)
      ? "&trial=1"
      : "";
  await p.goto(base + "?start=1&driver=3&kart=1&track=" + track + trial);
  await p.waitForFunction(() => window.frozen && !document.querySelector("#loading"));
  const initial = await state();
  assert.equal(initial.trail.equipped, previous);
  assert.equal(initial.trail.ready, false);
  const f = initial.surfaces.flight,
    w = initial.surfaces.water;
  const stick = await joystick(p);
  for (const [width, height] of [
    [568, 320],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(90);
    const layout = await p.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect();
      const dial = rect(".flight-dial");
      return {
        name: document.querySelector(".flight-dial span").textContent,
        gapLeft: dial.left - rect(".arcade-hud").right,
        gapRight: rect(".speed-gauge").left - dial.right,
      };
    });
    await snap(track + "-objective-" + width);
    assert.equal(layout.name, awards[track]);
    assert.ok(layout.gapLeft > 0 && layout.gapRight > 0, JSON.stringify(layout));
  }
  switch (track) {
    case "tilt":
      await jackpot(0, initial.lapLengthMeters);
      await go(380);
      break;
    case "loom":
      await whiskers(f, 0, initial.lapLengthMeters);
      break;
    case "tokyo":
      // An AI hit can cancel a release. Try the next open corner.
      for (const d of [55, 200, 295, 610, 930, 1090]) {
        await drift(stick, d);
        if ((await state()).trail.ready) break;
      }
      if ((await state()).surface === "water") await go(w.end + 16);
      break;
    case "metro":
      await drift(stick, w.start + 52);
      await go(w.end + 12);
      break;
    case "roof":
      await aim(track, f);
      await go(f.end + 40);
      break;
    case "yuzu":
      await go(f.start + 8);
      await p.locator("[data-pad=drift]").tap();
      await go(f.start + 19);
      await snap(track + "-trick");
      await go(f.end + 40);
      break;
    case "ice":
      await carve(stick, 0, initial.lapLengthMeters);
      break;
    case "press":
      await ink(0, initial.lapLengthMeters);
      break;
    case "onsen":
      await aim(track, f);
      await go(w.end + 10);
      break;
  }
  const banked = await state();
  console.log(track, banked.trail, banked.koi?.hits, banked.lastLanding, banked.pad.tricks);
  await snap(track + "-banked");
  assert.equal(await p.locator(".flight-dial small").textContent(), "FINISH TO CLAIM");
  assert.ok(banked.trail.ready);
  assert.ok(!(await save())?.owned.includes(track), "Claim only at finish");
  if (process.env.PRACTICE) return null;
  if (track === "press") {
    await ink(1, initial.lapLengthMeters);
    await ink(2, initial.lapLengthMeters);
  }
  if (track === "ice") {
    await carve(stick, 1, initial.lapLengthMeters);
    await carve(stick, 2, initial.lapLengthMeters);
  }
  if (track === "loom") {
    await whiskers(f, 1, initial.lapLengthMeters);
    await whiskers(f, 2, initial.lapLengthMeters);
  }
  if (track === "tilt") {
    if (process.env.TILT_COMBO) await tiltRoute(0, initial.lapLengthMeters);
    await jackpot(1, initial.lapLengthMeters);
    if (process.env.TILT_COMBO) await tiltRoute(1, initial.lapLengthMeters);
    await jackpot(2, initial.lapLengthMeters);
    if (process.env.TILT_COMBO) await tiltRoute(2, initial.lapLengthMeters);
  }
  const result = await go(Infinity);
  assert.equal(result.lap, 3);
  await p.waitForSelector(".ac-results.is-active");
  await p.waitForTimeout(180);
  await snap(track + "-result");
  const prize = await p.locator(".dispatch-roll[data-trail-prize]").getAttribute("data-trail-prize");
  assert.equal(prize, awards[track]);
  if (track === "tilt") {
    assert.ok(result.pinball.total >= 6);
    assert.equal(
      result.pinball.paid,
      process.env.TILT_GP
        ? report.tilt.reduce((n, t) => n + (t.bank.grazes === 3 ? (t.lap === 2 ? 60 : 30) : 0), 0)
        : 0,
    );
    if (process.env.TILT_GP)
      assert.equal(
        await p.locator(".ac-results.is-active .dispatch-roll").getAttribute("data-prize"),
        "Pool Shark",
      );
    else assert.equal(result.pinball.paid, 0);
  }
  if (track === "loom" && process.env.LOOM_GP)
    assert.equal(
      await p.locator(".ac-results.is-active .dispatch-roll").getAttribute("data-prize"),
      "Mutiny Silk",
    );
  if (track === "ice" && process.env.ICE_GP) {
    report.shave = result.shave;
    assert.equal(result.shave.launches, 3);
    assert.equal(
      await p.locator(".ac-results.is-active .dispatch-roll").getAttribute("data-prize"),
      "Spoon Strike",
    );
  }
  assert.ok((await save()).owned.includes(track));
  await p.tap(".ac-results [data-action=store]");
  await p.waitForSelector(".ac-store.is-active");
  if (track === "tokyo") {
    await p.tap("[data-shelf=parts]");
    await p.tap("[data-paint=trophy-sushi]");
  }
  await p.tap("[data-shelf=trails]");
  const badge = p.locator("[data-trail=" + track + "]");
  await badge.tap();
  assert.equal((await save()).equipped, track);
  assert.equal(await badge.getAttribute("aria-pressed"), "true");
  await snap(track + "-shop");
  await badge.tap();
  assert.equal((await save()).equipped, null);
  await badge.tap();
  await p.tap(".ac-store [data-action=back]");
  await p.waitForSelector("body[data-phase=menu]");
  assert.equal((await state()).trail.equipped, track);
  if ((await save()).owned.includes("tokyo")) {
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.getItem("antcarts:inventory")).equippedCosmetic),
      "trophy-sushi",
    );
  }
  const peak = await p.evaluate(() => window.peak);
  assert.ok(peak > 0 && peak < 100);
  report.races.push({ track, previous, prize, peak, time: result.simTime, saved: await save() });
  console.log(track, prize, peak, result.simTime);
  return track;
}

try {
  let previous = null;
  const tracks = process.env.TRACKS?.split(",") ?? Object.keys(awards);
  for (const track of tracks) previous = await race(track, previous);
  if (previous) {
    await p.reload();
    await p.waitForFunction(() => window.frozen);
    const reloaded = await state();
    assert.equal(reloaded.trail.equipped, previous);
    if (["press", "ice", "loom", "tilt"].includes(previous)) {
      const label =
        previous === "tilt"
          ? "extra-ball"
          : previous === "loom"
            ? "kite-bite"
            : previous === "press"
              ? "panel-riot"
              : "razor-flake";
      const air = reloaded.surfaces.flight;
      if (previous === "tilt") {
        assert.equal((await go(reloaded.surfaces.water.start + 94)).flight.prop, 1);
        await snap(label + "-hydro");
      }
      const wing = await go(air.start + 0.38 * (air.end - air.start));
      assert.equal(wing.flight.wing, 1);
      await snap(label + "-wings");
      if (previous !== "tilt") {
        const wet = await go(reloaded.surfaces.water.start + 94);
        assert.equal(wet.flight.prop, 1);
        await snap(label + "-hydro");
      }
    }
  }
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(out + "trails.json", JSON.stringify(report, null, 2));
  await browser.close();
}
