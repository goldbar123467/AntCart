// Plays whole races with a scripted driver and prints where the time goes.
// Used to tune handling and layouts against numbers. Rasterization is skipped,
// physics is real.
//   TRACK=tokyo STYLE=main,cuts node scripts/drive-lab.mjs
// Styles: main (never leaves the main road), cuts (every open branch), grip
// (never drifts), throttle (never steers, to see what the road does alone).
import { openRace } from "./pump.mjs";
const track = process.env.TRACK ?? "tokyo";
const laps = Number(process.env.LAPS ?? 1);
await Promise.all((process.env.STYLE ?? "main").split(",").map(async (style) => {
  const { browser, page, errors } = await openRace({ track, viewport: { width: 320, height: 180 }, preset: "low", skipDraws: true, seed: 7 });
  const out = await page.evaluate(async ({ style, laps }) => {
    const lapAt = [], log = [], crashes = [];
    let s = window.antcartsDebug(), was = 0, boosted = 0, slow = 0, n = 0, air = 0, cuts = 0, cut = false;
    if (style === "throttle") window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", bubbles: true }));
    const options = { cut: style === "cuts", drift: style !== "grip" };
    for (let i = 0; i < 60 * 220; i++) {
      if (style !== "throttle") window.__drive(options);
      window.__pump(1000 / 60);
      s = window.antcartsDebug();
      if (s.phase !== "race") break;
      if (s.lap > lapAt.length) lapAt.push(+s.simTime.toFixed(2));
      if (s.lap >= laps) break;
      if (s.shortcut && !cut) cuts++;
      cut = s.shortcut;
      if (s.simTime > 3) {
        n++;
        if (s.speedMps < was - 3) crashes.push(Math.round(s.distance % s.lapLengthMeters));
        if (s.boostTimer > 0) boosted++;
        if (s.speedMps < 21) slow++;
        if (s.flight.jumping) air++;
      }
      was = s.speedMps;
      if (i % 30 === 0) log.push([Math.round(s.distance), +s.speedMps.toFixed(1), +s.lateral.toFixed(1), s.rank].join("/"));
      if (i % 600 === 0) await new Promise((r) => setTimeout(r));
    }
    return { lapAt, cuts, rank: s.rank, d: Math.round(s.distance), crashes, boosted: +(boosted / n).toFixed(2), slow: +(slow / n).toFixed(2),
      airborne: +(air / n).toFixed(3), rivals: s.aiSpeeds.map((a) => Math.round(a.distance - s.distance)), log };
  }, { style, laps });
  const { log, ...rest } = out;
  console.log(track, style, JSON.stringify(rest));
  if (process.env.LOG) console.log(log.join(" "));
  const real = errors.filter((e) => !/ReadPixels|KHR_parallel/.test(e));
  if (real.length) console.log(real.slice(0, 3));
  await browser.close();
}));
