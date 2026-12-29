// Nothing drawn may stand where a kart or the chase camera has to pass.
//   ANTCARTS_URL=http://127.0.0.1:4174/ node scripts/corridor-qa.mjs tokyo [lap ...]
import { openRace } from "./pump.mjs";
const [track = "tokyo", ...laps] = process.argv.slice(2);
const { browser, page, errors } = await openRace({ track, viewport: { width: 320, height: 180 }, preset: "low", skipDraws: true, params: process.env.PARAMS ?? "" });
let bad = 0;
for (const lap of laps.length ? laps.map(Number) : [1, 2, 3]) {
  const { segments, triangles, found } = await page.evaluate((lap) => window.antcartsCorridor(lap), lap);
  console.log(`${track} lap ${lap}: ${found.length} obstructions, ${triangles} triangles, ${segments} rays`);
  bad += found.length;
  for (const f of found.slice(0, 60)) console.log(`  ${f.deck} ${f.d} m, lane ${f.lane}, ${f.height} m up: ${f.by} (${f.hits}) at ${f.at}`);
}
const real = errors.filter((e) => !/ReadPixels|KHR_parallel/.test(e));
if (real.length) console.log(real.slice(0, 5));
await browser.close();
process.exitCode = bad || real.length ? 1 : 0;
