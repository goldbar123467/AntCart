// Run with a local dev/preview server. ANTCARTS_URL overrides the default.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const out = "test-results/night-racing";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ["--enable-gpu", "--use-angle=d3d11"] });

async function run(mobile) {
  const label = mobile ? "touch" : "keyboard";
  const page = await browser.newPage(mobile
    ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
    : { viewport: { width: 1320, height: 720 } });
  // A concurrent Vite reload would interrupt a held two-pointer gesture.
  // Ignore only the local development server's hot-reload socket in this page.
  await page.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, ws => {
    ws.onMessage(() => {});
    ws.send(JSON.stringify({ type: "connected" }));
  });
  const errors = [], shots = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", e => {
    if (e.type() === "error" || e.type() === "warning") errors.push(e.text().slice(0, 430));
  });
  page.on("response", r => { if (r.status() >= 400) errors.push(r.url()); });

  // Seed the grid and pace animation at one fixed step per display callback.
  // This is an input/visual check, not a performance benchmark. No state injection.
  await page.addInitScript(() => {
    localStorage.setItem("antcarts:graphics", "medium");
    let seed = 1313;
    Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    const raf = requestAnimationFrame.bind(window);
    let clock = 0, prev = -1;
    window.requestAnimationFrame = cb => raf(t => {
      if (prev !== t) {
        clock = (clock || t) + (window.holdCapture ? 0 : 1000 / 60);
        prev = t;
      }
      cb(clock);
    });
  });
  // Hold simulated time while Chromium reads pixels. Otherwise screenshot
  // latency varies with GPU load and changes the exact steering duration.
  const resume = () => page.evaluate(() => { window.holdCapture = false; });
  const shot = async name => {
    const s = await page.evaluate(() => {
      const s = window.antcartsDebug();
      return {
        time: s.simTime, lane: s.lateral, rank: s.rank, speed: s.speedMps, wake: s.wake,
        slings: s.slings, boost: s.boostTimer, steer: s.steer, drift: s.drift, pad: s.pad,
      };
    });
    shots.push({ name, ...s });
    await page.screenshot({ path: out + "/" + label + "-" + name + ".png" });
    return s;
  };
  try {
    await page.goto(new URL("?start=1&track=tokyo", base).href);
    await page.waitForFunction(() => window.antcartsDebug?.().phase === "race");
    if (!mobile) await page.keyboard.down("w");
    await page.waitForFunction(() => {
      const s = window.antcartsDebug();
      return (window.holdCapture = (s.wake >= 0.999 && s.simTime >= 2.04) || s.simTime > 6);
    });
    const wake = await shot("wake");
    assert.equal(wake.wake, 1, "Expected a full wake behind the center starter");
    const side = await page.evaluate(() => {
      const s = window.antcartsDebug(), player = s.combat[0];
      const ahead = s.combat.slice(1).filter(r => r.distance - player.distance >= 3.6 &&
        r.distance - player.distance <= 14 && Math.abs(r.lane - player.lane) <= 1.4);
      ahead.sort((a, b) => a.distance - b.distance);
      return ahead[0]?.lane > player.lane ? -1 : 1;
    });

    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const key = side > 0 ? "d" : "a";
    if (mobile) {
      const btn = await page.locator("[data-pad=drift]").boundingBox();
      const stick = { x: 130, y: 286, id: 1 };
      const drift = { x: btn.x + btn.width / 2, y: btn.y + btn.height / 2, id: 2 };
      await send("touchStart", [stick]);
      await send("touchStart", [stick, drift]);
      await send("touchMove", [{ ...stick, x: stick.x + 38 * side }, drift]);
    } else {
      await page.keyboard.down("Shift");
      await page.keyboard.down(key);
    }
    await resume();
    await page.waitForFunction(t => {
      const s = window.antcartsDebug();
      return (window.holdCapture = (s.slings > 0 && s.boostTimer <= 0.47) || s.simTime - t > 1.5);
    }, wake.time);
    const sling = await shot("sling");
    assert.equal(sling.slings, 1, "Pulling clear should earn exactly one sling");
    assert.ok(sling.boost > 0 && sling.speed >= 35, "Sling must accelerate the kart");
    if (mobile) assert.equal(sling.pad.touches, 2);
    if (sling.drift < 0.46) {
      await resume();
      await page.waitForFunction(() => (window.holdCapture = window.antcartsDebug().drift >= 0.46));
    }
    const drift = await shot("drift");
    assert.ok(drift.drift >= 0.46);
    if (mobile) await send("touchEnd", []);
    else {
      await page.keyboard.up(key);
      await page.keyboard.up("Shift");
    }
    await resume();
    await page.waitForFunction(() => (window.holdCapture = window.antcartsDebug().drift === 0));
    const release = await shot("release");
    assert.equal(release.pad.touches, 0);
    assert.equal(release.slings, 1);
    assert.ok(release.boost > 0 && release.speed <= 42, "Drift release must respect the build's cap");
    assert.deepEqual(errors, []);
    console.log(label, "sling", sling.speed, "drift", drift.drift.toFixed(2), "release", release.boost);
  } finally {
    await writeFile(out + "/" + label + ".json", JSON.stringify({ shots, errors }, null, 2));
    await page.close();
  }
}

try {
  await run(false);
  await run(true);
} finally {
  await browser.close();
}
