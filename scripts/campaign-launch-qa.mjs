import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";

// A fresh Playwright context keeps these fault injections separate from player saves.
const root = process.env.ANTCARTS_URL || "http://127.0.0.1:4175/";
const directory = "test-results/story-guard";
const key = "antcarts:story1";
await mkdir(directory, { recursive: true });
const report = { errors: [], checks: [] };
const snap = (page, name) => page.screenshot({ path: directory + "/" + name + ".jpg", quality: 91, scale: "css" });
async function loaded(page, phase) {
  await page.waitForFunction((screen) =>
    !document.getElementById("loading") && window.antcartsDebug?.().phase === screen, phase, { timeout: 30000 });
}
async function tab(context) {
  const page = await context.newPage();
  page.on("pageerror", e => report.errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") report.errors.push(m.text()); });
  page.on("response", r => { if (r.status() >= 400) report.errors.push(r.url()); });
  await page.goto(root);
  await loaded(page, "menu");
  return page;
}
const launch = page => page.locator(".frequency.is-active [data-do=race]").first();
async function intro(page) {
  await page.tap(".story-entry");
  await launch(page).waitFor({ timeout: 12000 });
  const hero = page.locator(".frequency .fm-preview [data-ready=true] canvas");
  await hero.waitFor();
  const dims = await hero.evaluate(el => ({
    width: el.width, height: el.height, w: el.parentElement.clientWidth, h: el.parentElement.clientHeight,
  }));
  assert.ok(dims.width > 0 && dims.height > 0 && dims.width <= 1.5 * dims.w + 1 && dims.height <= 1.5 * dims.h + 1);
  report.checks.push("Preview " + dims.width + "×" + dims.height + " in " + dims.w + "×" + dims.h + " at 3x DPR");
}
const read = page => page.evaluate(k => localStorage.getItem(k), key);
async function reject(page, reason) {
  const error = page.locator(".frequency.is-active .fm-error").filter({ hasText: reason });
  await error.waitFor({ timeout: 4500 });
  assert.ok(await error.isVisible());
  assert.ok(await error.evaluate(el => {
    const paper = el.closest(".fm-paper")?.getBoundingClientRect();
    const heading = el.parentElement.querySelector("h1, h2")?.getBoundingClientRect();
    const text = el.getBoundingClientRect();
    return paper && heading && text.top >= paper.top && text.bottom <= paper.bottom && text.bottom <= heading.top;
  }), "Failure notice must fit the slip without covering the title");
  assert.equal(await page.evaluate(() => window.antcartsDebug().phase), "story");
}
async function guard() {
  const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-webgl", "--enable-gpu"] });
  try {
    const context = await browser.newContext({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    const stale = await tab(context);
    await intro(stale);
    const main = await tab(context);
    await intro(main);
    await main.evaluate(k => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function(name, value) {
        if (name === k && !window.retry) throw new DOMException("Simulated storage limit", "QuotaExceededError");
        return set.call(this, name, value);
      };
    }, key);
    await launch(main).tap();
    await reject(main, /not saved|storage/i);
    assert.equal(await read(main), null);
    await snap(main, "quota");
    await main.evaluate(() => { window.retry = true; });
    await launch(main).tap();
    await loaded(main, "race");
    const saved = await read(main);
    const active = JSON.parse(saved);
    assert.equal(active.revision, 1);
    assert.equal(active.run.finishes.length, 0);
    assert.equal(active.active.id, await main.evaluate(() => window.antcartsDebug().story.event));
    report.checks.push("Failed write left storage empty and retry opened the first race once");
    const link = new URL(main.url());
    await main.close();

    await stale.bringToFront();
    await launch(stale).tap();
    await reject(stale, /another tab/i);
    assert.equal(await read(stale), saved);
    await snap(stale, "stale");
    report.checks.push("A second tab could not overwrite the active race");
    link.searchParams.set("track", "metro");
    await stale.goto(link.href);
    await loaded(stale, "story");
    assert.equal(await read(stale), saved);
    await launch(stale).waitFor();
    await snap(stale, "wrong-course");
    await launch(stale).tap();
    await loaded(stale, "race");
    assert.equal(await stale.evaluate(() => window.antcartsDebug().trackId), "tokyo");
    assert.equal(await read(stale), saved);
    report.checks.push("A mismatched district returned to Story and resumed the existing Tokyo race");
    const broken = '{"version":30';
    await stale.evaluate(([k, v]) => localStorage.setItem(k, v), [key, broken]);
    await stale.goto(root);
    await loaded(stale, "menu");
    let message = "";
    stale.once("dialog", async dialog => { message = dialog.message(); await dialog.dismiss(); });
    await stale.tap(".story-entry");
    await stale.waitForTimeout(450);
    assert.match(message || await stale.locator("body").innerText(), /unreadable|damaged|newer version/i);
    assert.equal(await read(stale), broken);
    report.checks.push("An unreadable tape was preserved with a visible warning");
  } finally { await browser.close(); }
}
async function safariLayout() {
  const browser = await webkit.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    const p = await tab(context);
    await intro(p);
    await p.waitForTimeout(900);
    await snap(p, "webkit-story");
    await launch(p).tap();
    await loaded(p, "race");
    await p.waitForFunction(() => window.antcartsDebug().speedMps > 12);
    assert.equal(await p.evaluate(() => window.antcartsDebug().trackId), "tokyo");
    assert.ok(await p.locator("[data-pad=stick]").isVisible());
    await snap(p, "webkit-moving");
    report.checks.push("WebKit emulation opened Story and auto-accelerated with the floating stick");
  } finally { await browser.close(); }
}
try {
  if (process.argv[2] !== "webkit") await guard();
  if (process.argv[2] !== "chromium") await safariLayout();
  assert.deepEqual(report.errors, []);
} finally {
  console.log(report);
  await writeFile(directory + "/" + (process.argv[2] || "both") + ".json", JSON.stringify(report, null, 2));
}
