// Drives whole races and says how alive they are.
// node .claude/skills/kart-game-soul/scripts/racelog.mjs [base] [course] [seeds]
// Needs a build that is being served (npm run build && npm run preview).
// ANTCARTS_CHROMIUM points to a browser if Playwright has none of its own.
import { openRace } from "../../../../scripts/pump.mjs";

const [base = "http://127.0.0.1:4174/", course = "rookie", seeds = "5,6,7"] = process.argv.slice(2);
const quantile = (list, q) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(q * list.length))];

for (const seed of seeds.split(",").map(Number)) {
  const { browser, page } = await openRace({
    track: "tokyo", base, viewport: { width: 320, height: 180 }, preset: "low", skipDraws: true, seed, params: "&course=" + course,
  });
  const rows = await page.evaluate(async () => {
    const rows = [], tap = (code) => ["keydown", "keyup"].forEach((t) => window.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true })));
    let held = 0;
    for (let i = 0; i < 60 * 330; i++) {
      let s = window.__drive({ cut: false });
      if (s.phase !== "race" || s.lap >= 3) break;
      window.__pump(1000 / 60);
      s = window.antcartsDebug();
      // Use an item 1.2 seconds after getting it, as people do.
      held = s.item >= 0 ? held + 1 : 0;
      if (held > 72) tap("Space"), (held = 0);
      const gaps = s.aiSpeeds.map((a) => a.distance - s.distance);
      rows.push({
        t: s.simTime, d: s.distance, v: s.speedMps, boost: s.boostTimer, drift: s.drift, rank: s.rank,
        spin: s.combat[0].spin, boxes: s.combat[0].collected, air: s.surface === "air",
        coins: +(document.querySelector(".coin-hud")?.textContent.match(/\d+/)?.[0] ?? 0),
        ahead: Math.min(1e9, ...gaps.filter((g) => g > 0)), behind: Math.min(1e9, ...gaps.filter((g) => g <= 0).map((g) => -g)),
        spread: Math.max(0, ...gaps) - Math.min(0, ...gaps), lap: s.lapLengthMeters,
      });
      if (i % 300 === 0) await new Promise((r) => setTimeout(r));
    }
    return rows;
  });
  await browser.close();
  const good = [];
  let hits = 0, passes = 0;
  rows.forEach((r, i) => {
    const p = rows[i - 1];
    if (!p) return;
    if (r.rank < p.rank) passes++;
    if (r.spin > 0.5 && p.spin <= 0.05) hits++;
    const step = (at) => r.drift >= at && p.drift < at;
    if (r.boost > p.boost + 0.05 || r.boxes > p.boxes || r.coins > p.coins || r.rank < p.rank || step(0.46) || step(1) || (r.air && !p.air)) good.push(r.t);
  });
  const end = rows.at(-1), waits = good.map((t, i) => t - (good[i - 1] ?? 0));
  const share = (list, f) => Math.round((100 * list.filter(f).length) / Math.max(1, list.length)) + "%";
  console.log(`\n${course} seed ${seed}: ${end.t.toFixed(1)} s, finished ${end.rank}, ${passes} overtakes, hit ${hits} times`);
  console.log(`  good things ${((60 * good.length) / end.t).toFixed(0)} a minute, wait: half under ${quantile(waits, 0.5).toFixed(1)} s, one in ten over ${quantile(waits, 0.9).toFixed(1)} s, longest ${Math.max(...waits).toFixed(1)} s`);
  console.log(`  boosting ${share(rows, (r) => r.boost > 0)} of the time, field ${end.spread.toFixed(0)} m long at the line`);
  for (let lap = 0; lap < 3; lap++) {
    const part = rows.filter((r) => Math.floor(Math.max(0, r.d) / r.lap) === lap);
    console.log(`  lap ${lap + 1}: a rival near ${share(part, (r) => r.ahead < 30 || r.behind < 15)}, nobody within 60 m ${share(part, (r) => r.ahead > 60 && r.behind > 60)}`);
  }
}
