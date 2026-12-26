// Exercise actual same-origin Web Locks, a stale tab and a quota failure.
// A fresh, disposable Chromium context gets one deterministic finish fixture.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5190/";
const folder = "test-results/story-storage";
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-webgl", "--enable-gpu"] });
const context = await browser.newContext({ viewport: { width: 844, height: 390 }, reducedMotion: "reduce" });
const result = { errors: [], notices: [] };
const makePage = async () => {
  const page = await context.newPage();
  page.on("pageerror", error => result.errors.push(error.message));
  page.on("dialog", async d => { result.notices.push(d.message()); await d.dismiss(); });
  page.on("console", m => { if (["warning", "error"].includes(m.type())) result.errors.push(m.text()); });
  await page.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, ws => {
    ws.onMessage(() => {});
    ws.send(JSON.stringify({ type: "connected" }));
  });
  return page;
};
const deck = async page => {
  await page.goto(base + "?story=deck");
  await page.waitForSelector(".frequency.is-active [data-do=advance]");
  await page.waitForSelector("#loading", { state: "hidden" });
};
const read = p => p.evaluate(() => JSON.parse(localStorage.getItem("antcarts:story1")));
const act = (p, name) => p.locator(".frequency [data-do=" + name + "]").first().click();
const snap = (p, name) => p.screenshot({ path: folder + "/" + name + ".jpg", quality: 92 });
try {
  const a = await makePage(), b = await makePage();
  await a.goto(base);
  await a.waitForSelector(".story-entry");
  result.seed = await a.evaluate(async () => {
    const story = await import("/src/game/campaign/state.ts");
    const { commitStory } = await import("/src/game/campaign/save.ts");
    const s = await commitStory(story.newStory({ kart: 0, driver: 0 }, 17), story.startStoryRace);
    const data = await commitStory(s, v => story.settleStory(v, {
      id: v.active.id, line: "12345670", time: 195, mastery: true,
    }));
    return { data, locks: !!navigator.locks, staleLink: story.storyURL(location.href, s).href };
  });
  assert.ok(result.seed.locks);
  await Promise.all([deck(a), deck(b)]);
  await Promise.all([act(a, "parcels"), act(b, "parcels")]);
  await Promise.all([act(a, "open"), act(b, "open")]);
  await Promise.all([a,b].map(p => p.waitForSelector(".frequency[data-page=reveal],.frequency .fm-error:not(:empty)")));
  const loser = await a.locator(".frequency .fm-error").isVisible() ? a : b;
  assert.match(await loser.locator(".fm-error").innerText(), /another tab/i);
  await snap(loser, "stale");
  result.afterOpen = await read(loser);
  assert.equal(result.afterOpen.workshop.receipts.length, 1);
  assert.equal(result.afterOpen.revision, result.seed.data.revision + 1);
  await loser.goto(result.seed.staleLink);
  await loser.waitForSelector(".frequency.is-active .fm-place");
  assert.deepEqual(await read(loser), result.afterOpen);
  await act(loser, "parts");
  await loser.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key !== "antcarts:story1") return original.call(this, key, value);
      Storage.prototype.setItem = original;
      throw new DOMException("Storage full", "QuotaExceededError");
    };
  });
  await act(loser, "buy");
  await loser.waitForSelector(".fm-error:not(:empty)");
  await snap(loser, "retry");
  assert.deepEqual(await read(loser), result.afterOpen);
  await act(loser, "buy");
  await loser.waitForSelector(".frequency [data-do=remove]");
  result.afterRetry = await read(loser);
  assert.equal(result.afterRetry.workshop.fitted.motor, 1);
  assert.equal(result.afterRetry.workshop.rivets, 0);
  await act(loser, "home");
  await act(loser, "advance");
  await loser.waitForSelector(".frequency [data-do=race]");
  await snap(loser, "resumed");
  await loser.evaluate(() => localStorage.setItem("antcarts:story1", "{broken"));
  await loser.goto(base);
  await loser.click(".story-entry");
  assert.match(result.notices.at(-1), /left intact/);
  assert.equal(await loser.evaluate(() => localStorage.getItem("antcarts:story1")), "{broken");
  assert.deepEqual(result.errors, []);
  console.log("Concurrent opens settled once, stale URL returned to result, quota retry and corrupt save passed.");
} finally {
  await writeFile(folder + "/report.json", JSON.stringify(result, null, 2));
  await browser.close();
}
