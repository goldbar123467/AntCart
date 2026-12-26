import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const url = process.env.ANTCARTS_URL || "http://127.0.0.1:5174/";
const out = "test-results/night-tape/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-gpu", "--use-angle=d3d11", "--disable-frame-rate-limit", "--disable-gpu-vsync"],
});
const report = { errors: [], runs: [] };
async function test(track, mobile) {
  const name = track + (mobile ? "-mobile" : "-desktop");
  const p = await browser.newPage({
    viewport: mobile ? { width: 800, height: 360 } : { width: 1440, height: 810 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  p.on("console", (msg) => {
    if (["error", "warning"].includes(msg.type())) report.errors.push(msg.text().slice(0, 450));
  });
  p.on("pageerror", (e) => report.errors.push(String(e)));
  p.on("response", (r) => {
    if (r.status() >= 400) report.errors.push(r.url());
  });
  await p.addInitScript(() => {
    const animate = requestAnimationFrame.bind(window);
    let clock = 0,
      stamp = -1;
    window.requestAnimationFrame = (fn) =>
      animate((t) => {
        if (stamp !== t) {
          stamp = t;
          clock = (clock || t) + (window.frozen ? 0 : 1000 / 12);
        }
        fn(clock);
      });
    window.drawPeak = 0;
    function check() {
      const debug = window.antcartsDebug?.();
      if (debug) window.drawPeak = Math.max(window.drawPeak, debug.calls);
      requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
  });
  const ready = async (phase) =>
    p.waitForFunction(
      (phase) => window.antcartsDebug?.().phase === phase && !document.querySelector("#loading"),
      phase,
      { timeout: 30000 },
    );
  const state = () => p.evaluate(() => window.antcartsDebug());
  const go = async (lap, d) =>
    p.waitForFunction(
      ([lap, d]) => {
        const s = window.antcartsDebug();
        return s.distance >= lap * s.lapLengthMeters + d || s.phase === "results";
      },
      [lap, d],
      { timeout: 40000 },
    );
  const snap = async (label) => {
    await p.evaluate(() => (window.frozen = true));
    try {
      await p.screenshot({ path: out + name + "-" + label + ".jpg", scale: "css", quality: 96 });
    } finally {
      await p.evaluate(() => (window.frozen = false));
    }
  };
  await p.goto(url + "?garage=1&driver=2&kart=2&track=" + track);
  await ready("trackSelect");
  await p.locator("[data-trial]").click();
  await snap("selection");
  await Promise.all([p.waitForURL(/trial=1/), p.locator("[data-launch]").click()]);
  await ready("race");
  assert.equal((await state()).aiSpeeds.length, 0);
  if (!mobile) await p.keyboard.down("w");
  await go(0, 30);
  await p.keyboard.press("Space");
  const start = await state();
  assert.ok(start.tape && !start.tape.ghost);
  assert.equal(start.item, -1);
  await snap("record");
  await go(1, 42);
  const lap1 = await state();
  assert.ok(lap1.tape.pb && lap1.tape.persisted);
  assert.equal(lap1.tape.times.length, 1);
  // Give the recorded kart a few metres. Avoid a rear-view occlusion test.
  if (!mobile) await p.keyboard.up("w");
  await p.keyboard.down("s");
  await p.waitForFunction((t) => window.antcartsDebug().simTime > t, lap1.simTime + 0.84);
  await p.keyboard.up("s");
  if (!mobile) await p.keyboard.down("w");
  await p.waitForFunction(() => window.antcartsDebug().tape.visible, null, { timeout: 13000 });
  await snap("chase");
  const chase = await state();
  await go(1, start.surfaces.flight.start + 25);
  await snap("second");
  if (track === "yuzu") {
    await go(2, 10);
    assert.equal((await state()).finalKick, false);
    await snap("charge");
    await go(2, 49);
    assert.equal((await state()).finalKick, true);
    await snap("pop");
  }
  await ready("results");
  const finish = await state();
  await snap("result");
  assert.equal(finish.tape.times.length, 3);
  assert.equal(finish.boxesTaken, 0);
  assert.equal(finish.tape.pb, Math.round(Math.min(...finish.tape.times) * 60));
  const drawPeak = await p.evaluate(() => window.drawPeak);
  assert.ok(drawPeak < 100);
  const keys = await p.evaluate(() =>
    Object.keys(localStorage).filter(
      (k) => k.includes("gp1:") || k.includes("mixtape:") || k === "antcarts:races",
    ),
  );
  assert.deepEqual(keys, ["antcarts:mixtape:v1:" + track + ":rookie"]);
  await p.locator(".ac-results [data-action=retry]").click();
  await ready("race");
  const retry = await state();
  assert.ok(!retry.tape.times.length && retry.tape.pb === finish.tape.pb);
  await p.reload();
  await ready("race");
  if (!mobile) {
    await p.keyboard.up("w");
    await p.keyboard.down("w");
  }
  await go(0, 95);
  const repeat = await state();
  assert.ok(repeat.tape.ghost && repeat.tape.pb === finish.tape.pb);
  await snap("reload");
  const result = { name, lap1: lap1.tape.times, chase: chase.tape, final: finish.tape, drawPeak, keys };
  report.runs.push(result);
  console.log(JSON.stringify(result));
  await p.close();
}
try {
  for (const track of (process.env.TRACKS || "tokyo,roof,metro,yuzu,onsen,press,ice,loom,tilt").split(","))
    await test(track, track !== "tokyo");
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(out + "results.json", JSON.stringify(report, null, 2));
  await browser.close();
}
