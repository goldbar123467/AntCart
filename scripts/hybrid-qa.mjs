import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const url = process.env.ANTCARTS_URL || "http://127.0.0.1:5174/";
const out = "test-results/hybrid/";
await mkdir(out, { recursive: true });
const b = await chromium.launch({ args: ["--enable-webgl", "--use-angle=d3d11"] });
const p = await b.newPage({ viewport: { width: 940, height: 450 } });
const c = await p.context().newCDPSession(p);
const report = { errors: [], states: {} };
p.on("pageerror", (e) => report.errors.push(String(e)));
p.on("console", (m) => {
  if (m.type() === "error") report.errors.push(m.text());
});
// Simulate a touchscreen laptop using real CDP touches while preserving
// the desktop browser's fine primary pointer and mouse events.
await p.addInitScript(() => {
  Object.defineProperty(navigator, "maxTouchPoints", { get: () => 5 });
  localStorage.setItem("antcarts:graphics", "low");
});
const load = async () => {
  await p.goto(url + "?start=1&track=yuzu");
  await p.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
  await p.evaluate(() => document.fonts.ready);
};
const drag = (type, x) =>
  c.send("Input.dispatchTouchEvent", { type: "touch" + type, touchPoints: x ? [{ x, y: 309, id: 5 }] : [] });
const state = async (key) => {
  const s = await p.evaluate(() => ({
    ...window.antcartsDebug().pad,
    hint: document.querySelector(".keys b")?.textContent,
    stick: !!document.querySelector(".stick-zone")?.offsetWidth,
    arrows: !!document.querySelector(".split")?.offsetWidth,
    lock: !!document.querySelector(".rotate-notice")?.offsetWidth,
  }));
  console.log(key, JSON.stringify(s));
  return (report.states[key] = s);
};
const snap = (key) => p.screenshot({ path: out + "hybrid-" + key + ".jpg", quality: 94 });
try {
  await load();
  assert.equal(await p.evaluate(() => matchMedia("(pointer:fine)").matches), true);
  let pad = await state("fresh");
  assert.ok(pad.stick && !pad.auto);
  await p.keyboard.press("w");
  pad = await state("keys");
  assert.ok(!pad.auto && !pad.stick);
  await drag("Start", 143);
  await drag("Move", 323);
  await p.waitForFunction(() => window.antcartsDebug().pad.axis < -0.95, null, { timeout: 2500 });
  pad = await state("touch");
  assert.equal(pad.hint, "JOYSTICK");
  await snap("touch");
  assert.ok(pad.auto && pad.stick && pad.axis < -0.95);
  await drag("Move", 243);
  await p.waitForFunction(() => Math.abs(window.antcartsDebug().pad.axis) < 0.05, null, { timeout: 2500 });
  pad = await state("neutral");
  assert.ok(Math.abs(pad.axis) < 0.05);
  await drag("Move", 177);
  await p.waitForFunction(() => window.antcartsDebug().pad.axis > 0.75, null, { timeout: 2500 });
  pad = await state("counter");
  assert.ok(pad.axis > 0.75);
  await drag("End");
  await p.mouse.click(470, 220);
  pad = await state("mouse");
  assert.ok(!pad.auto && !pad.stick && !pad.touches);
  assert.equal(pad.hint, "WASD / ARROWS");
  await p.setViewportSize({ width: 450, height: 940 });
  await p.waitForTimeout(240);
  pad = await state("portrait");
  assert.ok(!pad.portrait && !pad.lock && !pad.auto);
  await p.setViewportSize({ width: 940, height: 450 });
  await p.waitForTimeout(240);
  await drag("Start", 135);
  await drag("End");
  await p.evaluate(() => localStorage.setItem("antcarts:arrows", "on"));
  await load();
  pad = await state("reload");
  assert.ok(pad.auto && !pad.stick && pad.arrows);
  assert.equal(pad.hint, "ARROWS");
  await snap("arrows");
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(out + "hybrid.json", JSON.stringify(report, null, 2));
  await b.close();
}
