// ANTCARTS_URL=http://127.0.0.1:5174/ node scripts/racecraft-fork-qa.mjs
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const out = "test-results/pass02-racing";
const [tag = "fork", seed = "1313", ...tracks] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=d3d11", "--enable-webgl", "--enable-gpu", "--disable-frame-rate-limit", "--disable-gpu-vsync"],
});
async function run(track) {
  const page = await browser.newPage({ viewport: { width: 860, height: 492 } });
  const errors = [];
  const path = out + "/" + tag + "-" + track;
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", e => {
    if (["error", "warning"].includes(e.type())) errors.push(e.text().slice(0, 420));
  });
  await page.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, ws => {
    ws.onMessage(() => {});
    ws.send(JSON.stringify({ type: "connected" }));
  });
  await page.addInitScript(seed => {
    localStorage.setItem("antcarts:graphics", "medium");
    let x = +seed;
    Math.random = () => ((x = (Math.imul(1664525, x) + 1013904223) >>> 0) / 4294967296);
    // Skip render frames only on the long straights. Inspect every simulated
    // point near the fork and merge. Do not change simulation state.
    const raf = requestAnimationFrame.bind(window);
    let clock = 0, prev = -1;
    window.requestAnimationFrame = cb => raf(t => {
      if (t !== prev) {
        clock = (clock || t) + 1000 / 60 * (window.atGate ? 1 : 5);
        prev = t;
      }
      cb(clock);
    });
  }, seed);

  try {
    await page.goto(new URL("?start=1&track=" + track, base).href);
    await page.waitForFunction(() => window.antcartsDebug?.().phase === "race", null, { timeout: 45000 });
    await page.keyboard.down("w");
    await page.evaluate(() => {
      let previous;
      const selected = new Set();
      const stats = window.continuity = {
        seams: [], approaches: [], attempts: [], reverseSteps: 0, maxJump: 0, maxYaw: 0,
        maxLane: 0, branchFrames: 0, maxPhysicalError: 0, cuts: 0,
      };
      const round = n => Number(n.toFixed(4));
      function measure() {
        const s = window.antcartsDebug();
        const cut = s.cut, scale = (cut.end - cut.start) / cut.length;
        if (s.phase !== "race") return;
        const dt = previous ? s.simTime - previous.simTime : 0;
        window.atGate = false;
        for (let i = 0; i < s.aiSpeeds.length; i++) {
          const a = s.aiSpeeds[i], b = previous?.aiSpeeds[i];
          if (!b || !(dt > 0)) continue;
          const d = (a.distance + s.lapLengthMeters) % s.lapLengthMeters;
          if (Math.min(Math.abs(d - cut.start), Math.abs(d - cut.end)) < 4.5) window.atGate = true;
          if (s.tactics[i].approach && !selected.has(i)) {
            stats.attempts.push({ i, t: round(s.simTime), lane: round(a.lane), at: round(a.distance) });
            selected.add(i);
          } else if (!s.tactics[i].approach) selected.delete(i);
          if (d < cut.start && d > cut.start - 86 && Math.floor(s.simTime * 4) !== Math.floor(previous.simTime * 4))
            stats.approaches.push([i, round(s.simTime), round(a.distance), round(cut.start - d), round(a.lane), a.speed, s.tactics[i].approach]);
          const [x, y, z] = a.position, [u, v, w] = b.position;
          const move = Math.hypot(x - u, z - w);
          const yaw = Math.abs(Math.atan2(Math.sin(a.heading - b.heading), Math.cos(a.heading - b.heading)));
          if (a.distance + 1e-6 < b.distance) stats.reverseSteps++;
          if (a.service !== b.service) {
            const jump = Math.max(0, move - dt * Math.max(a.speed, b.speed));
            stats.seams.push({
              i, enter: a.service, t: round(s.simTime), dt: round(dt), at: round(a.distance),
              from: round(b.lane), to: round(a.lane), speed: a.speed, move: round(move),
              vertical: round(y - v), jump: round(jump), yaw: round(yaw),
            });
            stats.maxJump = Math.max(stats.maxJump, jump);
            stats.maxYaw = Math.max(stats.maxYaw, yaw);
            if (a.service) stats.cuts++;
          }
          if (a.service) {
            stats.maxLane = Math.max(stats.maxLane, Math.abs(a.lane));
            stats.branchFrames++;
            if (b.service && dt < 0.02) {
              const error = Math.abs((a.distance - b.distance) / scale - a.speed * dt);
              stats.maxPhysicalError = Math.max(stats.maxPhysicalError, error);
            }
          }
        }
        previous = s;
        requestAnimationFrame(measure);
      }
      measure();
    });
    await page.waitForFunction(() => {
      const s = window.antcartsDebug();
      return s.distance >= s.cut.start - 24;
    }, null, { timeout: 45000 });
    await page.screenshot({ path: path + "-approach.png" });
    await page.waitForFunction(() => window.antcartsDebug().phase === "results", null, { timeout: 120000 });
    const result = await page.evaluate(() => {
      const s = window.antcartsDebug();
      return {
        ...window.continuity, finalKick: s.finalKick, rank: s.rank, lap: s.lap, time: s.simTime, distance: s.distance,
        entries: s.entries, cut: s.cut, playerCut: s.shortcut, byRival: s.tactics.map(c => c.cuts),
      };
    });
    await writeFile(path + ".json", JSON.stringify({ ...result, errors }, null, 2));
    const { rank, lap, time, byRival, cuts, maxJump, maxYaw, maxLane, maxPhysicalError } = result;
    console.log(track, { rank, lap, time, byRival, cuts, maxJump, maxYaw, maxLane, maxPhysicalError, errors });
    assert.deepEqual(errors, []);
    assert.equal(lap, 3, "Held W must still complete all laps");
    assert.ok(rank > 1, "Held W should not win");
    assert.ok(cuts > 0 && cuts <= 6, "Expected contested forks with a main-line field");
    assert.equal(result.reverseSteps, 0);
    assert.ok(maxJump < 0.45 && maxLane <= 3.1 && maxPhysicalError < 0.005);
  } catch (err) {
    console.error(track, errors);
    throw err;
  } finally {
    await page.close();
  }
}
try {
  for (const track of tracks.length ? tracks : ["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt"]) await run(track);
} finally {
  await browser.close();
}
