import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
const out = "test-results/night-pit/";
const url = process.env.ANTCARTS_URL || "http://127.0.0.1:5174/";
await mkdir(out, { recursive: true });
const results = [],
  errors = [];
for (const [engine, api] of [
  ["chromium", chromium],
  ["webkit", webkit],
]) {
  const b = await api.launch(
    engine === "chromium" ? { args: ["--enable-webgl", "--use-angle=d3d11", "--enable-gpu"] } : {},
  );
  try {
    const p = await b.newPage({
      viewport: { width: 844, height: 390 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(url);
    await p.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
    const shot = async (mode, width, height) => {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(460);
      const view = await p.evaluate(() => {
        const c = document.querySelector("#app canvas"),
          box = c.getBoundingClientRect();
        return [box.width, box.height, c.width, c.height];
      });
      const name = "rotate-" + engine + "-" + mode;
      const frame = await p.screenshot({ path: out + name + ".jpg", quality: 96, scale: "css" });
      // Check the composited frame where the model should be. The canvas can
      // report valid WebGL pixels while the browser presents just the DOM.
      const region = mode.includes("garage")
        ? width > height
          ? [0.54, 0.27, 0.26, 0.29]
          : [0.32, 0.21, 0.38, 0.12]
        : width > height
          ? [0.53, 0.26, 0.27, 0.35]
          : [0.27, 0.36, 0.48, 0.2];
      const [x, y, w, h] = region;
      const bytes = await sharp(frame)
        .extract({
          left: Math.floor(x * width),
          top: Math.floor(y * height),
          width: Math.floor(w * width),
          height: Math.floor(h * height),
        })
        .removeAlpha()
        .raw()
        .toBuffer();
      let mi = 255,
        ma = 0;
      for (const b of bytes) {
        mi = Math.min(mi, b);
        ma = Math.max(ma, b);
      }
      results.push({ name, width, height, view, range: ma - mi });
    };
    await shot("title-up", 390, 844);
    await shot("title-down", 844, 390);
    await p.locator("[data-action=circuit]").first().tap();
    await p.waitForFunction(() => window.antcartsDebug().phase === "trackSelect");
    await shot("garage-up", 390, 844);
    await shot("garage-down", 844, 390);
  } finally {
    await b.close();
    await writeFile(out + "rotations.json", JSON.stringify({ results, errors }, null, 2));
  }
}
console.log(results, errors);
assert.ok(results.every((r) => r.view[0] === r.width && r.view[1] === r.height && r.range > 90));
assert.deepEqual(errors, []);
