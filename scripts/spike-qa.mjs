// Finds single slow frames over a whole race. Averages hide them, and one 20 ms
// frame a lap is what a player calls lag. Counts main-thread time only.
//   npm run build && npm run preview, then: node scripts/spike-qa.mjs tokyo ice
import { openRace } from "./pump.mjs";
const all = ["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt", "maki"];
const tracks = process.argv.length > 2 ? process.argv.slice(2) : all;
const limit = Number(process.env.LIMIT ?? 5);
async function check(track) {
  const { browser, page } = await openRace({ track, viewport: { width: 320, height: 180 }, skipDraws: true });
  const r = await page.evaluate(async (limit) => {
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    key("keydown", "KeyW");
    const times = [], spikes = [];
    let s = window.antcartsDebug(), quiet = 0;
    for (let i = 0; i < 60 * 230 && s.phase === "race"; i++) {
      // Collect between frames, so that a pause for garbage is not blamed on
      // whichever frame it happened to land in.
      if (i % 240 === 0) { window.gc?.(); await new Promise((r) => setTimeout(r)); quiet = 3; }
      window.__glReset();
      const t = performance.now();
      window.__pump(1000 / 60);
      const ms = performance.now() - t, last = s;
      s = window.antcartsDebug();
      const bend = Math.abs(s.lateral) > 0.7;
      key(bend && s.lateral > 0 ? "keydown" : "keyup", "KeyA");
      key(bend && s.lateral < 0 ? "keydown" : "keyup", "KeyD");
      key(i % 150 < 70 ? "keydown" : "keyup", "ShiftLeft");
      if (i % 200 === 100) { key("keydown", "Space"); key("keyup", "Space"); }
      if (quiet-- > 0) continue;
      times.push(ms);
      const g = window.__gl;
      if (ms > limit) spikes.push({ ms: +ms.toFixed(1), at: Math.round(s.distance), lap: s.lap, note: [last.lap !== s.lap && "LAP", last.phase !== s.phase && "PHASE", last.surface !== s.surface && s.surface, g.programs && "programs " + g.programs, g.textures && "textures " + g.textures, g.firstUploads && "buffers " + g.firstUploads].filter(Boolean).join(" ") });
    }
    times.sort((a, b) => a - b);
    const q = (p) => +times[Math.floor((times.length - 1) * p)].toFixed(2);
    return { frames: times.length, end: s.phase, p50: q(0.5), p99: q(0.99), p999: q(0.999), max: q(1), spikes };
  }, limit);
  await browser.close();
  console.log(`${track.padEnd(6)} ${r.frames} frames to ${r.end}  p50 ${r.p50}  p99 ${r.p99}  p99.9 ${r.p999}  max ${r.max} ms  over ${limit} ms: ${r.spikes.length}`);
  for (const x of r.spikes.sort((a, b) => b.ms - a.ms).slice(0, 7)) console.log(`   ${x.ms} ms at ${x.at} m lap ${x.lap} ${x.note}`);
}
const queue = [...tracks];
await Promise.all([0, 1].map(async () => { while (queue.length) await check(queue.shift()); }));
