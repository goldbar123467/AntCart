import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const errors = [],
  checks = [];
const out = "test-results/pass02-pit/";
await mkdir(out, { recursive: true });
const b = await chromium.launch({
  args: [
    "--use-angle=d3d11",
    "--enable-webgl",
    "--enable-gpu",
    "--disable-gpu-vsync",
    "--disable-frame-rate-limit",
  ],
});
try {
  for (const mode of ["race", "trial", "desktop"]) {
    const t = mode === "trial",
      touch = mode !== "desktop";
    const p = await b.newPage({ viewport: { width: 800, height: 360 }, hasTouch: touch, isMobile: touch });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    // Deliver five simulation ticks per frame. No race state edits, no performance data.
    await p.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window);
      let prev = -1,
        clock = 0;
      window.requestAnimationFrame = (fn) =>
        raf((stamp) => {
          if (prev !== stamp) {
            clock = (clock || stamp) + 1000 / 12;
            prev = stamp;
          }
          fn(clock);
        });
    });
    await p.goto(base + "?track=roof&driver=2&kart=2&start=1" + (t ? "&trial=1" : ""));
    await p.waitForSelector("body[data-phase=race]");
    if (!touch) await p.keyboard.down("w");
    await p.waitForFunction(() => window.antcartsDebug().speedMps > 19);
    await p.screenshot({ path: out + mode + "-race-moving.jpg", quality: 92, scale: "css" });
    await p.waitForSelector(".ac-results.is-active", { timeout: 120000 });
    assert.equal((await p.locator(".ac-results .dispatch-split[data-fast=true]").count()) >= 1, true);
    assert.equal(await p.locator(".ac-results .dispatch-summary").getAttribute("data-change"), "first");
    if (t) assert.equal(await p.locator(".ac-results__wallet").isVisible(), false);
    for (const s of t ? ["trial"] : ["race", "grid"]) {
      if (s === "grid") await p.locator(".ac-results [data-action=continue]")[touch ? "tap" : "click"]();
      for (const [w, h] of touch
        ? [
            [800, 360],
            [568, 320],
            [860, 516],
            [320, 568],
            [390, 844],
            [1024, 768],
          ]
        : [
            [860, 516],
            [1440, 810],
          ]) {
        await p.setViewportSize({ width: w, height: h });
        await p.waitForTimeout(220);
        await p.screenshot({
          path: out + (touch ? "touch-" : "desktop-") + s + w + ".jpg",
          quality: 93,
          scale: "css",
        });
        const m = await p.evaluate(() => {
          const card = document.querySelector('.ac-screen.is-active [class$="__card"]');
          return {
            overflow: card.scrollHeight - card.clientHeight,
            buttons: Array.from(card.querySelectorAll("button")).map((el) => {
              const r = el.getBoundingClientRect();
              return {
                height: r.height,
                width: r.width,
                edge: Math.min(r.top, r.left, innerWidth - r.right, innerHeight - r.bottom),
              };
            }),
          };
        });
        checks.push({ mode, screen: s, width: w, height: h, ...m });
        if (m.overflow > 1 || m.buttons.some((a) => a.height < 48 || a.width < 48 || a.edge < 20))
          errors.push(s + " at " + w + "x" + h + ": " + JSON.stringify(m));
      }
    }
    if (t) {
      await p.locator(".ac-results [data-action=retry]").tap();
      await p.waitForSelector("body[data-phase=race]");
      await p.waitForSelector(".ac-results.is-active", { timeout: 120000 });
      assert.notEqual(await p.locator(".ac-results .dispatch-summary").getAttribute("data-change"), "first");
      await p.screenshot({ path: out + "trial-repeat.jpg", quality: 94, scale: "css" });
    } else {
      await p.locator(".ac-between [data-action=continue]")[touch ? "tap" : "click"]();
      await p.waitForSelector(".hangar [data-launch]");
    }
    await p.close();
  }
  console.log("Checked", checks.length, "layouts");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  await writeFile(out + "dispatch-report.json", JSON.stringify({ checks, errors }, null, 2));
}
