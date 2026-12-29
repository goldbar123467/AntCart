// Takes pictures of a circuit and lays them out on one contact sheet. A person
// has to look at the game to judge it, and this is the quickest way to do so.
//
//   npm run build && npm run preview          (or point ANTCARTS_URL elsewhere)
//   node scripts/photo.mjs drive tokyo 60,170,300,430     from the driver's seat
//   node scripts/photo.mjs drive tokyo 780,1700 --cut     taking every shortcut
//   node scripts/photo.mjs start tokyo                    countdown and first seconds
//   node scripts/photo.mjs look tokyo top:-20:0:330 eye:14:26:-20:48:30:-143 --lap=2
//        free camera without fog: top:x:z:height, or eye:x:y:z:lookx:looky:lookz
//
// Metres count on over the laps, so 1500 is early on lap two of Tokyo. Set
// ANTCARTS_CHROMIUM to use an installed browser. Pictures go to test-results/photo.
import { mkdir, writeFile } from "node:fs/promises";
import { openRace } from "./pump.mjs";
const flags = process.argv.slice(2).filter((a) => a.startsWith("--"));
const [mode = "drive", track = "tokyo", ...rest] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const cut = flags.includes("--cut"),
  lap = Number(flags.find((f) => f.startsWith("--lap="))?.slice(6) ?? 1);
const folder = "test-results/photo";
await mkdir(folder, { recursive: true });
const size = { width: 960, height: 540 };
const { browser, page, errors } = await openRace({ track, viewport: size, preset: "high", skipDraws: true, seed: 5, params: process.env.PARAMS ?? "", observe: mode === "look" });
const shots = [];
async function keep(name, note) {
  const data = await page.screenshot({ type: "jpeg", quality: 86 });
  const file = `${folder}/${track}-${mode}-${name.replace(/[^\w.-]+/g, "_")}.jpg`;
  await writeFile(file, data);
  shots.push({ data: data.toString("base64"), note: `${name}  ${note}` });
}
/** Plays with the scripted driver until `until(state)` holds, then draws one frame. */
const play = (stop) =>
  page.evaluate(
    async ({ stop, cut }) => {
      let s = window.antcartsDebug();
      for (let i = 0; i < 14000; i++) {
        s = window.__drive({ cut });
        const now = stop.metres !== undefined ? s.distance : s.countdown > 0 ? -s.countdown : s.simTime;
        if (now >= (stop.metres ?? stop.seconds) || s.phase !== "race") break;
        window.__pump(1000 / 60);
        if (i % 200 === 0) await new Promise((r) => setTimeout(r));
      }
      window.__rasterize = true;
      window.__pump(1000 / 60);
      window.__rasterize = false;
      return `${Math.round(s.distance)} m, ${s.speedMps.toFixed(0)} m/s, ${s.calls} calls`;
    },
    { stop, cut },
  );
if (mode === "drive")
  for (const metres of (rest[0] ?? "60,300,600,900,1200").split(",").map(Number)) await keep(String(metres).padStart(4, "0"), await play({ metres }));
else if (mode === "start")
  for (const seconds of [-2.3, -1.2, -0.1, 0.6, 1.5, 2.5, 3.5, 4.5, 5.5]) await keep(`${seconds}s`, await play({ seconds }));
else {
  await page.evaluate(() => {
    for (let i = 0; i < 400 && window.antcartsDebug().countdown > 0; i++) window.__pump(1000 / 60);
    document.querySelectorAll("body > *:not(#app)").forEach((e) => (e.style.visibility = "hidden"));
  });
  for (const view of rest) {
    const [kind, ...v] = view.split(":").map((x, i) => (i ? Number(x) : x));
    await page.evaluate(
      async ({ kind, v, lap, aspect }) => {
        // Puts the scenery into the state of that lap.
        await window.antcartsCorridor(lap, 0, 1);
        const renderer = window.__three.filter((x) => x.renderBufferDirect).at(-1);
        const scene = window.__three.filter((x) => x.isScene).sort((a, b) => b.children.length - a.children.length)[0];
        window.__eye ??= (() => {
          let seen;
          const draw = renderer.render;
          renderer.render = function (s, c) {
            if (c.isPerspectiveCamera) seen = c;
            return draw.call(this, s, c);
          };
          window.__pump(1);
          renderer.render = draw;
          return seen.clone();
        })();
        const eye = window.__eye;
        Object.assign(eye, { aspect, fov: kind === "top" ? 50 : 62, near: 0.3, far: 1500 });
        eye.updateProjectionMatrix();
        eye.up.set(0, kind === "top" ? 0 : 1, kind === "top" ? -1 : 0);
        if (kind === "top") eye.position.set(v[0], v[2], v[1] + 0.01), eye.lookAt(v[0], 0, v[1]);
        else eye.position.set(v[0], v[1], v[2]), eye.lookAt(v[3], v[4], v[5]);
        eye.updateMatrixWorld(true);
        // Push the fog out of sight. Taking it away would recompile the paints.
        const { near, far } = scene.fog;
        Object.assign(scene.fog, { near: 1e5, far: 2e5 });
        window.__rasterize = true;
        renderer.setRenderTarget(null);
        renderer.render(scene, eye);
        window.__rasterize = false;
        Object.assign(scene.fog, { near, far });
      },
      { kind, v, lap, aspect: size.width / size.height },
    );
    await keep(view, `lap ${lap}`);
  }
}
const columns = shots.length > 4 ? 3 : 2;
const sheet = await browser.newPage({ viewport: { width: columns * 640, height: Math.ceil(shots.length / columns) * 384 } });
await sheet.setContent(
  `<body style="margin:0;background:#111;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(${columns},640px)">` +
    shots.map((s) => `<div style="height:384px"><img width=640 height=360 src="data:image/jpeg;base64,${s.data}"><div style="padding:2px 6px">${s.note}</div></div>`).join(""),
);
await sheet.screenshot({ path: `${folder}/sheet-${track}-${mode}.jpg`, type: "jpeg", quality: 86 });
console.log(`${folder}/sheet-${track}-${mode}.jpg`);
const real = errors.filter((e) => !/ReadPixels|KHR_parallel/.test(e));
if (real.length) console.log(real.slice(0, 5));
await browser.close();
