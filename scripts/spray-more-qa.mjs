// The rest of the spray room, one short check each. See spray-qa.mjs for the first
// half. Pictures go to test-results/spray.
//
//   node scripts/spray-more-qa.mjs [hands|keys|files|store|garage|other]
//
// `files` wants a folder in SPRAY_IMPORTS with clear.png, pic.webp, two.gif and
// phone.jpg (lying down, turned by its EXIF, top yellow and bottom blue).
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "vite";
import { chromium } from "playwright";
const folder = "test-results/spray";
await mkdir(folder, { recursive: true });
const server = await createServer({ server: { port: 0, host: "127.0.0.1", hmr: false }, logLevel: "error" });
await server.listen();
const home = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: process.env.ANTCARTS_CHROMIUM || undefined, args: ["--enable-unsafe-swiftshader"] });
const only = process.argv[2];
let failed = 0;
const check = (name, ok, note = "") => {
  console.log(ok ? "ok  " : "FAIL", name, note);
  if (!ok) failed++;
};
async function room(name, { options = {}, query = "", init } = {}) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 720 }, ...options });
  const page = await context.newPage();
  page.on("pageerror", (e) => check(name + " page error", false, e.stack));
  if (init) await page.addInitScript(init);
  await page.goto(home + "spray-lab.html" + query);
  await page.waitForSelector(".sr", { timeout: 60000 });
  await page.waitForTimeout(700);
  const at = (...p) => page.evaluate((p) => window.sprayRoom.spot(p), p);
  const tip = () => page.textContent(".sr-tip");
  const said = (word) => page.waitForFunction((w) => new RegExp(w).test(document.querySelector(".sr-tip").textContent), word, { timeout: 9000 }).then(() => true, () => false);
  const steps = async () => {
    let n = 0;
    while (await page.locator("[data-undo]").isEnabled()) n++, await page.click("[data-undo]");
    for (let i = 0; i < n; i++) await page.click("[data-redo]");
    return n;
  };
  return { context, page, at, tip, said, steps, shot: (what) => page.screenshot({ path: `${folder}/more-${name}-${what}.png` }) };
}
const side = [0.6, 0.35, 0.1];
/** Pixels of the kart on the page round a point, as an average colour. */
const colorNear = async (page, [x, y]) => {
  const png = (await page.screenshot({ clip: { x: x - 3, y: y - 3, width: 6, height: 6 } })).toString("base64");
  return page.evaluate(async (d) => {
    const image = new Image();
    image.src = "data:image/png;base64," + d;
    await image.decode();
    const c = document.createElement("canvas"), p = c.getContext("2d");
    c.width = c.height = 1;
    p.drawImage(image, 0, 0, 1, 1);
    return [...p.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, png);
};
const hand = async (page, spot, wait = 60) => {
  await page.mouse.move(...spot);
  await page.mouse.down();
  await page.waitForTimeout(wait);
  await page.mouse.up();
  await page.waitForTimeout(350);
};
/** Files from inside the page, by the clipboard or by the mouse. */
const hand_over = (page, kind) =>
  page.evaluate(async (kind) => {
    const c = Object.assign(document.createElement("canvas"), { width: 300, height: 300 }), p = c.getContext("2d");
    p.fillStyle = "#e02020";
    p.fillRect(0, 0, 300, 300);
    const box = new DataTransfer();
    box.items.add(new File([await new Promise((d) => c.toBlob(d))], kind + ".png", { type: "image/png" }));
    if (kind === "paste") document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: box, bubbles: true, cancelable: true }));
    else document.querySelector(".sr-stage").dispatchEvent(new DragEvent("drop", { dataTransfer: box, bubbles: true, cancelable: true }));
  }, kind);

const parts = {
  async hands() {
    const { page, at, steps, said, shot, context } = await room("hands");
    await page.click('[data-view="1"]');
    await page.waitForTimeout(700);
    const spot = await at(...side);
    const bare = await colorNear(page, spot);
    await hand(page, spot);
    const red = await colorNear(page, spot);
    check("sprays", Math.abs(red[0] - bare[0]) + Math.abs(red[1] - bare[1]) > 120, `${bare} to ${red}`);
    await page.click('[data-color="#2f6bff"]');
    await page.click('[data-tool="pick"]');
    await hand(page, spot);
    check("eyedropper takes the red and goes back to the can", (await page.getAttribute('[data-color="#ff2e63"]', "aria-checked")) === "true" && (await page.getAttribute('[data-tool="spray"]', "aria-checked")) === "true");
    await page.click('[data-tool="pick"]');
    await hand(page, await at(0.6, 0.35, 0.33));
    check("eyedropper on bare paint explains itself", await said("own colour"));
    await page.click('[data-tool="thinner"]');
    await page.click('[data-cap="fat"]');
    await hand(page, spot);
    const again = await colorNear(page, spot);
    check("thinner brings the body back", Math.abs(again[0] - bare[0]) + Math.abs(again[1] - bare[1]) < 40, `${again}`);
    for (const kind of ["paste", "drop"]) {
      await hand_over(page, kind);
      await page.waitForSelector("[data-stick]", { timeout: 9000 }).catch(() => {});
      await page.waitForTimeout(400);
      check(kind + " puts a picture on the kart", (await page.locator(".sr-place strong").textContent().catch(() => "")) === kind);
      await shot(kind);
      await page.click("[data-stick]");
    }
    check("four strokes to undo", (await steps()) === 4, String(await steps()));
    // The bonnet: a picture first, the number steps aside, and comes back with undo.
    await page.click('[data-view="2"]');
    await page.waitForTimeout(700);
    await page.locator("[data-picture]").first().click();
    await page.waitForSelector("[data-hide=number]");
    check("the number steps aside for a picture", (await page.getAttribute("[data-hide=number]", "aria-checked")) === "true", await page.textContent(".sr-tip"));
    await page.waitForTimeout(300);
    await shot("bonnet");
    await page.click("[data-hide=number]");
    await page.waitForTimeout(300);
    await shot("bonnet-number");
    await page.click("[data-hide=number]");
    await page.click("[data-stick]");
    check("a way to bring it back", await page.locator("[data-show=number]").isVisible());
    await page.click("[data-undo]");
    check("undo brings the number back", !(await page.locator("[data-show=number]").isVisible()));
    await page.click("[data-redo]");
    await page.click("[data-save]");
    await page.waitForFunction(() => document.querySelector("[data-save]").textContent === "Saved", null, { timeout: 30000 });
    await page.reload();
    await page.waitForSelector(".sr");
    await page.waitForTimeout(1800);
    await page.click('[data-view="2"]');
    await page.click('[data-tool="sticker"]');
    await page.waitForTimeout(700);
    check("the design remembers it", await page.locator("[data-show=number]").isVisible());
    await shot("kept");
    await context.close();
  },
  async keys() {
    const { page, steps, context, shot } = await room("keys", { options: { reducedMotion: "reduce" } });
    const key = (k) => page.keyboard.press(k);
    const focus = () => page.evaluate(() => { const e = document.activeElement; return [e.dataset.tool ?? e.dataset.view ?? "", e.className, getComputedStyle(e).outlineStyle, e.closest(".sr") !== null].join("|"); });
    const seen = new Set();
    let ring = true;
    for (let i = 0; i < 60; i++) {
      await key("Tab");
      const f = await focus();
      if (!f.endsWith("true")) check("focus stays in the room", false, f);
      ring &&= f.includes("|solid|");
      seen.add(await page.evaluate(() => document.activeElement.outerHTML.slice(0, 90)));
    }
    check("every stop shows a ring", ring);
    check("tab walks round and stays inside", seen.size > 12 && seen.size < 40, seen.size + " stops");
    await page.focus('[data-tool="spray"]');
    await key("ArrowDown");
    check("arrows choose a tool", (await focus()).startsWith("fill"), await focus());
    await page.focus("[data-all]");
    await key("Enter");
    await page.waitForTimeout(300);
    check("the whole kart by key", await page.locator("[data-undo]").isEnabled());
    await key("Control+z");
    check("ctrl z", !(await page.locator("[data-undo]").isEnabled()));
    await key("Control+y");
    await key("s");
    await page.focus('[data-house="mark-moon"]');
    await key("Enter");
    await page.waitForSelector("[data-size]");
    await page.focus("[data-size]");
    const size = await page.inputValue("[data-size]");
    for (let i = 0; i < 5; i++) await key("ArrowRight");
    check("size by key", (await page.inputValue("[data-size]")) > size);
    await page.focus("[data-stick]");
    await key("Enter");
    await page.waitForTimeout(300);
    check("two strokes by keys alone", (await steps()) === 2);
    const slow = await page.evaluate(() => [...document.querySelectorAll(".sr *")].filter((n) => parseFloat(getComputedStyle(n).transitionDuration) > 0).length);
    check("reduced motion: nothing slides", slow === 0, slow + " still do");
    const before = await page.evaluate(() => window.sprayRoom.spot([0.6, 0.35, 0.1]));
    await page.focus('[data-view="3"]');
    await key("Enter");
    await page.waitForTimeout(150);
    const after = await page.evaluate(() => window.sprayRoom.spot([0.6, 0.35, 0.1]));
    await page.waitForTimeout(500);
    const later = await page.evaluate(() => window.sprayRoom.spot([0.6, 0.35, 0.1]));
    check("reduced motion: the view jumps", Math.hypot(after[0] - before[0], after[1] - before[1]) > 20 && Math.hypot(after[0] - later[0], after[1] - later[1]) < 1);
    await key("Escape");
    check("escape asks", await page.locator(".sr-ask").isVisible());
    await key("Escape");
    check("escape again stays", (await page.locator(".sr-ask").isHidden()) && (await page.locator(".sr").count()) === 1);
    await shot("end");
    await context.close();
  },
  async files() {
    const { page, context, shot } = await room("files");
    const kept = () => page.evaluate(() => new Promise((done) => {
      const r = indexedDB.open("antcarts-designs");
      r.onsuccess = () => {
        const q = r.result.transaction("pictures").objectStore("pictures").getAll();
        q.onsuccess = async () => {
          r.result.close();
          const p = q.result.sort((a, b) => b.added - a.added)[0];
          const image = await createImageBitmap(p.picture), c = document.createElement("canvas");
          c.width = image.width; c.height = image.height;
          const pen = c.getContext("2d");
          pen.drawImage(image, 0, 0);
          const at = (x, y) => [...pen.getImageData(x * c.width, y * c.height, 1, 1).data];
          const text = new TextDecoder("latin1").decode(await p.picture.arrayBuffer());
          done({ name: p.name, w: p.width, h: p.height, type: p.picture.type, corner: at(0.02, 0.02), top: at(0.5, 0.2), bottom: at(0.5, 0.8), middle: at(0.5, 0.5), exif: /Exif|SecretCam/.test(text) });
        };
      };
    }));
    for (const [file, fine] of [
      ["clear.png", (k) => k.corner[3] === 0 && k.middle[0] > 230 && k.w === 600],
      ["pic.webp", (k) => k.w === 600 && k.middle[1] > 180],
      ["two.gif", (k) => k.middle[0] > 200 && k.middle[2] < 80],
      ["phone.jpg", (k) => k.w === 768 && k.h === 1024 && k.top[0] > 200 && k.bottom[2] > 180 && !k.exif],
    ]) {
      await page.setInputFiles("input[type=file]", { name: file, mimeType: "", buffer: await readFile(`${process.env.SPRAY_IMPORTS}/${file}`) });
      await page.waitForFunction((n) => document.querySelector(".sr-place strong")?.textContent === n, file.split(".")[0], { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(400);
      const k = await kept();
      check("takes " + file, k.name === file.split(".")[0] && fine(k), JSON.stringify(k));
      await shot(file.split(".")[0]);
      if (file === "phone.jpg") {
        await page.click("[data-cutout]");
        await page.waitForTimeout(500);
        await shot("phone-plain");
      }
      await page.click("[data-drop]");
    }
    await context.close();
  },
  async store() {
    const blocked = await room("blocked", { init: () => { IDBFactory.prototype.open = () => { throw new DOMException("no", "SecurityError"); }; } });
    check("blocked storage is told at once", await blocked.said("will not let us keep"), await blocked.tip());
    await blocked.page.click('[data-tool="fill"]');
    await blocked.page.click("[data-all]");
    await blocked.page.click("[data-save]");
    check("saving says why it cannot", await blocked.said("will not let us keep"));
    await blocked.page.click(".sr-top [data-designs]");
    check("the drawer says it as well", /will not let us keep/.test(await blocked.page.textContent(".sr-drawer")));
    await blocked.page.keyboard.press("Escape");
    await hand_over(blocked.page, "paste");
    await blocked.page.waitForSelector("[data-stick]");
    check("a picture can still be used", true);
    await blocked.shot("blocked");
    await blocked.context.close();
    const full = await room("full");
    const cdp = await full.context.newCDPSession(full.page);
    await full.page.click('[data-tool="fill"]');
    await full.page.click("[data-all]");
    await cdp.send("Storage.overrideQuotaForOrigin", { origin: new URL(home).origin, quotaSize: 1024 });
    await full.page.click("[data-save]");
    check("a full device is told", await full.said("device is full"), await full.tip());
    check("the paint is still there and not called saved", /^Save/.test(await full.page.textContent("[data-save]")) && (await full.page.locator("[data-undo]").isEnabled()));
    await full.shot("full");
    await cdp.send("Storage.overrideQuotaForOrigin", { origin: new URL(home).origin });
    await full.page.click("[data-save]");
    check("and saves when there is room again", await full.said("is dry"), await full.tip());
    await full.context.close();
  },
  async garage() {
    for (const [name, options] of [
      ["desktop", { viewport: { width: 1280, height: 720 } }],
      ["land", { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }],
      ["port", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
    ]) {
      const context = await browser.newContext(options), page = await context.newPage();
      page.on("pageerror", (e) => check(name + " page error", false, e.stack));
      await page.goto(home + "?garage=1");
      const press = async (query) => {
        const spot = page.locator(query).first();
        await spot.scrollIntoViewIfNeeded();
        await (options.hasTouch ? spot.tap() : spot.click());
      };
      await page.waitForSelector(".hangar.is-active", { timeout: 90000 });
      await page.waitForFunction(() => !document.querySelector("#loading"), null, { timeout: 60000 });
      await press('[data-pagepick="parts"]');
      await press('[data-bench="paint"]');
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${folder}/more-garage-${name}-1.png` });
      await press("[data-spray-room]");
      await page.waitForSelector(".sr", { timeout: 20000 });
      await page.waitForTimeout(1500);
      check(name + " garage opens the room", !(await page.locator(".hangar").evaluate((n) => n.classList.contains("is-active"))));
      await press('[data-tool="fill"]');
      await press('[data-color="#8a4dff"]');
      await press("[data-all]");
      await press("[data-save]");
      await page.waitForFunction(() => document.querySelector("[data-save]").textContent === "Saved", null, { timeout: 40000 });
      await page.screenshot({ path: `${folder}/more-garage-${name}-2.png` });
      await press("[data-leave]");
      await page.waitForSelector(".sr", { state: "detached" });
      await page.waitForTimeout(3000);
      check(name + " and comes back to the garage", await page.locator(".hangar.is-active").isVisible());
      check(name + " focus is on the button again", await page.evaluate(() => "sprayRoom" in document.activeElement.dataset && !document.querySelector("[inert]")));
      await page.screenshot({ path: `${folder}/more-garage-${name}-3.png` });
      if (name === "desktop") {
        await press("[data-spray-room]");
        await page.waitForSelector(".sr");
        await page.waitForTimeout(1200);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(700);
        check("escape leaves the room and not the garage", (await page.locator(".sr").count()) === 0 && (await page.locator(".hangar.is-active").isVisible()));
      }
      await context.close();
    }
  },
  async other() {
    for (const [kart, name] of [[1, "tape"], [2, "flint"], [3, "clip"], [4, "jaw"], [5, "rugpull"]]) {
      const { page, context, shot, at } = await room(name, { query: "?driver=1&kart=" + kart });
      await page.click('[data-tool="fill"]');
      await page.click('[data-color="#8a4dff"]');
      await page.click("[data-all]");
      await page.click('[data-view="2"]');
      await page.waitForTimeout(700);
      await hand_over(page, "paste");
      await page.waitForSelector("[data-stick]", { timeout: 9000 }).catch(() => {});
      await page.waitForTimeout(400);
      check(name + " takes a picture", await page.locator("[data-stick]").isVisible(), (await page.locator("[data-hide]").count()) ? "number under it" : "");
      await shot("nose");
      if (await page.locator("[data-stick]").isVisible()) await page.click("[data-stick]");
      await page.click('[data-view="1"]');
      await page.waitForTimeout(700);
      await shot("side");
      void at;
      await context.close();
    }
  },
};
for (const [name, run] of Object.entries(parts))
  if (!only || only === name) await run().catch((e) => check(name, false, e.message));
await browser.close();
await server.close();
process.exitCode = failed ? 1 : 0;
