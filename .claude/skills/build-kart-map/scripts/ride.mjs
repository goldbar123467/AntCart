// Really drives the circuit with the scripted driver and takes pictures on the
// way, with rivals, HUD and captions, as a player sees it. Needs a preview.
//   ANTCARTS_URL=http://127.0.0.1:4174/ node .claude/skills/build-kart-map/scripts/ride.mjs tokyo 20 60 100
// Distances are metres since the start, so lap two begins at one lap length.
// CUT=1 takes every open branch. SIZE=390x844 rides on a phone.
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { openRace } from "../../../../scripts/pump.mjs";
const [track, ...stops] = process.argv.slice(2);
if (!track || !stops.length) throw new Error("Usage: ride.mjs <track> <metres> ...");
const out = resolve(import.meta.dirname, "../../../../test-results/ride");
mkdirSync(out, { recursive: true });
const [width, height] = (process.env.SIZE ?? "960x540").split("x").map(Number);
const { browser, page, errors } = await openRace({ track, viewport: { width, height }, params: process.env.PARAMS ?? "", preset: "high", skipDraws: true, seed: 5 });
for (const stop of stops.map(Number).sort((a, b) => a - b)) {
  const s = await page.evaluate(
    async ({ stop, cut }) => {
      let s = window.antcartsDebug();
      for (let i = 0; i < 12000 && s.distance < stop; i++) {
        s = window.__drive({ cut });
        if (s.phase !== "race") break;
        window.__pump(1000 / 60);
        if (i % 200 === 0) await new Promise((r) => setTimeout(r));
      }
      window.__rasterize = true;
      window.__pump(1000 / 60);
      window.__rasterize = false;
      return { d: s.distance, mps: s.speedMps, lane: s.lateral, time: s.simTime, rank: s.rank, branch: s.shortcut };
    },
    { stop, cut: process.env.CUT === "1" },
  );
  const file = resolve(out, `${track}-${String(stop).padStart(4, "0")}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 85 });
  console.log(file, `${s.d.toFixed(0)} m, ${s.mps.toFixed(1)} m/s, lane ${s.lane.toFixed(1)}, ${s.time.toFixed(1)} s, place ${s.rank}${s.branch ? ", on a branch" : ""}`);
}
const real = errors.filter((e) => !/ReadPixels|KHR_parallel|GPU stall/.test(e));
if (real.length) console.log(real.slice(0, 5));
await browser.close();
