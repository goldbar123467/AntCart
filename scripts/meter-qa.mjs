import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const out = "test-results/pass03-pit/";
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
const reports = [],
  errors = [];
try {
  for (const mode of ["pickup", "pad", "desktop", "trial"]) {
    const touch = mode !== "desktop";
    const p = await b.newPage({
      viewport: touch ? { width: 800, height: 360 } : { width: 1280, height: 720 },
      isMobile: touch,
      hasTouch: touch,
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.addInitScript((mode) => {
      let n = 0x170;
      Math.random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
      if (mode === "pad" || mode === "desktop")
        localStorage.setItem(
          "antcarts:inventory",
          JSON.stringify({
            powerupStock: {
              "powerup-sugar-cube-boost": 8,
              "powerup-leaf-shield": 3,
              "powerup-pheromone-magnet": 3,
              "powerup-aphid-launcher": 5,
            },
          }),
        );
      // Fast-forward only between milestones. Never write kart physics or inventory during a race.
      const raf = requestAnimationFrame.bind(window);
      let prev = -1,
        clock = 0;
      window.requestAnimationFrame = (fn) =>
        raf((stamp) => {
          if (prev !== stamp) {
            clock = (clock || stamp) + (1000 * (window.fast ? 5 : 1)) / 60;
            prev = stamp;
          }
          fn(clock);
        });
    }, mode);
    const q =
      mode === "trial" ? "&track=roof&driver=2&kart=2&trial=1" : mode === "pickup" ? "&driver=3&kart=1" : "";
    await p.goto(base + "?start=1" + q);
    await p.waitForFunction(
      () => window.antcartsDebug?.().phase === "race" && !document.querySelector("#loading"),
    );
    const tick = async (fn) => {
      await p.evaluate(() => (window.fast = true));
      await p.waitForFunction(fn, undefined, { timeout: 45000 });
      await p.evaluate(() => (window.fast = false));
    };
    const shot = async (tag) => {
      const r = await p.evaluate(() => {
        const bounds = (sel) => document.querySelector(sel)?.getBoundingClientRect();
        const item = bounds(".item-badge"),
          gauge = bounds(".speed-gauge"),
          toast = bounds(".ac-toast.is-visible");
        const touchButtons = Array.from(document.querySelectorAll(".pad button,.pit"))
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0);
        const s = window.antcartsDebug();
        return {
          width: innerWidth,
          height: innerHeight,
          rank: s.rank,
          distance: s.distance,
          fire: s.combat[0].fired,
          pickups: s.combat[0].collected,
          selected: s.item,
          itemStart: item.width ? item.left / innerWidth : null,
          unit: document.querySelector(".speed-unit").textContent,
          mph: document.querySelector(".speed-value").textContent,
          active: document.querySelector(".item-badge strong").textContent,
          fireLabel: document.querySelector("[data-pad=item]").getAttribute("aria-label"),
          minTarget: Math.min(...touchButtons.map((r) => Math.min(r.width, r.height))),
          minMargin: Math.min(
            ...touchButtons.map((r) => Math.min(r.left, r.top, innerHeight - r.bottom, innerWidth - r.right)),
          ),
          toastGap: toast ? toast.top - gauge.bottom : null,
          meterGap: item.width ? Math.max(item.top - gauge.bottom, gauge.top - item.bottom) : null,
        };
      });
      reports.push({ mode, tag, ...r });
      console.log(tag, r.itemStart, r.mph, r.minTarget, r.minMargin, r.toastGap);
      if (r.meterGap < 0 || r.minMargin < 20 || r.minTarget < 48 || r.unit !== "MPH" || r.toastGap < 0)
        errors.push(tag + " target or speed clash");
      if (touch && r.itemStart !== null && (r.itemStart < 0.66 || !r.fireLabel.includes(r.active)))
        errors.push(tag + " item clash");
      await p.screenshot({ path: out + tag + ".jpg", quality: 94, scale: "css" });
    };
    if (mode === "pickup") {
      const mutations = await p.evaluate(async () => {
        let writes = 0;
        const m = new MutationObserver((changes) => (writes += changes.length));
        for (const selector of [".arcade-hud", ".speed-gauge", ".combat", ".draft-cue", ".charge"])
          m.observe(document.querySelector(selector), {
            subtree: true,
            attributes: true,
            childList: true,
            characterData: true,
          });
        for (let i = 0; i < 12; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
        m.disconnect();
        return writes;
      });
      reports.push({ idleFrames: 12, mutations });
      await tick(() => window.antcartsDebug().combat[0].collected > 0);
      await shot("pickup");
      await tick(() => {
        const s = window.antcartsDebug();
        return s.distance > s.cut.start - 48;
      });
      await shot("fork");
    } else if (mode === "trial") {
      await tick(() => window.antcartsDebug().surface === "air");
      await shot("trial-glide");
    } else {
      if (!touch) await p.keyboard.down("w");
      await tick(() => window.antcartsDebug().distance > 6);
      if (!touch) {
        await shot("desktop");
        await p.setViewportSize({ width: 720, height: 540 });
        await p.waitForTimeout(180);
        await shot("compact-desktop");
      } else {
        await p.locator("[data-pad=item]").tap();
        await p.waitForTimeout(230);
        await shot("fired");
        await p.locator("[data-pad=cycle]").tap();
        assert.ok(await p.evaluate(() => window.antcartsDebug().combat[0].fired > 0));
        for (const [width, height] of [
          [568, 320],
          [844, 390],
          [1024, 768],
        ]) {
          await p.setViewportSize({ width, height });
          await p.waitForTimeout(180);
          await shot("swap-" + width);
        }
      }
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  await writeFile(out + "report.json", JSON.stringify({ reports, errors }, null, 2));
}
