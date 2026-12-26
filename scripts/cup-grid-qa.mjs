// Preview the final countdown at each size using a resumed local tour.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const out = "test-results/cup-grid/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-webgl", "--enable-gpu"] });
const report = { errors: [], sizes: [] };
try {
  for (const [width, height, id, track] of [
    [568, 320, "pirate", "metro"], [640, 360, "fold", "press"], [667, 375, "rip", "tilt"],
    [844, 390, "pirate", "metro"], [1024, 768, "fold", "press"], [1440, 900, "rip", "tilt"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 1200, hasTouch: width < 1200 });
    page.on("pageerror", (e) => report.errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") report.errors.push(m.text()); });
    await page.addInitScript((id) => {
      const run = { id, kart: 1, driver: 3, seed: 31, mode: "pro", finishes: ["10234567", "20134567"] };
      localStorage.setItem("antcarts:cups1", JSON.stringify({ active: { [id]: run } }));
    }, id);
    await page.goto(base + "?cup=" + id + "&field=31&round=3&course=pro&start=1&driver=3&kart=1&track=" + track);
    await page.waitForSelector(".cup-slate:not([hidden])", { timeout: 8000 });
    await page.waitForFunction(() => !document.querySelector("#loading"));
    const data = await page.evaluate(() => {
      const card = document.querySelector(".cup-slate");
      const r = card.getBoundingClientRect();
      const hits = [".arcade-hud", ".pit", ".flight-dial", ".speed-gauge", ".mini-map", ".pad button"]
        .flatMap((selector) => Array.from(document.querySelectorAll(selector)))
        .filter((node) => {
          const j = node.getBoundingClientRect();
          return j.width && j.height && r.right > j.left && r.left < j.right && r.bottom > j.top && r.top < j.bottom;
        });
      return { text: card.textContent, left: r.left, right: r.right, bottom: r.bottom, hits: hits.map((n) => n.className) };
    });
    report.sizes.push({ width, height, ...data });
    await page.screenshot({ path: out + width + ".jpg", quality: 93 });
    await page.waitForSelector(".cup-slate[hidden]", { state: "attached", timeout: 5000 });
    await page.waitForFunction(() => window.antcartsDebug().simTime > 0.2);
    assert.match(await page.locator(".arcade-hud").innerText(), /CUP/i);
    assert.match(data.text, /You 18.*Jet 19/);
    assert.ok(data.left > 20 && data.right < width - 20 && data.bottom < height / 2);
    assert.deepEqual(data.hits, []);
    await page.close();
    console.log(width, height, data.text.trim(), data.hits);
  }
  assert.deepEqual(report.errors, []);
} finally {
  await browser.close();
  await writeFile(out + "slates.json", JSON.stringify(report, null, 2));
}
