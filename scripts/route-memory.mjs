import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:4175/";
const output = "test-results/devices/";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ args: ["--enable-webgl", "--use-angle=d3d11", "--enable-gpu"] });
const page = await browser.newPage({
  viewport: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 3,
});
page.setDefaultTimeout(9500);
const c = await page.context().newCDPSession(page);
const tour = (process.env.TRACKS || "tokyo,roof").split(",");
const trail = process.env.TRAIL;
const gear = process.env.GEAR;
const results = { tour, trail, gear, errors: [], series: [] };
page.on("pageerror", (e) => results.errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error" || (m.type() === "warning" && !/CONTEXT_LOST/i.test(m.text())))
    results.errors.push(m.text().slice(0, 330));
});
if (gear) {
  await page.addInitScript(({ id, gold }) => {
    localStorage.setItem("antcarts:cups1", JSON.stringify({ owned: [id], gold, equipped: id, active: {} }));
  }, { id: gear, gold: process.env.FOIL ? [gear] : [] });
}
if (trail) {
  await page.addInitScript((id) => {
    localStorage.setItem("antcarts:trails", JSON.stringify({ owned: [id], equipped: id }));
  }, trail);
}
await page.addInitScript(() => {
  let n = 0x170;
  Math.random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
});
const ready = async (phase, id) => {
  await page.waitForFunction(
    ([phase, id]) =>
      window.antcartsDebug &&
      !document.querySelector("#loading") &&
      window.antcartsDebug().phase === phase &&
      (!id || window.antcartsDebug().trackId === id),
    [phase, id],
  );
  await page.waitForTimeout(670);
};
async function record(key) {
  await c.send("HeapProfiler.collectGarbage");
  const heap = await c.send("Runtime.getHeapUsage"),
    dom = await c.send("Memory.getDOMCounters");
  const { resources, calls, phase, trackId } = await page.evaluate(() => window.antcartsDebug());
  console.log(
    key,
    phase,
    trackId,
    calls,
    resources,
    dom.documents,
    Math.round(((heap.usedSize + heap.backingStorageSize) / 1048576) * 10) / 10,
  );
  // Chromium counts each decoded SVG ticket as a document. A fresh
  // garage must still have exactly one frame plus its unique SVGs.
  const svgTickets = await page.evaluate(() => {
    const photos = Array.from(document.querySelectorAll(".g-routes [data-track]"), (button) =>
      button.style.getPropertyValue("--photo"),
    );
    return new Set(photos.filter((value) => value.includes(".svg"))).size;
  });
  results.series.push({ key, phase, trackId, calls, resources, heap, dom, svgTickets, frames: page.frames().length });
  assert.ok(calls < 100);
}
async function press(selector) {
  await page.locator(selector).first().tap();
}
async function enter(track) {
  await press("[data-track=" + track + "]");
  await press("[data-launch]");
  await ready("race", track);
  if (gear) assert.equal(await page.evaluate(() => window.antcartsDebug().gear), gear);
  if (gear && process.env.FOIL) assert.equal(await page.evaluate(() => window.antcartsDebug().foil), true);
  if (trail) assert.equal(await page.evaluate(() => window.antcartsDebug().trail.equipped), trail);
  await record("grid");
}
async function back() {
  await press(".pit");
  await ready("paused");
  await press("[data-action=quit]");
  await ready("menu");
  await press("[data-action=circuit]");
  await ready("trackSelect");
}
try {
  await page.goto(base + "?garage=1");
  await ready("trackSelect");
  await record("start");
  for (let i = 0; i < 3; i++) {
    for (const track of tour) {
      await enter(track);
      await back();
    }
    await record("returned");
    await enter(tour.at(-1));
    await back();
    await record("local");
  }
  const visits = results.series.filter((x) => x.key === "returned");
  assert.ok(visits.at(-1).heap.usedSize < visits[0].heap.usedSize + 1048576);
  assert.ok(
    visits.every(
      (x) =>
        x.resources.geometries <= visits[0].resources.geometries &&
        x.frames === 1 &&
        x.dom.documents === 1 + x.svgTickets &&
        x.dom.documents === visits[0].dom.documents &&
        x.dom.jsEventListeners === visits[0].dom.jsEventListeners &&
        x.resources.textures === visits[0].resources.textures,
    ),
  );
  for (const r of results.series.filter((x) => x.key === "local")) {
    assert.ok(
      r.frames === 1 &&
        r.dom.documents === 1 + r.svgTickets &&
        r.dom.jsEventListeners === visits[0].dom.jsEventListeners &&
        r.resources.textures <= visits[0].resources.textures &&
        r.resources.geometries <= visits[0].resources.geometries,
    );
  }
  assert.deepEqual(results.errors, []);
} finally {
  await writeFile(output + (process.env.MEM_LABEL ?? "roundtrip") + ".json", JSON.stringify(results, null, 2));
  await browser.close();
}
