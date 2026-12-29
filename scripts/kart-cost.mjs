// What the racers cost on the starting grid, against the whole picture.
//   ANTCARTS_URL=http://127.0.0.1:4174/ node scripts/kart-cost.mjs tokyo
// Counts triangles and draw calls on High at three moments of the count and
// four of the race. "racers" are the meshes that carry the joint palette.
import { openRace } from "./pump.mjs";
const track = process.argv[2] ?? "tokyo";
const { browser, page } = await openRace({ track, viewport: { width: 960, height: 540 }, preset: "high", skipDraws: true, seed: 5 });
const rows = await page.evaluate(async () => {
  const P = WebGL2RenderingContext.prototype;
  // Racers are told apart by the uniform that only their programs have.
  const known = new Map();
  let racer = false;
  const use = P.useProgram;
  P.useProgram = function (p) {
    use.call(this, p);
    if (p && !known.has(p)) known.set(p, !!this.getUniformLocation(p, "joints[0]"));
    racer = p ? known.get(p) : false;
  };
  const seen = { draws: 0, tris: 0, racerDraws: 0, racerTris: 0 };
  for (const [name, count] of [["drawElements", (a) => a[1] / 3], ["drawArrays", (a) => a[2] / 3], ["drawElementsInstanced", (a) => (a[1] / 3) * a[4]], ["drawArraysInstanced", (a) => (a[2] / 3) * a[3]]]) {
    const old = P[name];
    P[name] = function (...a) {
      const n = count(a);
      seen.draws++, (seen.tris += n);
      if (racer) seen.racerDraws++, (seen.racerTris += n);
      return old.apply(this, a);
    };
  }
  const out = [];
  for (const stop of [-2.5, -1.2, -0.1, 0.6, 1.5, 4, 8]) {
    for (let i = 0; i < 4000; i++) {
      const s = window.__drive({ cut: false });
      if ((s.countdown > 0 ? -s.countdown : s.simTime) >= stop) break;
      window.__pump(1000 / 60);
      if (i % 200 === 0) await new Promise((r) => setTimeout(r));
    }
    // The shadow map is not redrawn on every frame, so report the dearest of four.
    let most = null;
    for (let i = 0; i < 4; i++) {
      for (const k in seen) seen[k] = 0;
      window.__pump(1000 / 60);
      if (!most || seen.tris > most.tris) most = { ...seen };
    }
    out.push({ at: stop + " s", ...Object.fromEntries(Object.entries(most).map(([k, v]) => [k, Math.round(v)])) });
  }
  return out;
});
console.table(rows);
await browser.close();
