// Photographs racers in the kart studio, at twice the pixel density.
//
//   node scripts/kart-shots.mjs                        eight views of the Razor GT
//   node scripts/kart-shots.mjs name=paint kart=0 driver=0 paint=trophy-sushi views=front,back
//   node scripts/kart-shots.mjs name=wheel shot='{"turn":90,"distance":2,"aim":[0,0.4,-0.7]}'
//   node scripts/kart-shots.mjs wear='{"wheels":"button","number":13}'   other parts
//   node scripts/kart-shots.mjs lite=1 views=back,far                    the distant model
//   node scripts/kart-shots.mjs spin=12 views=back            twelve angles of one turn on a
//        sheet. Light and lines have to keep their shape from one picture to the next.
//        spin=12 step=2 looks at small turns, where flicker would show.
//   node scripts/kart-shots.mjs spray=checker     a test sheet on all that can be sprayed
//   night=1 lights it like a race in Tokyo, grey=1 takes the colour away
//
// It starts its own Vite server for this folder, so no other build can be shown
// by mistake. Pictures go to test-results/karts. Views are listed below.
import { mkdir } from "node:fs/promises";
import { createServer } from "vite";
import { chromium } from "playwright";

export const views = {
  front: { turn: 142, tilt: 12 },
  front2: { turn: 218, tilt: 12 },
  side: { turn: 90, tilt: 6 },
  back: { turn: 28, tilt: 16 },
  tail: { turn: 0, tilt: 14 },
  chase: { turn: 0, tilt: 27, distance: 7, fov: 50, aim: [0, 1.0, -0.4] },
  top: { turn: 30, tilt: 58 },
  far: { turn: 12, tilt: 8, distance: 40, fov: 30, aim: [0, 0.9, 0] },
  engine: { turn: 28, tilt: 26, distance: 2.9, aim: [0, 0.6, 0.85] },
  wheel: { turn: 74, tilt: 8, distance: 2.7, aim: [0.5, 0.45, 0.6] },
  nose: { turn: 150, tilt: 16, distance: 3.2, aim: [0, 0.4, -0.95] },
  seat: { turn: 18, tilt: 44, distance: 3, aim: [0, 0.8, 0] },
};
const args = Object.fromEntries(process.argv.slice(2).map((a) => [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)]));
const folder = "test-results/karts/" + (args.name ?? "now");
await mkdir(folder, { recursive: true });
const server = await createServer({ server: { port: 0, host: "127.0.0.1", hmr: false }, logLevel: "error" });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: process.env.ANTCARTS_CHROMIUM || undefined, args: ["--enable-unsafe-swiftshader"] });
const [width, height] = (args.size ?? "960x720").split("x").map(Number);
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(args.dpr ?? 2) });
page.on("pageerror", (e) => console.log("page error:", e.message));
page.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) console.log(m.text().slice(0, 600)); });
// swap=razor:/tmp/mine.glb shows a model of yours without touching the shared one.
for (const pair of (args.swap ?? "").split(",").filter(Boolean)) {
  const [model, path] = pair.split(":");
  await page.route(`**/karts/${model}.glb`, (route) => route.fulfill({ path }));
}
await page.goto(url + "kart-lab.html");
await page.waitForFunction(() => window.kartLab, null, { timeout: 60000 });
const common = { ...(args.shot ? JSON.parse(args.shot) : {}) };
for (const key of ["kart", "driver", "speed", "steer", "boost", "time"]) if (args[key] !== undefined) common[key] = Number(args[key]);
if (args.color) common.color = Number(args.color);
if (args.paint) common.paint = args.paint;
if (args.wear) common.wear = JSON.parse(args.wear);
for (const key of ["lite", "night", "grey"]) if (args[key]) common[key] = true;
if (args.spray) common.spray = args.spray;
const spin = Number(args.spin ?? 0);
let wanted = args.shot && !args.views ? { shot: {} } : Object.fromEntries((args.views ?? (args.spin ? "back" : "front,side,back,chase,engine,wheel,nose,seat")).split(",").map((v) => [v, views[v]]));
if (spin) {
  const [name, view] = Object.entries(wanted)[0];
  const step = Number(args.step ?? 360 / spin);
  // The kart keeps its light while the lens goes round, as on a turntable.
  wanted = Object.fromEntries(Array.from({ length: spin }, (_, i) => [`${name}-${String(i).padStart(2, "0")}`, { ...view, turn: (view.turn ?? 0) + i * step }]));
}
const cards = [];
for (const [name, view] of Object.entries(wanted)) {
  const info = await page.evaluate((s) => window.kartLab.shoot(s), { ...view, ...common });
  const file = `${folder}/${name}.png`;
  const data = await page.locator("canvas").screenshot({ path: file });
  cards.push({ name, data: data.toString("base64") });
  console.log(file, Math.round(info.triangles), "triangles");
}
if (cards.length > 1) {
  const columns = cards.length > 4 ? 4 : 2, w = cards.length > 4 ? 640 : 800, h = Math.round((w * height) / width);
  const sheet = await browser.newPage({ viewport: { width: columns * w, height: Math.ceil(cards.length / columns) * h } });
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${columns},${w}px)">` + cards.map((c) => `<img width=${w} height=${h} src="data:image/png;base64,${c.data}">`).join(""));
  await sheet.screenshot({ path: `${folder}/sheet.jpg`, type: "jpeg", quality: 88 });
  console.log(`${folder}/sheet.jpg`);
}
await browser.close();
await server.close();
