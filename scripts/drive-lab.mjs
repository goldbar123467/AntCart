// Plays whole races with simple scripted drivers and prints where time goes.
// Used to tune handling against numbers: lap times, final place, and how much
// speed a style of driving bleeds. Rasterization is skipped, physics is real.
//   TRACK=tokyo STYLE=steady node scripts/drive-lab.mjs
// Styles: throttle (never steers), steady (keeps the middle), drifter (slides
// through bends and releases at full charge), wide (rides the outer third).
import { openRace } from "./pump.mjs";
const track = process.env.TRACK ?? "tokyo";
const styles = (process.env.STYLE ?? "steady").split(",");
const laps = Number(process.env.LAPS ?? 1);
for (const style of styles) {
  const { browser, page } = await openRace({ track, viewport: { width: 320, height: 180 }, preset: "low", skipDraws: true });
  const out = await page.evaluate(async ({ style, laps }) => {
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    const held = new Set();
    const want = (code, on) => {
      if (on === held.has(code)) return;
      if (on) held.add(code); else held.delete(code);
      key(on ? "keydown" : "keyup", code);
    };
    want("KeyW", true);
    const log = [], ranks = [];
    let start = null, s = window.antcartsDebug(), turnMemo = 0, yaw = s.heading, bumps = 0, was = 0, boosted = 0, slow = 0, n = 0;
    const lapAt = [];
    for (let i = 0; i < 60 * 220; i++) {
      window.__pump(1000 / 60);
      s = window.antcartsDebug();
      if (s.phase !== "race") break;
      if (s.lap > lapAt.length) lapAt.push(s.simTime);
      if (s.lap >= laps) break;
      const turn = Math.atan2(Math.sin(s.heading - yaw), Math.cos(s.heading - yaw)) * 60;
      yaw = s.heading;
      turnMemo += (turn - turnMemo) * 0.1;
      const flying = s.surface === "air";
      let goal = style === "wide" ? 7.5 : 0;
      if (flying || s.shortcut) goal = 0;
      const miss = s.lateral - goal;
      const dead = style === "throttle" ? 99 : 0.7;
      let left = miss > dead, right = miss < -dead;
      if (style === "drifter" && !flying) {
        const bend = Math.abs(turnMemo) > 0.16;
        const full = s.drift >= 0.98;
        want("ShiftLeft", bend && !full);
        if (bend && Math.abs(miss) < 5) { left = turnMemo > 0; right = turnMemo < 0; }
      } else want("ShiftLeft", false);
      want("KeyA", left); want("KeyD", right);
      if (s.simTime > 3) {
        n++;
        if (s.speedMps < was - 3) bumps++;
        if (s.boostTimer > 0) boosted++;
        if (s.speedMps < 21) slow++;
      }
      was = s.speedMps;
      if (i % 30 === 0) { log.push([Math.round(s.distance), +s.speedMps.toFixed(1), +s.lateral.toFixed(1), s.rank]); ranks.push(s.rank); }
      if (i % 600 === 0) await new Promise((r) => setTimeout(r));
    }
    return { lapAt, rank: s.rank, time: s.simTime, d: s.distance, bumps, boosted: boosted / n, slow: slow / n, mean: s.distance / s.simTime,
      rivals: s.aiSpeeds.map((a) => Math.round(a.distance - s.distance)), log };
  }, { style, laps });
  const { log, ...rest } = out;
  console.log(track, style, JSON.stringify(rest));
  if (process.env.LOG) console.log(log.map((l) => l.join("/")).join(" "));
  await browser.close();
}
