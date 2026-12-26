import { joystick } from "./joystick.mjs";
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
const out = "test-results/surfaces/";
await mkdir(out, { recursive: true });
const report = { errors: [], states: {}, runs: [], previews: [] };
const viewport = { width: 1600, height: 900 };
let page;
async function open() {
  page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile });
  page.on("pageerror", (e) => {
    console.error(e.message);
    report.errors.push(e.message);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) report.errors.push(r.url());
  });
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) {
      report.errors.push(m.text());
      console.error(m.text().slice(0, 650));
    }
  });
  await page.addInitScript(() => {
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
  });
}
const state = () => page.evaluate(() => window.antcartsDebug());
async function ready() {
  await page.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
  await page.evaluate(() => document.fonts.ready);
}
async function snap(id) {
  const s = (report.states[id] = await state());
  console.log(
    id,
    s.routeMeters.toFixed(0),
    s.surface,
    s.lateral.toFixed(1),
    s.speedMps.toFixed(1),
    s.flight.lift.toFixed(1),
    s.rings,
    s.onHighLine,
    s.lastLanding,
    s.drift.toFixed(2),
  );
  await page.screenshot({ path: out + id + ".jpg", quality: 95 });
}

const high = process.env.HIGH === "1",
  mobile = process.env.MOBILE === "1";
async function go(distance, label) {
  await page.evaluate(() => (window.freeze = false));
  await page.waitForFunction(
    (d) => {
      const s = window.antcartsDebug();
      if (s.distance >= d || s.phase === "results") {
        window.freeze = true;
        return true;
      }
    },
    distance,
    { timeout: 45000 },
  );
  if (label) await snap(label);
}
async function drive(track, driver, kart) {
  await open();
  if (mobile) {
    await page.setViewportSize({ width: 844, height: 390 });
  }
  const name = track + (high ? "-High" : mobile ? "-Mobile" : "");
  await page.goto(root + "?track=" + track + "&driver=" + driver + "&kart=" + kart + "&start=1");
  await ready();
  const initial = await state();
  const { flight: f, water: w, highLanding } = initial.surfaces;
  const span = f.end - f.start;
  const stick = mobile ? await joystick(page) : null;
  if (!stick) await page.keyboard.down("w");
  assert.equal(initial.trackId, track);
  await page.evaluate((high) => {
    let held = false,
      counter = false,
      prev,
      prevLane = 0;
    const metrics = (window.metrics = {
      transitions: [],
      minimumDeck: 100,
      minCamera: 100,
      maxStep: 0,
      maxDepth: 0,
      prop: 0,
      wing: 0,
      aisWet: 0,
      aisGliding: 0,
      samples: 0,
      maxCalls: 0,
    });
    function sample() {
      const s = window.antcartsDebug();
      if (!window.freeze && s.simTime > 0) {
        metrics.samples++;
        metrics.maxCalls = Math.max(metrics.maxCalls, s.calls);
        metrics.wing = Math.max(s.flight.wing, metrics.wing);
        metrics.prop = Math.max(s.flight.prop, metrics.prop);
        metrics.aisGliding = Math.max(s.botSurfaces.filter((m) => m === "air").length, metrics.aisGliding);
        metrics.aisWet = Math.max(s.botSurfaces.filter((m) => m === "water").length, metrics.aisWet);
        metrics.minimumDeck = Math.min(s.deckClearance, metrics.minimumDeck);
        metrics.minCamera = Math.min(s.camClearance, metrics.minCamera);
        metrics.maxDepth = Math.max(s.depth, metrics.maxDepth);
        if (prev !== s.surface) metrics.transitions.push([s.surface, +s.distance.toFixed(1)]);
        prev = s.surface;
        if (metrics.lastY !== undefined)
          metrics.maxStep = Math.max(metrics.maxStep, Math.abs(metrics.lastY - s.height));
        metrics.lastY = s.height;
        const f = s.surfaces.flight;
        if (high) {
          const u = (s.routeMeters - f.start) / (f.end - f.start);
          const aim = u > 0.04 && u < 0.69;
          const delta = (u < 0.3 ? -1.4 : u < 0.53 ? 3.6 : 4.5) - s.lateral - 2.7 * (s.lateral - prevLane);
          const right = aim && delta > 0.55;
          const left = aim && delta < -0.55;
          if (left !== counter) {
            counter = left;
            dispatchEvent(new KeyboardEvent(left ? "keydown" : "keyup", { code: "KeyA" }));
          }
          if (aim && ((u < 0.3 && u > 0.27) || (u > 0.62 && u < 0.64)))
            (metrics.passes ??= []).push([u, s.lateral, s.flight.lift, s.rings]);
          if (held !== right) {
            held = right;
            dispatchEvent(new KeyboardEvent(right ? "keydown" : "keyup", { code: "KeyD" }));
          }
          prevLane = s.lateral;
        }
      }
      if (s.phase === "race") requestAnimationFrame(sample);
    }
    sample();
  }, high);
  const shots = !process.env.MINIMAL;
  async function air() {
    await go(f.ramp + 3, shots && name + "Ramp");
    await go(f.start + 4, shots && name + "Open");
    if (stick) {
      await go(f.start + 0.28 * span);
      await stick.drag(0, -39);
    }
    if (high) {
      await go(f.start + 0.32 * span);
      await page.keyboard.down("ArrowUp");
    }
    await go(f.start + 0.44 * span, name + "Flight");
    if (stick) await stick.release();
    if (high) {
      await go(f.start + 0.59 * span);
      await page.keyboard.up("ArrowUp");
    }
    await go(f.start + 0.78 * span, shots && name + "Approach");
    await go(f.end + 6, name + "Landed");
    await go(highLanding.end + 4, shots && name + "Rejoin");
  }
  async function water() {
    await go(w.start + 16, shots && name + "Dive");
    await go(w.start + 60, shots && name + "Deep");
    const side = (await state()).lateral < 0 ? "d" : "a";
    if (stick) await stick.drag(side === "a" ? -63 : 63, 0, true);
    else {
      await page.keyboard.down("Shift");
      await page.keyboard.down(side);
    }
    await go(w.start + 79, name + "Drift");
    if (stick) {
      await stick.release();
      await page.locator('[data-pad="drift"]').tap();
    } else {
      await page.keyboard.up(side);
      await page.keyboard.up("Shift");
      await page.keyboard.press("e");
    }
    await go(w.start + 94, shots && name + "Hop");
    await go(w.exitRamp + 8, shots && name + "Surface");
    await go(w.end + 14, name + "Exit");
  }
  if (track === "maki" && shots) {
    await go(8, name + "Grid");
    await go(49, name + "Rail");
    await go(122, name + "Switch");
    await go(183, name + "Tunnel");
    await go(261, name + "Fork");
    await go(391, name + "Wasabi");
  }
  if (track === "tilt" && shots) {
    await go(8,name+"Grid");
    await go(94,name+"Shark");
    await go(174,name+"Clock");
    await go(317,name+"Stadium");
    await go(426,name+"Drop");
  }
  if (track === "loom" && shots) {
    await go(15, name+"Grid");
    await go(76, name+"Wind");
  }
  if (track === "ice" && shots) {
    await go(16, name+"Grid");
    await go(87, name+"Slalom");
    await go(206, name+"Sugar");
    await go(347, name+"Chisel");
    await go(585, name+"Climb");
    await go(742, name+"Summit");
  }
  if (track === "press" && shots) {
    await go(13, name + "Grid");
    await go(90, name + "Press");
    await go(309, name + "Fold");
    await go(557, name + "Bend");
    await go(715, name + "Works");
  }
  if (f.start < w.start) {
    if (track === "yuzu" && shots) {
      await go(25, name + "Pier");
      await go(220, name + "Quay");
    }
    await air();
    if (track === "yuzu" && shots) await go(695, name + "Cut");
    await water();
  } else {
    if (track === "onsen" && shots) {
      await go(12, name + "Grid");
      await go(91, name + "Kiln");
    }
    await water();
    if (track === "onsen" && shots) {
      await go(446, name + "Bridge");
      await go(725, name + "Pass");
      await go(920, name + "Sky");
    }
    await air();
  }
  await go(initial.lapLengthMeters + 6);
  const s = await state(),
    metrics = await page.evaluate(() => window.metrics);
  report.runs.push({ track, driver, kart, metrics, clean: s.clean, high: s.upperCount, lap: s.lap });
  console.log(track, JSON.stringify(report.runs.at(-1)));
  assert.equal(s.lap, 1);
  assert.ok(metrics.maxCalls > 0 && metrics.maxCalls < 100, "Over draw budget " + metrics.maxCalls);
  assert.ok(s.flights === 1 && s.landings === 1 && s.dips === 1 && s.exits === 1);
  assert.ok(metrics.minimumDeck >= -1e-6 && metrics.minCamera > 1.6 && metrics.maxDepth > 8);
  assert.ok(metrics.prop === 1 && metrics.wing === 1 && metrics.aisGliding > 0 && metrics.aisWet > 0);
  if (high) assert.ok(s.upperCount === 1, "Missed high deck on " + track);
  await page.close();
}
try {
  for (const track of (process.env.TRACKS ?? "tokyo,roof,metro,yuzu,onsen,press,ice,loom,tilt,maki").split(",")) {
    const [driver, kart] = { tokyo: [3, 1], roof: [2, 2], metro: [1, 4], yuzu: [3, 1], onsen: [2, 2], press: [3, 1], ice: [3,1], loom: [0,2], tilt: [2,4], maki: [3,1] }[track];
    await drive(track, driver, Number(process.env.KART ?? kart));
  }
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(
    out + (high ? "high" : mobile ? "mobile" : "race") + ".json",
    JSON.stringify(report, null, 2),
  );
  await browser.close();
}
