// Drives with a simulated gamepad: a race, a pause, the settings and a restart.
//   npm run build && npm run preview, then: node scripts/pad-qa.mjs
import { chromium } from "playwright";
import { installPump } from "./pump.mjs";
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:4174/";
const browser = await chromium.launch({ executablePath: process.env.ANTCARTS_CHROMIUM || undefined, args: ["--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [], failures = [];
page.on("pageerror", (e) => errors.push(e.message));
const expect = (ok, what) => { console.log(ok ? "ok  " : "FAIL", what); if (!ok) failures.push(what); };
await page.addInitScript(installPump, { skipDraws: true });
await page.addInitScript(() => {
  const pad = { connected: true, mapping: "standard", timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), vibrationActuator: { playEffect: (t, o) => { window.__rumbles.push(o); return Promise.resolve("complete"); } } };
  window.__rumbles = [];
  window.__asked = 0;
  let there = location.search.includes("early");
  navigator.getGamepads = () => { window.__asked++; return [there ? pad : null]; };
  window.__pad = { plug: () => { there = true; window.dispatchEvent(new Event("gamepadconnected")); }, pull: () => { there = false; window.dispatchEvent(new Event("gamepaddisconnected")); }, hold: (i, v = 1) => { pad.timestamp++; pad.buttons[i] = { value: v, pressed: v > 0 }; }, stick: (x, y) => { pad.timestamp++; pad.axes = [x, y, 0, 0]; } };
});
const ready = () => page.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"), null, { timeout: 60000 });
await page.goto(base + "?track=tokyo&start=1");
await ready();
const race = await page.evaluate(async () => {
  window.__manual = true;
  await new Promise((r) => setTimeout(r, 150));
  const P = window.__pad, d = () => window.antcartsDebug(), run = (n) => { for (let i = 0; i < n; i++) window.__pump(1000 / 60); };
  const tap = (b) => { P.hold(b); run(2); P.hold(b, 0); run(2); };
  const o = {};
  const asked = window.__asked; run(30); o.unasked = window.__asked - asked;
  P.plug(); run(1);
  // Pull the trigger late in the count.
  for (let i = 0; i < 400 && d().countdown > 0.25; i++) run(1);
  P.hold(7); for (let i = 0; i < 60 && d().countdown > 0; i++) run(1);
  o.launch = d().boostTimer;
  run(150); o.speed = d().speedMps; o.straight = d().lateral;
  P.stick(-0.6, 0); run(26); o.axis = d().pad.axis; o.left = d().lateral; P.stick(0, 0); run(80);
  // A drift charges in a bend. Keep to the middle until the road turns.
  for (let i = 0; i < 1500; i++) {
    const s = d(); P.stick(Math.max(-0.7, Math.min(0.7, -s.lateral * 0.22)), 0); run(1);
    if (s.surface === "road" && s.bend > 0.95 && Math.abs(s.steer) > 0.15) break;
  }
  P.stick(-Math.sign(d().steer), 0); P.hold(5); run(45); o.charge = d().drift; P.hold(5, 0); P.stick(0, 0); run(2); o.boost = d().boostTimer;
  o.rumbles = window.__rumbles.length;
  const v = d().speedMps; P.hold(7, 0); P.hold(6); run(40); o.braked = d().speedMps < v - 5; P.hold(6, 0);
  tap(9); o.paused = d().phase; o.focus = [];
  for (const b of [13, 13, 12]) { tap(b); o.focus.push((document.activeElement.dataset.action || document.activeElement.textContent || document.activeElement.id || document.activeElement.tagName).trim().slice(0, 18)); }
  o.help = document.querySelector(".keys").textContent;
  return o;
});
console.log(JSON.stringify(race, null, 1));
await page.evaluate(() => { window.__rasterize = true; window.__pump(16); window.__rasterize = false; });
await page.screenshot({ path: "test-results/pad-paused.png" });
expect(race.unasked === 0, "does not poll before a pad connects");
expect(race.launch > 0.2, "trigger gives a launch boost");
expect(race.speed > 24, "trigger accelerates");
expect(race.axis > 0.4 && race.axis < 0.7 && race.left < race.straight, "stick steers by degrees");
expect(race.charge > 0.4 && race.boost > 0.2, "right bumper drifts and releases a boost");
expect(race.rumbles > 0, "rumbles");
expect(race.braked, "left trigger brakes, also during that boost");
expect(race.paused === "paused", "start pauses");
expect(new Set(race.focus).size > 1, "cross moves through the pause menu");
expect(/START/.test(race.help), "settings show the pad's buttons");
const after = await page.evaluate(() => {
  const P = window.__pad, d = () => window.antcartsDebug(), run = (n) => { for (let i = 0; i < n; i++) window.__pump(1000 / 60); };
  const tap = (b) => { P.hold(b); run(2); P.hold(b, 0); run(2); };
  tap(1); const back = d().phase; tap(9); const again = d().phase; tap(9); const resumed = d().phase;
  P.pull(); run(2);
  return { back, again, resumed, unplugged: d().phase };
});
console.log(JSON.stringify(after));
expect(after.back === "race" && after.again === "paused" && after.resumed === "race", "east and start leave the pause menu");
expect(after.unplugged === "paused", "losing the pad pauses");
await page.goto(base + "?track=tokyo");
await ready();
const menu = await page.evaluate(async () => {
  window.__manual = true;
  const P = window.__pad, run = (n) => { for (let i = 0; i < n; i++) window.__pump(1000 / 60); };
  const tap = (b) => { P.hold(b); run(2); P.hold(b, 0); run(2); };
  await new Promise((r) => setTimeout(r, 150)); P.plug(); run(20);
  const seen = []; const name = () => document.activeElement.textContent.trim().slice(0, 14);
  tap(13); seen.push(name()); tap(13); seen.push(name()); P.stick(0, 1); run(3); P.stick(0, 0); run(3); seen.push(name());
  return { seen, phase: window.antcartsDebug().phase };
});
console.log(JSON.stringify(menu));
expect(new Set(menu.seen).size === 3, "cross and stick move through the title screen");
await page.goto(base + "?track=tokyo&start=1&early");
await ready();
const early = await page.evaluate(async () => {
  window.__manual = true;
  await new Promise((r) => setTimeout(r, 150));
  window.__pad.hold(7);
  for (let i = 0; i < 420; i++) window.__pump(1000 / 60);
  return window.antcartsDebug().speedMps;
});
expect(early > 15, "a pad connected during loading works without another event");
expect(!errors.length, "no page errors " + errors.join(" / "));
await browser.close();
if (failures.length) process.exitCode = 1;
