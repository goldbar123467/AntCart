// Films a moment by the race clock, with rivals, HUD and lights, as a row of
// pictures in one sheet. For anything that moves: the count, a curtain, a jump.
// Needs a preview.
//   ANTCARTS_URL=http://127.0.0.1:4174/ node .claude/skills/build-kart-map/scripts/film.mjs tokyo -3 1.5 0.5
// Arguments: track, first second, last second, seconds between two pictures.
// Second 0 is GO. LAP=2 films the crossing of the line into that lap instead,
// with 0 about twenty metres before it. SIZE=390x844 films on a phone.
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { openRace } from "../../../../scripts/pump.mjs";
const [track, from, to, every] = process.argv.slice(2);
if (!every) throw new Error("Usage: film.mjs <track> <from> <to> <every>");
const out = resolve(import.meta.dirname, "../../../../test-results/film");
mkdirSync(out, { recursive: true });
const [width, height] = (process.env.SIZE ?? "800x450").split("x").map(Number),
  lap = Number(process.env.LAP ?? 1);
const { browser, page, errors } = await openRace({ track, viewport: { width, height }, preset: "high", skipDraws: true, seed: 5 });
await page.evaluate(async (lap) => {
  window.__zero = 0;
  for (let i = 0; lap > 1 && i < 60 * 200; i++) {
    const s = window.__drive();
    if (s.distance > (lap - 1) * s.lapLengthMeters - 20) break;
    window.__pump(1000 / 60);
    if (i % 300 === 0) await new Promise((r) => setTimeout(r));
  }
  if (lap > 1) window.__zero = window.antcartsDebug().simTime;
}, lap);
const shots = [];
for (let t = Number(from); t <= Number(to) + 1e-6; t += Number(every)) {
  const label = await page.evaluate((t) => {
    const clock = () => {
      const s = window.antcartsDebug();
      return s.countdown > 0 ? -s.countdown : s.simTime - window.__zero;
    };
    for (let i = 0; i < 1500 && clock() < t; i++) {
      window.__drive();
      window.__pump(1000 / 60);
    }
    window.__rasterize = true;
    window.__pump(1000 / 60);
    window.__rasterize = false;
    return `${clock().toFixed(2)} s, ${window.antcartsDebug().distance.toFixed(0)} m`;
  }, t);
  shots.push({ label, image: (await page.screenshot({ type: "jpeg", quality: 85 })).toString("base64") });
}
const url = await page.evaluate(async (shots) => {
  const images = await Promise.all(shots.map(({ image }) => createImageBitmap(new Blob([Uint8Array.from(atob(image), (c) => c.charCodeAt(0))], { type: "image/jpeg" }))));
  const wide = images[0].width > images[0].height,
    cols = Math.min(images.length, wide ? 3 : 5),
    w = wide ? 640 : 380,
    h = Math.round((images[0].height * w) / images[0].width);
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [w * cols, h * Math.ceil(images.length / cols)];
  const c = sheet.getContext("2d");
  c.font = "bold 18px sans-serif";
  images.forEach((image, i) => {
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
    c.drawImage(image, x, y, w, h);
    c.fillStyle = "#000c";
    c.fillRect(x, y + h - 26, c.measureText(shots[i].label).width + 16, 26);
    c.fillStyle = "#fff";
    c.fillText(shots[i].label, x + 8, y + h - 7);
  });
  return sheet.toDataURL("image/jpeg", 0.88);
}, shots);
const file = resolve(out, `${track}-lap${lap}.jpg`);
writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
console.log(file);
const real = errors.filter((e) => !/ReadPixels|KHR_parallel|GPU stall/.test(e));
if (real.length) console.log(real.slice(0, 5).map((e) => e.slice(0, 400)));
await browser.close();
