// One profile earns, fits and retains each livery by finishing real races.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.INKS_OUT ?? "test-results/circuit-inks/";
const url = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const browser = await chromium.launch({
  args: [
    "--use-angle=d3d11",
    "--enable-webgl",
    "--enable-gpu",
    "--disable-frame-rate-limit",
    "--disable-gpu-vsync",
  ],
});
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
await mkdir(dir, { recursive: true });
const errors = [],
  awards = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) errors.push(m.text());
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
await page.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, (ws) => {
  ws.onMessage(() => {});
  ws.send(JSON.stringify({ type: "connected" }));
});
await page.addInitScript(() => {
  const raf = requestAnimationFrame.bind(window);
  let clock = 0,
    last = -1,
    seed = 19;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  window.requestAnimationFrame = (f) =>
    raf((t) => {
      if (t !== last) {
        last = t;
        clock = (clock || t) + 1000 / 12;
      }
      f(clock);
    });
});
const capture = (label) => page.screenshot({ path: dir + label + ".jpg", quality: 93 });
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("antcarts:inventory")));
try {
  const awardsByTrack = [
    ["tokyo", "trophy-sushi", "Wasabi Rush"],
    ["roof", "trophy-stereo", "Mixtape 99"],
    ["metro", "trophy-transfer", "Last Transfer"],
    ["yuzu", "trophy-soda", "Six Ton Fizz"],
    ["onsen", "trophy-koi", "Koi Flash"],
    ["press", "trophy-proof", "Proof Zero"],
    ["ice", "trophy-spoon", "Spoon Strike"],
    ["loom", "trophy-silk", "Mutiny Silk"],
    ["tilt", "trophy-shark", "Pool Shark"],
    ["maki", "bento-burn", "Bento Burn"],
  ];
  for (const [track, id, name] of awardsByTrack) {
    await page.goto(url + "?start=1&driver=3&kart=1&track=" + track);
    await page.waitForSelector("body[data-phase=race]");
    await page.keyboard.down("w");
    await page.waitForSelector(".ac-results.is-active", { timeout: 95000 });
    await page.keyboard.up("w");
    await page.waitForTimeout(220);
    await capture(track + "-award");
    const prize = await page.locator(".ac-results .dispatch-roll").getAttribute("data-prize");
    assert.equal(prize, name);
    const before = await state();
    assert.ok(before.ownedCosmetics.includes(id));
    await page.tap(".ac-results [data-action=store]");
    await page.waitForSelector(".ac-store.is-active");
    await page.waitForTimeout(250);
    const badge = page.locator("[data-paint=" + id + "]");
    await badge.scrollIntoViewIfNeeded();
    await capture(track + "-shop");
    await badge.tap();
    assert.equal((await state()).equippedCosmetic, id);
    assert.equal(await badge.getAttribute("aria-pressed"), "true");
    const locked = await page.locator(".ink-ticket[disabled]").count();
    const row = { track, id, prize, owned: before.ownedCosmetics, locked };
    awards.push(row);
    console.log(row);
    assert.equal(locked, awardsByTrack.length - awards.length);
    if (track === "tokyo") {
      for (const [width, height] of [
        [568, 320],
        [390, 844],
        [1440, 810],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(180);
        await capture("shop" + width);
      }
    }
    await page.tap(".ac-store [data-action=back]");
    await page.waitForSelector("body[data-phase=menu]");
    await page.waitForTimeout(260);
    await capture(track + "-fitted");
    await page.goto(url + "?track=" + track + "&driver=3&kart=1");
    await page.waitForSelector("body[data-phase=menu]");
    assert.equal((await state()).equippedCosmetic, id);
    await capture(track + "-reloaded");
  }
  assert.deepEqual(errors, []);
} finally {
  await writeFile(dir + "results.json", JSON.stringify({ awards, errors }, null, 2));
  await browser.close();
}
