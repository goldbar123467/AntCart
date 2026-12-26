// Run against the Vite dev server. Test the shipped rigs and GLBs without
// mutating any campaign saves. All geometry measurements are in metres.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const folder = "test-results/story-art";
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-webgl", "--enable-gpu"] });
try {
  const errors = [];
  const p = await browser.newPage({ viewport: { width: 536, height: 320 }, reducedMotion: "reduce" });
  p.on("pageerror", e => errors.push(e.message));
  p.on("console", m => {
    if (m.type() === "error" || /preview unavailable/.test(m.text())) errors.push(m.text());
  });
  await p.route("**/story-art.html", route => route.fulfill({
    contentType: "text/html", body: `<style>body{margin:0;background:#362857}
      #inset{height:100vh;width:100vw}</style><div id="inset"></div>`,
  }));
  await p.goto(new URL("story-art.html", process.env.ANTCARTS_URL ?? "http://127.0.0.1:5190/").href);
  const bounds = await p.evaluate(async () => {
    const gearPath = "/src/render/storyGear.ts";
    const three = (await (await fetch(gearPath)).text()).match(/from "([^"]*\/three\.js[^"]*)"/)[1];
    const T = await import(three);
    const { loadStoryModels, buildStoryGear } = await import(gearPath);
    const { loadKit, createRacer, disposeRacer } = await import("/src/render/karts.ts");
    const { attachFlightRig, animateFlightRig } = await import("/src/render/flightRig.ts");
    const { mountStoryPreview } = await import("/src/render/storyPreview.ts");
    const renderer = new T.WebGLRenderer();
    const [kit, source] = await Promise.all([loadKit(renderer, true), loadStoryModels()]);
    const reports = [];
    for (let kart = 0; kart < 5; kart++) {
      const max = buildStoryGear(source, { kart, motor: 2, spring: 2, patch: 2, champion: true });
      const envelope = new T.Box3().setFromObject(max, true);
      const gearBoxes = [];
      const points = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
      const { index, attributes } = max.geometry;
      for (let j = 0; j < index.count; j += 3) {
        for (let k = 0; k < 3; k++) points[k].fromBufferAttribute(attributes.position, index.getX(j + k));
        gearBoxes.push(new T.Box3().setFromPoints(points));
      }
      function gap(a, b) {
        return Math.max(a.min.y - b.max.y, a.min.z - b.max.z, a.min.x - b.max.x,
          b.min.x - a.max.x, b.min.z - a.max.z, b.min.y - a.max.y);
      }
      const racer = createRacer(kit, undefined, 0, kart);
      const rig = attachFlightRig(racer, kit, kart);
      let minGap = Infinity;
      for (let frame = 0; frame <= 180; frame++) {
        animateFlightRig(racer, { wing: Math.max(0.00001, frame / 180), prop: 0, pitch: 0, bank: 0 }, 1/60, 25);
        for (const wing of rig.wings) {
          // The forked Staple Jaw foil wraps around the body. Test each
          // triangle's box against the entire pod envelope, including ink.
          wing.inner.updateMatrixWorld(true);
          wing.inner.traverse(n => {
            if (!n.isMesh) return;
            const { index, attributes } = n.geometry;
            const points = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
            const bounds = new T.Box3();
            for (let j = 0; j < index.count; j += 3) {
              for (let k = 0; k < 3; k++) {
                points[k].fromBufferAttribute(attributes.position, index.getX(j + k)).applyMatrix4(n.matrixWorld);
              }
              bounds.setFromPoints(points);
              let space = gap(bounds, envelope);
              if (space < 0.025 && space < minGap) {
                space = Infinity;
                for (const box of gearBoxes) {
                  space = Math.min(space, gap(bounds, box));
                }
              }
              minGap = Math.min(minGap, space);
            }
          });
        }
      }
      reports.push({ kart, minGap, low: envelope.min.toArray(), high: envelope.max.toArray(),
        gearTriangles: max.geometry.index.count / 3 });
      max.geometry.dispose();
      max.material.dispose();
      disposeRacer(racer);
    }
    renderer.dispose();
    renderer.forceContextLoss();
    let dispose;
    window.draws = 0;
    for (const method of ["drawElements", "drawArrays"]) {
      const original = WebGL2RenderingContext.prototype[method];
      WebGL2RenderingContext.prototype[method] = function(...args) {
        window.draws++;
        return original.apply(this, args);
      };
    }
    window.show = (item, options = {}) => {
      dispose?.();
      window.start = performance.now();
      dispose = item && mountStoryPreview(document.querySelector("#inset"), item, { ...options, kit });
    };
    return reports;
  });
  const show = async (item, opts) => {
    await p.evaluate(([item, opts]) => window.show(item, opts), [item, opts]);
    await p.locator("#inset[data-ready=true]").waitFor({ timeout: 5000 });
  };
  const snap = async name => p.screenshot({ path: folder + "/" + name + ".png" });
  for (const [item, options, name] of [
    ["cassette", { progress: 7 }, "deck"],
    ["box", {}, "sealed"],
    ["box", { opened: true, color: 0xff1e57 }, "opened"],
    ["badge", { color: 0xffb011 }, "crown"],
    ["motor", { kart: 1, motor: 1 }, "motor"],
    ["patch", { kart: 3, driver: 2, paint: "kite-whine" }, "patch"],
    ["spring", { kart: 4, driver: 3, paint: "hive-roar" }, "spring"],
  ]) {
    await show(item, options);
    await snap(name);
  }
  const cdp = await p.context().newCDPSession(p);
  await p.evaluate(() => window.show(null));
  await p.waitForTimeout(220);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  const cycles = [];
  for (let kart = 0; kart < 5; kart++) {
    await show("kart", { kart, driver: kart % 4, champion: true, motor: 2, spring: 2, patch: 2 });
    const timing = await p.evaluate(async () => {
      const readyMs = performance.now() - window.start;
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      for (let i = 0; i < 5; i++) await frame();
      const deltas = [];
      let prev = await frame();
      window.draws = 0;
      for (let i = 0; i < 45; i++) {
        const now = await frame();
        deltas.push(now - prev);
        prev = now;
      }
      deltas.sort((a, b) => a - b);
      return { readyMs, renders: deltas.length, p95Ms: deltas[42], calls: window.draws / 45 };
    });
    await snap("chassis-" + kart);
    await p.mouse.move(90, 185);
    await p.mouse.down();
    await p.mouse.move(335, 185, { steps: 5 });
    await p.mouse.up();
    await snap("rear-" + kart);
    await p.evaluate(() => window.show(null));
    await p.waitForTimeout(220);
    await cdp.send("HeapProfiler.collectGarbage");
    const heap = await cdp.send("Runtime.getHeapUsage");
    cycles.push({ kart, ...timing, canvases: await p.locator("canvas").count(), heap });
  }
  await show("box", { opened: true });
  await p.waitForTimeout(900);
  await snap("reveal");
  const report = { browser: browser.version(), bounds, cycles, errors };
  console.log(JSON.stringify(report, null, 2));
  await writeFile(folder + "/report.json", JSON.stringify(report, null, 2));
  assert.equal(errors.length, 0);
  assert.ok(cycles.every(x => x.canvases === 0 && x.calls > 0 && x.calls <= 3));
  assert.ok(bounds.every(x => x.minGap >= 0.025 && x.low[1] > 0.1));
} finally {
  await browser.close();
}
