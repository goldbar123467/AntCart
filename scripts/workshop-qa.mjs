// Check a direct workshop entry, the same selection, changed selections and
// both ways back to the title. Run against an unpacked Windows release.
import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { joystick } from "./joystick.mjs";

const out = "test-results/workshop/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-webgl", "--enable-gpu"] });
const server = spawn(process.execPath, [join(process.argv[2], "launch.mjs"), "--no-open"], { windowsHide: true });
const report = { errors: [], runs: [] };
try {
  const [buffer] = await once(server.stdout, "data");
  const base = String(buffer).match(/http:\/\/127\.0\.0\.1:\d+\//)[0];
  const path = "assets/karts/foundry.glb";
  const first = await fetch(base + path, { method: "HEAD" });
  const etag = first.headers.get("etag");
  assert.ok(etag);
  const same = await fetch(base + path, { headers: { "If-None-Match": etag } });
  assert.equal(same.status, 304);
  assert.equal((await same.arrayBuffer()).byteLength, 0);
  const stale = await fetch(base + path, { headers: { "If-None-Match": '"last-release"' } });
  assert.equal(stale.status, 200);
  assert.equal((await stale.arrayBuffer()).byteLength, Number(first.headers.get("content-length")));
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  const transfers = {};
  const status = [];
  cdp.on("Network.responseReceivedExtraInfo", (e) => status.push(e.statusCode));
  page.on("pageerror", (e) => report.errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") report.errors.push(m.text()); });
  page.on("response", (r) => { if (r.status() >= 400) report.errors.push(r.url()); });
  async function ready(phase, trackId, name) {
    await page.waitForFunction(([phase, id]) => {
      const s = window.antcartsDebug?.();
      return !document.getElementById("loading") && s?.phase === phase && s.trackId === id;
    }, [phase, trackId]);
    const stats = await page.evaluate(() => {
      const s = window.antcartsDebug();
      const resources = performance.getEntriesByType("resource").filter((r) => r.name.startsWith(location.origin));
      return {
        rig: s.build, calls: s.calls, opponents: s.entries.length,
        size: resources.reduce((n, r) => n + r.transferSize, 0),
        foundry: resources.find((r) => r.name.endsWith("foundry.glb"))?.transferSize,
        maps: resources.filter((r) => r.name.includes("/maps/") && r.name.endsWith(".glb")).map((r) => r.name),
      };
    });
    assert.ok(stats.calls < 100);
    report.runs.push({ phase, trackId, name, ...stats });
    console.log(name, stats.size, stats.foundry, stats.calls);
    await page.screenshot({ path: out + name + ".jpg", quality: 92 });
    return stats;
  }
  for (const action of ["launch", "escape", "back", "switch"]) {
    await page.goto(base + "?garage=1&track=ice&driver=3&kart=1");
    const state = await ready("trackSelect", "ice", action + "-shop");
    assert.deepEqual(state.maps, []);
    assert.equal(state.opponents, 0);
    if (action === "launch" || action === "switch") {
      const district = action === "switch" ? "tilt" : "ice";
      if (action === "switch") await page.tap("[data-track=tilt]");
      await page.tap("[data-launch]");
      const grid = await ready("race", district, action + "-start");
      assert.equal(grid.maps.length, 1);
      assert.equal(grid.opponents, 7);
      assert.deepEqual(grid.rig, { driver: 3, kart: 1 });
      assert.ok(grid.foundry < 1024);
      await page.waitForFunction(() => window.antcartsDebug().speedMps > 17);
      const stick = await joystick(page);
      await stick.drag(40, 0, true);
      await page.waitForFunction(() => window.antcartsDebug().drift > 0.12);
      await page.screenshot({ path: out + action + "-turn.jpg", quality: 92 });
      await stick.release();
    } else {
      if (action === "escape") await page.keyboard.press("Escape");
      else await page.tap("[data-exit]");
      const menu = await ready("menu", "ice", action + "-menu");
      assert.equal(menu.maps.length, 1);
    }
  }
  for (const code of status) transfers[code] = 1 + (transfers[code] ?? 0);
  report.transfers = transfers;
  assert.ok(transfers[304] > 0);
  assert.deepEqual(report.errors, []);
} finally {
  await browser.close();
  server.kill();
  await writeFile(out + "report.json", JSON.stringify(report, null, 2));
}
