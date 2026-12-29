// Looks for places where a kart gets stuck. A clumsy driver takes whole races,
// pulls into a wall every so often, lets go of the wheel with the throttle down
// and then has to find its own way back.
// node scripts/stuck-qa.mjs [track] [seeds] [short cuts: 1 or 0]
// ANTCARTS_URL points to a build that is being served, ANTCARTS_CHROMIUM to a browser.
import { openRace } from "./pump.mjs";

const [track = "tokyo", seeds = "1,2,4", cuts = "1"] = process.argv.slice(2);
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:4174/";
const patience = 8;
let failed = false;

for (const seed of seeds.split(",").map(Number)) {
  const { browser, page } = await openRace({
    track, base, viewport: { width: 320, height: 180 }, preset: "low", skipDraws: true, seed,
  });
  const { rows, done } = await page.evaluate(async ({ cut, seed, patience }) => {
    const rows = [], every = 41 + ((seed * 5) % 13);
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    let s = window.antcartsDebug(), next = 60 + ((seed * 17) % 40), left = false;
    const length = s.lapLengthMeters;
    const step = () => {
      window.__pump(1000 / 60);
      s = window.antcartsDebug();
      return s.phase === "race" && s.lap < 3;
    };
    for (let i = 0; i < 60 * 600; i++) {
      if (i % 300 === 0) await new Promise((r) => setTimeout(r));
      window.__drive({ cut });
      if (!step()) break;
      if (s.countdown > 0 || s.distance < next || s.surface === "air") continue;
      const at = s.distance, side = (left = !left) ? "KeyA" : "KeyD";
      let going = true;
      window.__release();
      key("keydown", "KeyW");
      key("keydown", side);
      for (let k = 0; k < 50 && going; k++) going = step();
      key("keyup", side);
      for (let k = 0; k < 100 && going; k++) going = step();
      key("keyup", "KeyW");
      const from = s.distance;
      let frames = 0;
      while (going && s.distance < from + 25 && frames < 60 * 12) {
        window.__drive({ cut });
        going = step();
        frames++;
      }
      rows.push({ lap: Math.floor(at / length) + 1, at: Math.round(from % length), lane: +s.lateral.toFixed(1), seconds: +(frames / 60).toFixed(1) });
      next = s.distance + every;
      if (!going) break;
      if (frames / 60 > patience) return { rows, done: false };
    }
    return { rows, done: s.lap >= 3 || s.phase !== "race" };
  }, { cut: cuts === "1", seed, patience });
  await browser.close();
  const times = rows.map((r) => r.seconds).sort((a, b) => a - b);
  const stuck = rows.filter((r) => r.seconds > patience);
  failed ||= stuck.length > 0 || !done;
  console.log(`${track} seed ${seed}: ${rows.length} walls, free again after ${times[times.length >> 1]} s, at worst ${times.at(-1)} s${done ? "" : ", NEVER FINISHED"}`);
  for (const r of stuck) console.log(`  STUCK on lap ${r.lap} at ${r.at} m, lane ${r.lane}`);
}
process.exit(failed ? 1 : 0);
