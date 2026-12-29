// Takes pictures of the moments that matter, on Tokyo: the count, GO, a slide
// at each step, a boost, a trick, a landing and a hit.
// node .claude/skills/kart-game-soul/scripts/moments.mjs outdir [base] [seed]
import { mkdirSync } from "node:fs";
import { openRace } from "../../../../scripts/pump.mjs";

const [out = "test-results/moments", base = "http://127.0.0.1:4174/", seed = "6"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { browser, page } = await openRace({ track: "tokyo", base, viewport: { width: 1280, height: 720 }, preset: "high", skipDraws: true, seed: +seed });

const run = (frames, drive = true) => page.evaluate(({ frames, drive }) => {
  for (let i = 0; i < frames; i++) { if (drive) window.__drive({ cut: false }); window.__pump(1000 / 60); }
}, { frames, drive });
const shoot = async (name) => {
  const s = await page.evaluate(() => {
    window.__rasterize = true; window.__pump(1000 / 60); window.__rasterize = false;
    const s = window.antcartsDebug();
    return { metres: s.distance, speed: s.speedMps, drift: s.drift, boost: s.boostTimer, spin: s.combat[0].spin, count: s.countdown };
  });
  await page.screenshot({ path: `${out}/${name}.jpg`, type: "jpeg", quality: 88 });
  console.log(name, JSON.stringify(s, (_, v) => (typeof v === "number" ? +v.toFixed(2) : v)));
};
/** Drives until the test, a line of JavaScript about s (now) and p (before). */
const until = (test, max = 6000) => page.evaluate(async ({ test, max }) => {
  const ok = new Function("s", "p", "return " + test);
  let p = window.antcartsDebug();
  for (let i = 0; i < max; i++) {
    window.__drive({ cut: false });
    // The scripted driver lets go of a slide early. Hold it, as a good player would.
    if (Math.abs(window.antcartsAhead(8, 0).curvature) > 1 / 70) window.dispatchEvent(new KeyboardEvent("keydown", { code: "ShiftLeft", bubbles: true }));
    window.__pump(1000 / 60);
    const s = window.antcartsDebug();
    if (ok(s, p)) return true;
    if (s.phase !== "race" || s.lap >= 3) return false;
    p = s;
    if (i % 200 === 0) await new Promise((r) => setTimeout(r));
  }
  return false;
}, { test, max });
const press = (code) => page.evaluate((code) => ["keydown", "keyup"].forEach((t) => window.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true }))), code);
const catchIt = async (name, test) => { if (await until(test)) await shoot(name); else console.log(name, "did not happen"); };

for (const left of [3, 2, 1]) await catchIt("count-" + left, `Math.ceil(s.countdown / 0.82) <= ${left}`);
await catchIt("go", "s.countdown <= 0");
await run(12); await shoot("go-later");
await catchIt("slide-step1", "s.drift >= 0.6 && s.drift < 0.75");
await catchIt("slide-step2", "s.drift >= 1");
await catchIt("boost", "s.boostTimer > p.boostTimer + 0.3");
await run(9); await shoot("boost-later");
if (await until("s.surface === 'air'")) { await press("KeyE"); await run(12); await shoot("trick"); }
await catchIt("landing", "s.landings > p.landings");
await run(6); await shoot("landing-later");
await catchIt("hit", "s.combat[0].spin > 0.5");
await run(20); await shoot("hit-later");
await browser.close();
