import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const url = process.env.ANTCARTS_URL || "http://127.0.0.1:4175/";
const out = "test-results/devices/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ["--enable-gpu", "--enable-webgl", "--use-angle=d3d11"] });
const page = await browser.newPage({
  viewport: { width: 800, height: 360 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
});
page.setDefaultTimeout(9000);
const c = await page.context().newCDPSession(page);
const report = { errors: [], shots: {} };
page.on("pageerror", (e) => report.errors.push(String(e)));
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) report.errors.push(m.text().slice(0, 350));
});
page.on("response", (r) => {
  if (r.status() >= 400) report.errors.push(r.url());
});
await page.addInitScript(() => {
  localStorage.setItem(
    "antcarts:inventory",
    JSON.stringify({ powerupStock: { "powerup-sugar-cube-boost": 10 } }),
  );
  localStorage.setItem("antcarts:graphics", "low");
  let n = 0x170;
  Math.random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  window.padLog = [];
  for (const name of ["pointerup", "pointerdown", "pointercancel"])
    window.addEventListener(name, (e) => window.padLog.push([e.type, e.pointerId, e.isTrusted]));
});
const state = () => page.evaluate(() => window.antcartsDebug());
const snap = async (key) => {
  let s = await state();
  report.shots[key] = {
    mode: s.surface,
    d: s.routeMeters,
    quality: s.quality,
    calls: s.calls,
    pad: s.pad,
    drift: s.drift,
    speed: s.speedMps,
    items: s.combat[0].fired,
  };
  await page.screenshot({ path: out + key + ".jpg", quality: 96, scale: "css" });
  console.log(key, s.surface, s.routeMeters.toFixed(1), s.pad.touches, s.drift, s.calls, s.speedMps);
};
const load = async (q) => {
  await page.goto(url + q);
  await page.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
  await page.evaluate(() => document.fonts.ready);
};
async function hit(action, id = 1) {
  const box = await page.locator('[data-pad="' + action + '"]').boundingBox();
  assert.ok(
    box &&
      box.width >= 48 &&
      box.height >= 48 &&
      box.x >= 20 &&
      box.y >= 20 &&
      box.x + box.width <= 780 &&
      box.y + box.height <= 340,
    action + " " + JSON.stringify(box),
  );
  return { x: box.x + box.width * 0.5, y: box.y + box.height * 0.5, id };
}
const touch = (type, ...touchPoints) =>
  c.send("Input.dispatchTouchEvent", { type: "touch" + type, touchPoints });
const go = (d) => page.waitForFunction((d) => window.antcartsDebug().distance > d, d, { timeout: 48000 });
const empty = async () => {
  const { pad } = await state();
  assert.ok(!pad.touches && !pad.axis && !pad.pitch && !pad.braking && !pad.drifting);
};
try {
  await load("?start=1");
  await snap("grid");
  await go(7);
  const start = { x: 143, y: 251, id: 1 },
    move = { x: 83, y: 238, id: 1 };
  const drift = await hit("drift", 2),
    item = await hit("item", 3);
  await hit("brake");
  await hit("cycle");
  await touch("Start", start);
  await touch("Move", move);
  await touch("Start", move, drift);
  await page.waitForTimeout(190);
  await touch("Start", move, drift, item);
  await page.waitForTimeout(115);
  const triple = await state();
  await snap("three-fingers");
  // Check the banner while the item that earned it is still active. Settings
  // and orientation changes may exceed the four-second toast lifetime.
  await page.waitForTimeout(180);
  const message = await page.locator(".ac-toast.is-visible").boundingBox();
  const gauge = await page.locator(".speed-gauge").boundingBox();
  assert.ok(message && gauge && message.y >= gauge.y + gauge.height, "Achievement obscured MPH");
  assert.ok(
    triple.pad.touches === 3 &&
      triple.pad.axis > 0.6 &&
      triple.pad.drifting &&
      triple.drift > 0 &&
      triple.combat[0].fired === 1,
  );
  await touch("Cancel");
  await empty();
  await touch("Start", start);
  await touch("Move", { ...start, x: 369, y: 176 });
  await touch("End");
  await empty();
  const view = await page.evaluate(() => [scrollX, scrollY, visualViewport.scale]);
  assert.deepEqual(view, [0, 0, 1]);
  report.events = await page.evaluate(() => window.padLog);
  await page.waitForTimeout(450);
  await page.locator(".pit").tap();
  await page.waitForTimeout(200);
  console.log("pause", (await state()).phase, await page.evaluate(() => window.padLog.slice(-3)));
  await page.selectOption("[aria-label=Graphics]", "high");
  await page.locator("label[for=opt-arrows]").tap();
  await page.locator("label[for=opt-haptics]").tap();
  await page.locator("label[for=opt-meters]").tap();
  await page.waitForTimeout(450);
  await snap("settings");
  await page.locator("[data-action=resume]").first().tap();
  assert.equal((await state()).quality.dpr, 1.5);
  await touch("Start", await hit("right"));
  await page.waitForTimeout(105);
  assert.equal((await state()).pad.axis, -1);
  await snap("split");
  await touch("End");
  await empty();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.waitForTimeout(200);
  const before = await state();
  await snap("rotate");
  assert.equal((await state()).simTime, before.simTime);
  assert.ok(before.pad.portrait);
  await page.setViewportSize({ width: 800, height: 360 });
  await page.waitForTimeout(250);
  assert.ok((await state()).simTime > before.simTime);
  await page.evaluate(() => {
    localStorage.setItem("antcarts:arrows", "off");
    localStorage.setItem("antcarts:meters", "off");
  });
  await load("?track=roof&start=1&driver=2&kart=2");
  await go(139);
  await touch("Start", start);
  const up = { ...start, x: 120, y: 192 };
  await touch("Move", up);
  await touch("Start", up, await hit("drift", 2));
  await page.waitForTimeout(220);
  assert.ok((await state()).pad.pitch < -0.6);
  assert.equal(await page.locator(".pad-origin").getAttribute("data-pitch"), "lift");
  await snap("trick");
  await touch("End");
  await go(192);
  await snap("low-glide");
  const pivot = { ...start, x: 128, y: 174 };
  await touch("Start", pivot);
  await touch("Move", { ...pivot, y: 236 });
  await page.waitForTimeout(90);
  assert.ok((await state()).pad.pitch > 0.7);
  assert.equal(await page.locator(".pad-origin").getAttribute("data-pitch"), "dive");
  await snap("low-dive");
  await touch("End");
  await empty();
  await go(264);
  await snap("trick-landing");
  assert.equal((await state()).pad.tricks, 1);
  await go(918);
  await touch("Start", start);
  await touch("Move", move);
  await touch("Start", move, await hit("drift", 2));
  await page.waitForTimeout(400);
  await snap("low-drift");
  await touch("End");
  await empty();
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(out + "touch.json", JSON.stringify(report, null, 2));
  await browser.close();
}
