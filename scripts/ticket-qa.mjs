import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.TICKETS_OUT ?? "test-results/pass11-pit/";
const base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const b = await chromium.launch({ args: ["--enable-webgl", "--enable-gpu", "--use-angle=d3d11"] });
await mkdir(dir, { recursive: true });
const results = [],
  errors = [];
try {
  for (const mobile of [true, false]) {
    const p = await b.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile ? { width: 800, height: 360 } : { width: 1440, height: 810 },
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, (ws) => {
      ws.onMessage(() => {});
      ws.send(JSON.stringify({ type: "connected" }));
    });
    await p.goto(base);
    await p.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"));
    await p.evaluate(() => document.fonts.ready);
    const action = mobile ? "tap" : "click";
    if (mobile) {
      await p.locator("[data-action=circuit]").first().tap();
    } else {
      await p.keyboard.press("Home");
      assert.equal(await p.evaluate(() => document.activeElement.dataset.action), "story");
      await p.keyboard.press("ArrowDown");
      assert.equal(await p.evaluate(() => document.activeElement.dataset.action), "start");
      await p.keyboard.press("ArrowDown");
      assert.equal(await p.evaluate(() => document.activeElement.dataset.action), "circuit");
      await p.keyboard.press("Enter");
      await p.locator(".hangar.is-active").waitFor();
    }
    const tracks = await p
      .locator(".g-routes [data-track]")
      .evaluateAll((nodes) => nodes.map((b) => b.dataset.track));
    assert.ok(tracks.length >= 9, "Missing a circuit");
    const destination = tracks.at(-1);
    const last = p.locator(".g-routes [data-track]").last();
    const course = await last.locator("strong").textContent();
    // Verify the packaged artwork too. A successful GET with an octet-stream
    // MIME type can leave an SVG-backed ticket blank in the offline game.
    await p.locator(".g-routes [data-track]").evaluateAll((cards) =>
      Promise.all(
        cards.map(async (card) => {
          const art = card.style.getPropertyValue("--photo").trim();
          const image = new Image();
          image.src = art.slice(4, -1).replace(/^["']|["']$/g, "");
          await image.decode();
          if (!image.naturalWidth) throw Error("Missing ticket " + card.dataset.track);
        }),
      ),
    );
    if (mobile) {
      const next = p.locator("[data-step='1']"),
        prev = p.locator("[data-step='-1']");
      const selected = () => p.locator(".g-routes [aria-pressed=true]").getAttribute("data-track");
      const row = await p.locator(".g-routes").boundingBox();
      const cdp = await p.context().newCDPSession(p);
      for (const [i, t] of [0, 0.1, 0.25, 0.4, 0.55, 0.7, 1].entries()) {
        const point = { x: row.x + (0.85 - 0.64 * t) * row.width, y: row.y + row.height / 2, id: 4 };
        await cdp.send("Input.dispatchTouchEvent", {
          type: i ? "touchMove" : "touchStart",
          touchPoints: [point],
        });
        await p.waitForTimeout(35);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await p.waitForTimeout(550);
      assert.notEqual(await selected(), tracks[0]);
      await p.locator("[data-track=" + tracks[0] + "]").tap();
      await prev.tap();
      assert.equal(await selected(), tracks.at(-1));
      await next.tap();
      assert.equal(await selected(), tracks[0]);
      for (const t of tracks.slice(1)) {
        await next.tap();
        assert.equal(await selected(), t);
      }
    } else {
      const first = p.locator(".g-routes [data-track]").first();
      const focus = () => p.evaluate(() => ({ ...document.activeElement.dataset }));
      await p.locator('[data-driver="0"]').focus();
      await p.keyboard.press("ArrowDown");
      assert.equal((await focus()).driver, "1");
      await p.keyboard.press("i");
      assert.equal((await focus()).pick, tracks[0]);
      await p.keyboard.press("ArrowDown");
      const columns = await p
        .locator(".route-book__sheets")
        .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
      assert.equal((await focus()).pick, tracks[columns]);
      await p.keyboard.press("ArrowRight");
      assert.equal((await focus()).pick, tracks[columns + 1]);
      await p.screenshot({ path: dir + "index-keyboard.jpg", quality: 95, scale: "css" });
      await p.keyboard.press("Enter");
      assert.equal((await focus()).track, tracks[columns + 1]);
      await p.keyboard.press("i");
      assert.equal((await focus()).pick, tracks[columns + 1]);
      await p.keyboard.press("Escape");
      await p.locator(".route-book").waitFor({ state: "hidden" });
      await p.keyboard.press("g");
      assert.equal(await p.locator(".route-book").getAttribute("data-view"), "goals");
      await p.keyboard.press("9");
      assert.equal(await p.locator(".g-routes [aria-pressed=true]").getAttribute("data-track"), tracks[8]);
      assert.ok("launch" in (await focus()));
      await first.focus();
      await p.keyboard.press("End");
      assert.equal(
        await p.locator(".g-routes [aria-pressed=true]").getAttribute("data-track"),
        tracks.at(-1),
      );
      await p.keyboard.press("Home");
      assert.equal(await p.locator(".g-routes [aria-pressed=true]").getAttribute("data-track"), tracks[0]);
    }
    const stamps = new Set();
    for (const key of tracks) {
      const btn = p.locator(".g-routes [data-track=" + key + "]");
      await btn[action]();
      assert.equal(await btn.getAttribute("aria-pressed"), "true");
      const livery = await p.locator(".g-ink strong").textContent();
      assert.ok(livery && !stamps.has(livery), "No distinct livery for " + key);
      stamps.add(livery);
    }
    await last[action]();
    const trial = p.locator(".hangar [data-trial]");
    const stamp = p.locator(".g-ink");
    assert.equal(await last.getAttribute("aria-pressed"), "true");
    await trial[action]();
    assert.equal(await stamp.isVisible(), false);
    const ribbon = p.locator(".g-thread");
    assert.equal(await ribbon.getAttribute("data-track-id"), destination);
    assert.equal(await ribbon.isVisible(), true);
    await p.waitForTimeout(140);
    await p.screenshot({
      path: dir + (mobile ? "trial-mobile" : "trial-desktop") + ".jpg",
      quality: 95,
      scale: "css",
    });
    assert.ok(
      (await p.locator(".g-tracks [data-launch]").getAttribute("aria-label")).includes(
        "Run solo · " + course,
      ),
    );
    await trial[action]();
    assert.equal(await stamp.isVisible(), true);
    assert.equal(await ribbon.isVisible(), false);
    for (const [width, height] of mobile
      ? [
          [800, 360],
          [568, 320],
          [844, 390],
          [1024, 768],
          [390, 844],
          [320, 568],
          [768, 1024],
          [1180, 820],
        ]
      : [
          [1920, 1080],
          [1440, 810],
          [980, 720],
        ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(260);
      const all = p.locator("[data-all-routes]");
      if (await all.isVisible()) {
        await all[action]();
        const grid = p.locator(".route-book");
        assert.equal(await grid.locator("button[data-pick]").count(), tracks.length);
        const inspect = () =>
          grid.evaluate((sheet) => {
            const issues = [];
            for (const btn of sheet.querySelectorAll("button")) {
              const name = btn.dataset.pick ?? "back";
              const t = btn.getBoundingClientRect();
              if (t.width < 47.95 || t.height < 47.95) issues.push("small " + name);
              if (Math.min(t.left, t.top, innerWidth - t.right, innerHeight - t.bottom) < 19.95)
                issues.push("edge " + name);
              if (!btn.contains(document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2)))
                issues.push("covered " + name);
              if (btn.scrollWidth > btn.clientWidth + 1 || btn.scrollHeight > btn.clientHeight + 1)
                issues.push("clip " + name);
              for (const el of btn.querySelectorAll(".route-book__scene, .route-book__prize")) {
                if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
                  issues.push("text " + name);
              }
            }
            return issues;
          });
        const issues = await inspect();
        console.log("index", width, issues);
        await p.screenshot({ path: dir + "index-" + width + ".jpg", quality: 95, scale: "css" });
        assert.deepEqual(issues, []);
        await grid.locator("button[data-view=goals]")[action]();
        assert.equal(await grid.getAttribute("data-view"), "goals");
        const goals = await inspect();
        console.log("goals", width, goals);
        await p.screenshot({ path: dir + "goals-" + width + ".jpg", quality: 95, scale: "css" });
        assert.deepEqual(goals, []);
        assert.equal(
          await grid
            .locator(".route-book__prize span")
            .evaluateAll((nodes) => new Set(nodes.map((n) => n.textContent)).size),
          tracks.length,
        );
        await grid.locator("[data-pick]").first()[action]();
        assert.equal(await trial.getAttribute("aria-pressed"), "false");
        assert.equal(await p.locator(".g-routes [aria-pressed=true]").getAttribute("data-track"), tracks[0]);
        await all[action]();
        await grid.locator("[data-pick]").last()[action]();
        assert.equal(await grid.isVisible(), false);
        await p.waitForTimeout(110);
      }
      const checks = await p.evaluate((id) => {
        const row = document.querySelector(".g-routes"),
          r = row.getBoundingClientRect();
        const issues = [];
        const pager = document.querySelector(".g-tracks.paged");
        const reward = document.querySelector(".g-ink");
        const active = document.querySelector(".g-routes [aria-pressed=true]");
        if (active.dataset.track !== id) issues.push("selection lost after rotation");
        if (
          reward.offsetWidth &&
          reward.getBoundingClientRect().bottom >
            document.querySelector(".hangar footer").getBoundingClientRect().top + 1
        )
          issues.push("reward clipping");
        if (!pager && row.scrollWidth > row.clientWidth + 1) issues.push("missing pagination");
        for (const el of document.querySelectorAll(".g-tracks button")) {
          if (!el.offsetWidth && !pager && (el.dataset.step || "allRoutes" in el.dataset)) continue;
          const t = el.getBoundingClientRect(),
            label = el.querySelector("strong"),
            name = el.dataset.track ?? "launch";
          if (el.dataset.track && (t.right <= r.left + 10 || t.left >= r.right - 10)) {
            if (el.getAttribute("aria-pressed") === "true") issues.push("selected offscreen");
            continue;
          }
          if (Math.min(t.left, t.top, innerWidth - t.right, innerHeight - t.bottom) < 19.95)
            issues.push("edge " + name);
          if (t.width < 47.95 || t.height < 47.95) issues.push("size " + name);
          if (!el.contains(document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2)))
            issues.push("cover " + name);
          if (el.scrollWidth > el.clientWidth + 1 || (label && label.scrollWidth > label.clientWidth + 1))
            issues.push("text " + name);
        }
        return {
          issues,
          w: r.width,
          extra: row.scrollWidth - row.clientWidth,
          carousel: !!pager,
          h: row.scrollHeight - row.clientHeight,
        };
      }, destination);
      results.push({ width, height, track: destination, ...checks });
      console.log(width, height, checks);
      await p.screenshot({ path: dir + "ticket-" + width + ".jpg", quality: 95, scale: "css" });
    }
    if (mobile) {
      await p.setViewportSize({ width: 844, height: 390 });
      await p.waitForTimeout(260);
      await p.locator("[data-launch]").tap();
      await p.waitForURL((u) => u.searchParams.get("track") === destination);
      await p.waitForSelector("body[data-phase=race]");
      await p.waitForFunction(() => window.antcartsDebug().distance > 7);
      await p.screenshot({ path: dir + "ticket-race.jpg", quality: 95, scale: "css" });
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
  assert.ok(results.every((c) => !c.issues.length));
} finally {
  await b.close();
  await writeFile(dir + "ticket.json", JSON.stringify({ results, errors }, null, 2));
}
