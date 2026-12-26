import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = "test-results/pass04-pit/";
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const b = await chromium.launch({ args: ["--enable-webgl", "--enable-gpu", "--use-angle=d3d11"] });
await mkdir(dir, { recursive: true });
const results = [],
  errors = [];
try {
  for (const mobile of [true, false]) {
    const p = await b.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile ? { width: 800, height: 360 } : { width: 1440, height: 810 },
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, (ws) => {
      ws.onMessage(() => {});
      ws.send(JSON.stringify({ type: "connected" }));
    });
    await p.goto(base);
    await p.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
    await p.evaluate(() => document.fonts.ready);
    const action = mobile ? "tap" : "click";
    await p.locator("[data-action=circuit]").first()[action]();
    const tracks = await p
      .locator(".g-routes [data-track]")
      .evaluateAll((nodes) => nodes.map((b) => b.dataset.track));
    assert.ok(tracks.includes("yuzu"));
    for (const key of tracks) {
      const btn = p.locator(".g-routes [data-track=" + key + "]");
      await btn[action]();
      assert.equal(await btn.getAttribute("aria-pressed"), "true");
    }
    for (const [width, height] of mobile
      ? [
          [800, 360],
          [568, 320],
          [844, 390],
          [1024, 768],
          [390, 844],
          [320, 568],
          [768, 1024],
          [1180, 820],
        ]
      : [
          [1440, 810],
          [980, 720],
        ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(260);
      const checks = await p.evaluate(() => {
        const row = document.querySelector(".g-routes"),
          r = row.getBoundingClientRect();
        const issues = [];
        for (const el of document.querySelectorAll(".g-tracks button")) {
          const t = el.getBoundingClientRect(),
            label = el.querySelector("strong"),
            name = el.dataset.track ?? "launch";
          if (Math.min(t.left, t.top, innerWidth - t.right, innerHeight - t.bottom) < 19.95)
            issues.push("edge " + name);
          if (t.width < 47.95 || t.height < 47.95) issues.push("size " + name);
          if (!el.contains(document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2)))
            issues.push("cover " + name);
          if (el.scrollWidth > el.clientWidth + 1 || (label && label.scrollWidth > label.clientWidth + 1))
            issues.push("text " + name);
        }
        return {
          issues,
          w: r.width,
          extra: row.scrollWidth - row.clientWidth,
          h: row.scrollHeight - row.clientHeight,
        };
      });
      results.push({ width, height, ...checks });
      console.log(width, height, checks);
      await p.screenshot({ path: dir + "ticket-" + width + ".jpg", quality: 95, scale: "css" });
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
  assert.ok(results.every((c) => !c.issues.length));
} finally {
  await b.close();
  await writeFile(dir + "ticket.json", JSON.stringify({ results, errors }, null, 2));
}
