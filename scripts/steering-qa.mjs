// The game must not steer for the player. Points the kart a few degrees off the
// road's direction, lets go of the wheel and checks that it keeps going that
// way until it reaches the rail, and along the rail as well.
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
    const road = { held, drift, reached, d: s.distance };
    // Now on into the rail, hands off the wheel. A wall costs speed and pushes
    // the kart back a little. It may not touch the nose either.
    while (s.offWall > 0.05 && s.distance < 160) s = step();
    const nose = s.heading;
    let turned = 0, slowest = s.speedMps, scraped = 0;
    for (let i = 0; i < 50; i++) {
      s = step();
      turned = Math.max(turned, Math.abs(s.yaw - nose), Math.abs(s.heading - nose));
      slowest = Math.min(slowest, s.speedMps);
      if (s.offWall < 0.05) scraped++;
    }
    press("KeyW", false);
    return { ...road, wall: { at: s.distance, turned, slowest, scraped } };
  });
  console.log(track, JSON.stringify(out));
  assert.ok(out.drift < 0.004, "the heading moved by itself: " + out.drift);
  assert.ok(out.reached > out.held.lateral + 1, "the kart was pulled back towards the middle");
  assert.ok(out.wall.scraped > 0, "never reached the rail");
  assert.ok(out.wall.turned < 0.004, "a wall turned the kart: " + out.wall.turned);
  assert.ok(out.wall.slowest > 6, "a wall stopped the kart: " + out.wall.slowest);
  await browser.close();
}));
