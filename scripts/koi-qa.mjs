import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const url = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const out = "test-results/koi/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: [
    "--use-angle=d3d11",
    "--enable-webgl",
    "--enable-gpu",
    "--disable-frame-rate-limit",
    "--disable-gpu-vsync",
  ],
});
const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const report = { laps: [], errors: [] };
p.on("pageerror", (e) => report.errors.push(String(e)));
p.on("console", (m) => {
  if (["warning", "error"].includes(m.type())) report.errors.push(m.text());
});
await p.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, (ws) => {
  ws.onMessage(() => {});
  ws.send(JSON.stringify({ type: "connected" }));
});
await p.addInitScript(() => {
  const raf = requestAnimationFrame.bind(window);
  let now = 0,
    last = -1;
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      if (t !== last) {
        const s = window.antcartsDebug?.();
        if (s && (s.distance >= window.stopAt || s.phase === "results")) window.frozen = true;
        if (!window.frozen) now = (now || t) + 1000 / 12;
        last = t;
      }
      cb(now);
    });
});
const c = await p.context().newCDPSession(p);
const finger = (type, dx = 0) =>
  c.send("Input.dispatchTouchEvent", {
    type: "touch" + type,
    touchPoints: type === "End" ? [] : [{ x: 170 + dx, y: 247, id: 6 }],
  });
const state = () =>
  p.evaluate(() => {
    const s = window.antcartsDebug();
    return {
      d: s.routeMeters,
      lap: s.lap,
      axis: s.pad.axis,
      x: s.lateral,
      koi: s.koi,
      t: s.simTime,
      boost: s.boostTimer,
      kick: s.finalKick,
      calls: s.calls,
    };
  });
async function go(lap, target) {
  await p.evaluate(
    ([lap, target]) => {
      window.stopAt = lap * window.antcartsDebug().lapLengthMeters + target;
      window.frozen = false;
    },
    [lap, target],
  );
  await p.waitForFunction(() => window.frozen, null, { timeout: 45000 });
  return state();
}
const snap = (label) => p.screenshot({ path: out + label + ".jpg", quality: 94 });
try {
  await p.goto(url + "?track=onsen&trial=1&start=1&driver=3&kart=1");
  await p.waitForFunction(
    () => window.antcartsDebug?.().phase === "race" && !document.querySelector("#loading"),
  );
  for (let lap = 0; lap < 3; lap++) {
    let s = await go(lap, 143);
    assert.equal(s.koi.lap, lap);
    const samples = [];
    report.laps.push(samples);
    await finger("Start");
    let prior = s.x,
      clock = s.t,
      dx = 0;
    while (s.koi.next < 3 && s.d < 290) {
      const g = s.koi.stations[s.koi.next];
      // Aim the thumb where the kart should be ~0.3 s from now.
      const speed = (s.x - prior) / Math.max(0.01, s.t - clock);
      const error = g.lane - s.x - speed * 0.3;
      const drag =
        Math.abs(error) < 0.38 ? 0 : Math.round(Math.sign(error) * Math.min(68, 11 + 7.4 * Math.abs(error)));
      if (dx !== drag) {
        dx = drag;
        await finger("Move", drag);
        await p.waitForFunction(
          (dx) => {
            const axis = window.antcartsDebug().pad.axis;
            const expected = -Math.sign(dx) * Math.max(0, (Math.abs(dx) / 70.2 - 0.135) / 0.865);
            return Math.abs(axis - expected) < 0.05;
          },
          dx,
          { timeout: 2500 },
        );
      }
      prior = s.x;
      clock = s.t;
      const n = s.koi.next;
      samples.push(s);
      s = await go(lap, s.d + 1.3);
      if (s.koi.next !== n) {
        console.log(lap + 1, s.koi.next, s.x.toFixed(1), s.koi.hits, s.boost);
        await snap("lap" + (lap + 1) + "-gate" + (n + 1));
      }
    }
    samples.push(s);
    await finger("End");
    assert.ok(s.koi.hits >= 2 && s.koi.streaks === lap + 1, "Earn a rush on each route");
    assert.ok(samples.some((k) => k.koi.hits >= 2 && k.boost > 1));
    assert.equal(s.kick, lap === 2);
    assert.ok(samples.every((k) => k.calls < 100));
    assert.equal((await state()).axis, 0);
  }
  await p.evaluate(() => {
    window.stopAt = Infinity;
    window.frozen = false;
  });
  await p.waitForFunction(() => window.antcartsDebug().phase === "results", null, { timeout: 50000 });
  assert.equal((await state()).lap, 3);
  await p.locator(".ac-results [data-action=retry]").click();
  await p.waitForFunction(() => window.antcartsDebug().phase === "race");
  report.retry = await state();
  assert.equal(report.retry.koi.streaks, 0);
  assert.deepEqual(report.errors, []);
} finally {
  await writeFile(out + "koi.json", JSON.stringify(report, null, 2));
  await browser.close();
}
