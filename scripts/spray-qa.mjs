// Sprays a kart with a real browser and takes pictures of it.
//
//   node scripts/spray-qa.mjs            desktop, phone lying and phone standing
//   node scripts/spray-qa.mjs desktop    one of them: desktop, land, port
//
// It starts its own server and works on spray-lab.html. Pictures go to
// test-results/spray. Set ANTCARTS_CHROMIUM to use an installed browser.
import { mkdir } from "node:fs/promises";
import { createServer } from "vite";
import { chromium } from "playwright";

const folder = "test-results/spray";
await mkdir(folder, { recursive: true });
const server = await createServer({ server: { port: 0, host: "127.0.0.1", hmr: false }, logLevel: "error" });
await server.listen();
const url = server.resolvedUrls.local[0] + "spray-lab.html";
const browser = await chromium.launch({ executablePath: process.env.ANTCARTS_CHROMIUM || undefined, args: ["--enable-unsafe-swiftshader"] });
const wanted = process.argv[2];
let failed = 0;
const check = (name, ok, note = "") => {
  console.log(ok ? "ok  " : "FAIL", name, note);
  if (!ok) failed++;
};
async function room(name, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.on("pageerror", (e) => check(name + " page error", false, e.stack));
  page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && check(name + " console", false, m.text().slice(0, 400)));
  const sent = [];
  page.on("request", (r) => r.method() !== "GET" && sent.push(r.url()));
  await page.goto(url);
  await page.waitForSelector(".sr", { timeout: 60000 });
  await page.waitForTimeout(700);
  const shot = (what) => page.screenshot({ path: `${folder}/${name}-${what}.png` });
  const box = async () => page.locator(".sr-stage").boundingBox();
  return { context, page, shot, box, sent, name };
}
/** A picture drawn by the browser itself, handed over like a file. */
const drawing = (page, type, w, h) =>
  page.evaluate(async ({ type, w, h }) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), p = c.getContext("2d");
    p.fillStyle = "#fff"; p.fillRect(0, 0, w, h);
    p.fillStyle = "#e33"; p.beginPath(); p.arc(w / 2, h / 2, h * 0.4, 0, 7); p.fill();
    p.fillStyle = "#fd3"; p.beginPath(); p.arc(w / 2, h / 2, h * 0.27, 0, 7); p.fill();
    p.fillStyle = "#234"; for (const s of [-1, 1]) { p.beginPath(); p.arc(w / 2 + s * h * 0.1, h * 0.44, h * 0.045, 0, 7); p.fill(); }
    p.lineWidth = h * 0.03; p.strokeStyle = "#234"; p.beginPath(); p.arc(w / 2, h * 0.5, h * 0.14, 0.3, 2.8); p.stroke();
    const blob = await new Promise((d) => c.toBlob(d, type, 0.9));
    return [...new Uint8Array(await blob.arrayBuffer())];
  }, { type, w, h });
const kept = (page) => page.evaluate(() => new Promise((done) => {
  const r = indexedDB.open("antcarts-designs");
  r.onsuccess = () => {
    const t = r.result.transaction(["designs", "pictures", "worn"]);
    const out = {};
    for (const s of ["designs", "pictures", "worn"]) t.objectStore(s).getAll().onsuccess = (e) => (out[s] = e.target.result);
    t.oncomplete = () => { r.result.close(); done({ designs: out.designs.map((d) => ({ name: d.name, size: d.size, pieces: Object.keys(d.pieces), bytes: Object.values(d.pieces).reduce((n, p) => n + p.picture.size, 0), thumb: d.thumb?.size })), pictures: out.pictures.map((p) => [p.name, p.width, p.height, p.picture.type]), worn: out.worn }); };
  };
}));

if (!wanted || wanted === "desktop") {
  const { page, shot, box, sent, context } = await room("desktop", { viewport: { width: 1440, height: 810 } });
  await shot("0-open");
  // Points are metres on the kart: right, up, back.
  const at = (...p) => page.evaluate((p) => window.sprayRoom.spot(p), p);
  const stroke = async (points, steps = 14) => {
    await page.mouse.move(...(await at(...points[0])));
    await page.mouse.down();
    for (const p of points.slice(1)) await page.mouse.move(...(await at(...p)), { steps });
    await page.mouse.up();
  };
  await page.click('[data-view="1"]');
  await page.waitForTimeout(600);
  await shot("1-side");
  await stroke([[0.58, 0.44, 0.38], [0.6, 0.26, 0.22], [0.6, 0.42, 0.06], [0.6, 0.26, -0.1]]);
  await page.waitForTimeout(400);
  await shot("2-line");
  // Stay in one place until it runs.
  await page.click('[data-color="#2f6bff"]');
  await page.click('[data-cap="wide"]');
  await page.mouse.move(...(await at(0.6, 0.38, 0.1)));
  await page.mouse.down();
  await page.waitForTimeout(2400);
  await page.mouse.up();
  await page.waitForTimeout(900);
  await shot("3-drips");
  await page.click('[data-view="2"]');
  await page.waitForTimeout(600);
  await page.click('[data-tool="fill"]');
  await page.click('[data-color="#1fe0ee"]');
  await page.mouse.click(...(await at(0, 0.585, -0.62)));
  await page.click('[data-tool="spray"]');
  await page.click("[data-dots]");
  await page.click('[data-cap="fat"]');
  await page.click('[data-color="#ff8fd0"]');
  await stroke([[-0.6, 0.12, -1.2], [0.6, 0.12, -1.2]]);
  await page.waitForTimeout(300);
  await shot("4-nose");
  await page.click("[data-undo]");
  await page.waitForTimeout(200);
  await shot("5-undo");
  await page.click("[data-redo]");
  // A picture of one's own.
  await page.click('[data-tool="sticker"]');
  await page.waitForTimeout(500);
  await shot("6-album");
  await page.setInputFiles("input[type=file]", { name: "holiday.jpg", mimeType: "image/jpeg", buffer: Buffer.from(await drawing(page, "image/jpeg", 1800, 1200)) });
  await page.waitForSelector("[data-stick]");
  await page.waitForTimeout(500);
  await shot("7-sticker");
  const knob = await page.locator(".sr-knob").boundingBox();
  await page.mouse.move(knob.x + 22, knob.y + 22);
  await page.mouse.down();
  await page.mouse.move(knob.x + 60, knob.y - 20, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  await shot("8-turned");
  await page.click("[data-stick]");
  await page.click('[data-view="1"]');
  await page.waitForTimeout(500);
  await page.click('[data-house="side-flames"]');
  await page.waitForTimeout(500);
  await page.click("[data-stick]");
  for (const [name, bytes, word] of [["evil.svg", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), /SVG/], ["broken.png", Buffer.from("89504e470d0a1a0a0000000d494844520000010000000100", "hex"), /broken/], ["note.txt", Buffer.from("hello"), /could not read/]]) {
    await page.setInputFiles("input[type=file]", { name, mimeType: "image/png", buffer: bytes });
    await page.waitForFunction((w) => new RegExp(w).test(document.querySelector(".sr-tip").textContent), word.source, { timeout: 8000 }).catch(() => {});
    const said = await page.textContent(".sr-tip");
    check("refuses " + name, word.test(said), said);
  }
  await page.click("[data-save]");
  await page.waitForFunction(() => document.querySelector("[data-save]").textContent === "Saved", null, { timeout: 20000 });
  const store = await kept(page);
  check("saved and worn", store.designs.length === 1 && store.worn.length === 1, JSON.stringify(store));
  await page.click(".sr-top [data-designs]");
  await page.waitForTimeout(400);
  await shot("9-designs");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.waitForSelector(".sr");
  await page.waitForTimeout(1800);
  await page.click('[data-view="1"]');
  await page.waitForTimeout(700);
  await shot("10-again");
  await page.click('[data-tool="fill"]');
  await page.click("[data-all]");
  await page.keyboard.press("Escape");
  check("asks before it closes", await page.locator(".sr-ask").isVisible());
  await shot("11-ask");
  await page.click('[data-answer="1"]');
  check("closes", await page.evaluate(() => window.sprayClosed === true && !document.querySelector(".sr")));
  check("nothing was sent", sent.length === 0, sent.join());
  // The worn design has to turn up in a real race of the same browser.
  if (process.argv[3] === "race") {
    await page.reload();
    await page.waitForTimeout(1500);
    await page.click('[data-tool="fill"]');
    await page.click('[data-color="#8a4dff"]');
    await page.click("[data-all]");
    await page.click("[data-save]");
    await page.waitForFunction(() => document.querySelector("[data-save]").textContent === "Saved", null, { timeout: 30000 });
    // New parts do not take the paint away, and it goes with the kart.
    const keys = await page.evaluate(async () => {
      const [k, p, g, T] = await Promise.all(["/src/render/karts.ts", "/src/render/sprayPaint.ts", "/src/game/kartParts.ts", "/src/render/racerBatch.ts"].map((m) => import(m)));
      const kit = await k.loadKit(null, false);
      const racer = k.createRacer(kit, undefined, 0, 0);
      const wait = () => new Promise((d) => setTimeout(d, 2500));
      const key = () => { let found; racer.traverse((o) => (found ??= o.isMesh ? o.material.customProgramCacheKey() : undefined)); return found; };
      await wait();
      const out = [key()];
      k.refitRacer(racer, { ...g.stockLoadout(), nose: "fish" });
      await wait();
      out.push(key());
      const rival = k.createRacer(kit, 0xff8800, 1, 0);
      await wait();
      rival.traverse((o) => o.isMesh && out.length < 3 && out.push(o.material.customProgramCacheKey()));
      k.disposeRacer(racer);
      void p, T;
      return out;
    });
    check("worn by the player, through a refit, and by nobody else", /spray/.test(keys[0]) && /spray/.test(keys[1]) && !/spray/.test(keys[2]), keys.join(" "));
    await page.setViewportSize({ width: 960, height: 540 });
    await page.goto(url.replace("spray-lab.html", "?track=tokyo&start=1&kart=0&driver=0"));
    await page.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"), null, { timeout: 90000 });
    await page.waitForTimeout(6000);
    await shot("12-race");
  }
  await context.close();
}
for (const [name, width, height] of [["land", 844, 390], ["port", 390, 844]]) {
  if (wanted && wanted !== name) continue;
  const { page, shot, box, context } = await room(name, { viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await shot("0-open");
  const b = await box();
  const cdp = await context.newCDPSession(page);
  const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x: b.x + b.width * x, y: b.y + b.height * y, id })) });
  await page.tap('[data-view="1"]');
  await page.waitForTimeout(700);
  const on = async (...p) => {
    const [x, y] = await page.evaluate((p) => window.sprayRoom.spot(p), p);
    return [(x - b.x) / b.width, (y - b.y) / b.height];
  };
  await touch("touchStart", [await on(0.6, 0.35, 0.3)]);
  for (let i = 1; i <= 12; i++) await touch("touchMove", [await on(0.6, 0.35 + Math.sin(i) * 0.07, 0.3 - i * 0.035)]);
  await touch("touchEnd", []);
  await page.waitForTimeout(500);
  await shot("1-spray");
  check(name + " sprays", await page.locator("[data-undo]").isEnabled());
  // Two fingers turn and come nearer. They must not paint.
  const first = await on(0.6, 0.35, 0.1);
  await touch("touchStart", [first]);
  await touch("touchStart", [first, [first[0] + 0.2, first[1]]]);
  for (let i = 1; i <= 8; i++) await touch("touchMove", [[first[0] - i * 0.018, first[1]], [first[0] + 0.2 - i * 0.002, first[1]]]);
  await touch("touchEnd", []);
  await page.waitForTimeout(400);
  await shot("2-pinched");
  let steps = 0;
  while ((await page.locator("[data-undo]").isEnabled()) && steps < 9) steps++, await page.locator("[data-undo]").click();
  check(name + " pinch paints nothing", steps === 1, steps + " steps to undo");
  await page.tap("[data-redo]");
  await page.tap('[data-tool="sticker"]');
  await page.waitForTimeout(600);
  await shot("3-album");
  await page.locator('[data-house="mark-noodles"]').scrollIntoViewIfNeeded();
  await page.tap('[data-house="mark-noodles"]');
  await page.waitForTimeout(500);
  await shot("4-place");
  await page.tap("[data-stick]");
  await page.tap(".sr-top [data-designs]");
  await page.waitForTimeout(500);
  await shot("5-designs");
  await page.locator(".sr-drawer [data-designs]").tap();
  const small = await page.evaluate(() => [...document.querySelectorAll(".sr button, .sr input:not([type=file])")].filter((n) => n.getClientRects().length).map((n) => [n.outerHTML.slice(0, 60), n.getBoundingClientRect()]).filter(([, r]) => r.width < 40 || r.height < 40 || r.right > innerWidth + 1 && !document.elementFromPoint(innerWidth / 2, r.y + 5)?.closest(".sr-album,.sr-cans,.sr-shelf")).map(([n, r]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`));
  check(name + " buttons are large enough", !small.length, small.join("\n"));
  await context.close();
}
await browser.close();
await server.close();
process.exitCode = failed ? 1 : 0;
