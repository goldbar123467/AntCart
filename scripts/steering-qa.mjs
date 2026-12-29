// The game must not steer for the player. Points the kart a few degrees off the
// road's direction, lets go of the wheel and checks that it keeps going that
// way until it reaches the rail. Then holds a lane away from the middle.
//   ANTCARTS_URL=http://127.0.0.1:4174/ node scripts/steering-qa.mjs [track]
import assert from "node:assert/strict";
import { openRace } from "./pump.mjs";
const tracks = process.argv[2] ? [process.argv[2]] : ["tokyo", "yuzu", "maki"];
await Promise.all(tracks.map(async (track) => {
  const { browser, page } = await openRace({ track, viewport: { width: 320, height: 180 }, preset: "low", skipDraws: true, seed: 3, params: "&trial=1" });
  const out = await page.evaluate(() => {
    const step = (n = 1) => { for (let i = 0; i < n; i++) window.__pump(1000 / 60); return window.antcartsDebug(); };
    const press = (code, on) => window.dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { code, bubbles: true }));
    let s = window.antcartsDebug();
    while (s.countdown > 0) s = step();
    press("KeyW", true);
    while (s.distance < 4) s = step();
    press("KeyD", true); step(7); press("KeyD", false);
    // The wheel takes a moment to centre itself. Measure from there.
    s = step(24);
    const held = { heading: s.heading, lateral: s.lateral };
    let drift = 0, reached = s.lateral;
    for (let i = 0; i < 40; i++) {
      s = step();
      drift = Math.max(drift, Math.abs(s.heading - held.heading));
      reached = Math.max(reached, s.lateral);
    }
    return { held, drift, reached, d: s.distance };
  });
  console.log(track, JSON.stringify(out));
  assert.ok(out.drift < 0.004, "the heading moved by itself: " + out.drift);
  assert.ok(out.reached > out.held.lateral + 1, "the kart was pulled back towards the middle");
  await browser.close();
}));
