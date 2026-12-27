// Counts per-frame GPU traffic, frame-to-frame motion and JavaScript cost over
// an exact simulated refresh rate. SwiftShader timings say nothing about a real
// GPU, so this reports work submitted and main-thread CPU, never "FPS".
//   TRACK=tokyo HZ=144 DURATION=12 node scripts/perf-qa.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { openRace } from "./pump.mjs";

const track = process.env.TRACK ?? "tokyo";
const hz = Number(process.env.HZ ?? 144);
const seconds = Number(process.env.DURATION ?? 12);
const label = process.env.LABEL ?? "current";
const { browser, page, errors } = await openRace({ track, viewport: { width: 320, height: 180 }, skipDraws: true, observe: true });
try {
  await page.keyboard.down("w");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
  // Skip the countdown before measuring.
  await page.evaluate((ms) => { for (let i = 0; i < 2600 / ms; i++) window.__pump(ms); }, 1000 / hz);
  await cdp.send("Profiler.start");
  const report = await page.evaluate(async ({ hz, seconds }) => {
    const ms = 1000 / hz;
    const frames = [];
    // A settled frame asks three for no shader: every look-up here means a
    // material that changes, or is drawn two ways, on each frame.
    const renderer = window.__three.filter((x) => x.renderBufferDirect).at(-1), draw = renderer.renderBufferDirect;
    let lookups = 0;
    const counted = new WeakSet(), lookedUp = new Map();
    renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      if (!counted.has(material)) {
        counted.add(material);
        const key = material.customProgramCacheKey;
        material.customProgramCacheKey = function () {
          lookups++;
          const name = `${this.name || this.type} #${this.color?.getHexString() ?? ""}`;
          lookedUp.set(name, (lookedUp.get(name) ?? 0) + 1);
          return key.call(this);
        };
      }
      draw.call(this, camera, scene, geometry, material, object, group);
    };
    const rel = [];
    let heap = performance.memory?.usedJSHeapSize ?? 0, garbage = 0;
    for (let i = 0; i < hz * seconds; i++) {
      window.__glReset();
      window.__pump(ms);
      const g = { ...window.__gl };
      const now = performance.memory?.usedJSHeapSize ?? 0;
      if (now > heap) garbage += now - heap;
      heap = now;
      const s = window.antcartsDebug();
      frames.push({ ...g, d: s.distance, speed: s.speedMps });
      const v = s.view;
      const kart = v ? v.kart : [s.position.x, s.height, s.position.z];
      const eye = v ? v.camera : s.camera;
      rel.push([eye[0] - kart[0], eye[1] - kart[1], eye[2] - kart[2], ...kart]);
      if (i % 40 === 0) await new Promise((r) => setTimeout(r));
    }
    const pct = (k, p) => { const a = frames.map((f) => f[k]).sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; };
    const mean = (k) => frames.reduce((n, f) => n + f[k], 0) / frames.length;
    // Judder: how unevenly the kart's drawn position advances. 0 is perfect.
    const steps = [], boom = [];
    for (let i = 2; i < rel.length; i++) {
      steps.push(Math.hypot(rel[i][3] - rel[i - 1][3], rel[i][5] - rel[i - 1][5]));
      boom.push(Math.abs(Math.hypot(rel[i][0], rel[i][2]) - Math.hypot(rel[i - 1][0], rel[i - 1][2])));
    }
    const avg = steps.reduce((a, b) => a + b, 0) / steps.length;
    const still = steps.filter((x) => x < avg * 0.05).length / steps.length;
    return {
      frames: frames.length,
      metres: frames.at(-1).d - frames[0].d,
      drawsMean: mean("draws"), drawsMax: pct("draws", 1),
      trisMean: Math.round(mean("tris")), trisMax: Math.round(pct("tris", 1)),
      indexKBMean: mean("indexBytes") / 1024, indexKBp99: pct("indexBytes", 0.99) / 1024, indexKBMax: pct("indexBytes", 1) / 1024,
      vertexKBMean: mean("vertexBytes") / 1024,
      uniformCallsMean: mean("uniformCalls"),
      shaderLookupsMean: lookups / frames.length,
      shaderLookups: [...lookedUp].sort((a, b) => b[1] - a[1]).slice(0, 5),
      lateTextureCalls: frames.reduce((n, f) => n + f.textures, 0),
      latePrograms: frames.reduce((n, f) => n + f.programs, 0),
      lateBuffers: frames.reduce((n, f) => n + f.firstUploads, 0),
      lateBufferKB: frames.reduce((n, f) => n + f.allocs, 0) / 1024,
      framesWithNoMotion: still,
      stepJitter: Math.sqrt(steps.reduce((a, b) => a + (b - avg) ** 2, 0) / steps.length) / avg,
      cameraKartJitterMm: (1000 * boom.reduce((a, b) => a + b, 0)) / boom.length,
      garbageKBPerFrame: garbage / 1024 / frames.length,
    };
  }, { hz, seconds });
  const { profile } = await cdp.send("Profiler.stop");
  const self = new Map();
  const dt = profile.timeDeltas;
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  profile.samples.forEach((id, i) => {
    const f = byId.get(id).callFrame;
    const key = `${f.functionName || "(anon)"} ${f.url.split("/").pop()}:${f.lineNumber + 1}:${f.columnNumber}`;
    self.set(key, (self.get(key) ?? 0) + dt[i]);
  });
  const top = [...self].filter(([k]) => !/^\((idle|program)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, Number(process.env.TOP ?? 25));
  const hot = top.map(([k, us]) => ({ fn: k, msPerFrame: +(us / 1000 / report.frames).toFixed(4) }));
  await mkdir("test-results", { recursive: true });
  await writeFile(`test-results/perf-${label}-${track}-${hz}.json`, JSON.stringify({ track, hz, seconds, report, hot, errors }, null, 2));
  for (const k in report) if (typeof report[k] === "number") report[k] = +report[k].toFixed(3);
  console.log(track, hz + "Hz", report);
  if (process.env.HOT) console.table(hot);
  if (errors.length) console.log("errors", errors.slice(0, 5));
} finally {
  await browser.close();
}
