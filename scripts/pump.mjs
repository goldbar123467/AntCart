// Deterministic frame pump shared by the performance checks. The page's
// animation clock is replaced before any module runs, so a check can play the
// race at an exact refresh rate (60, 144, 240 Hz) regardless of how fast this
// machine can rasterize. Only relative and counted results are meaningful.
import { chromium } from "playwright";
import { installAutopilot } from "./autopilot.mjs";

export function installPump(options = {}) {
  let queue = [];
  let id = 0;
  let now = 1000;
  const real = window.requestAnimationFrame.bind(window);
  window.__manual = false;
  const pending = new Map();
  window.requestAnimationFrame = (fn) => {
    const n = ++id;
    if (window.__manual) queue.push([n, fn]);
    else pending.set(n, real((t) => { pending.delete(n); if (window.__manual) queue.push([n, fn]); else fn(t); }));
    return n;
  };
  const cancel = window.cancelAnimationFrame.bind(window);
  window.cancelAnimationFrame = (n) => {
    queue = queue.filter(([k]) => k !== n);
    if (pending.has(n)) cancel(pending.get(n));
  };
  window.__pump = (ms) => {
    if (!now || now < performance.now()) now = performance.now();
    now += ms;
    const run = queue;
    queue = [];
    for (const [, fn] of run) fn(now);
    return now;
  };
  // Count what actually crosses to the GPU.
  const gl = { draws: 0, tris: 0, indexBytes: 0, vertexBytes: 0, uniformCalls: 0, textures: 0, programs: 0, firstUploads: 0, allocs: 0 };
  window.__gl = gl;
  window.__glReset = () => { for (const k in gl) gl[k] = 0; };
  const P = WebGL2RenderingContext.prototype;
  // Counting runs can skip rasterization. Uploads, state and JS stay real.
  const wrap = (name, fn) => {
    const old = P[name];
    const skip = options.skipDraws && name.startsWith("draw");
    P[name] = function (...a) {
      fn(...a);
      if (!skip || !window.__manual || window.__rasterize) return old.apply(this, a);
    };
  };
  const size = (a) => {
    const [target, , data, , length] = a;
    const bytes = length ? length * data.BYTES_PER_ELEMENT : data.byteLength;
    if (target === 34963) gl.indexBytes += bytes; else gl.vertexBytes += bytes;
  };
  wrap("bufferSubData", (...a) => size(a));
  wrap("bufferData", (t, d) => { gl.firstUploads++; gl.allocs += typeof d === "number" ? d : d.byteLength; });
  wrap("drawElements", (m, n) => { gl.draws++; gl.tris += n / 3; });
  wrap("drawArrays", (m, o, n) => { gl.draws++; gl.tris += n / 3; });
  wrap("drawElementsInstanced", (m, n, t, o, c) => { gl.draws++; gl.tris += (n / 3) * c; });
  wrap("drawArraysInstanced", (m, o, n, c) => { gl.draws++; gl.tris += (n / 3) * c; });
  wrap("linkProgram", () => gl.programs++);
  for (const n of ["texImage2D", "texSubImage2D", "texStorage2D", "compressedTexSubImage2D", "generateMipmap"]) wrap(n, () => gl.textures++);
  for (const n of Object.getOwnPropertyNames(P)) if (/^uniform(Matrix)?[1-4]/.test(n)) wrap(n, () => gl.uniformCalls++);
}

export async function openRace({
  base = process.env.ANTCARTS_URL ?? "http://127.0.0.1:4174/",
  track = "tokyo", viewport = { width: 640, height: 360 }, params = "", preset = "high", dpr = 1,
  skipDraws = false, observe = false,
  // Items and rivals roll dice. The same seed gives two builds the same race.
  seed = 0,
  // Saves to start with, for example { "antcarts:rides": '{"razor":{...}}' }.
  storage = {},
} = {}) {
  const browser = await chromium.launch({ executablePath: process.env.ANTCARTS_CHROMIUM || undefined, args: ["--enable-unsafe-swiftshader", "--js-flags=--expose-gc", "--autoplay-policy=no-user-gesture-required"] });
  const page = await browser.newPage({ viewport, deviceScaleFactor: dpr });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (["warning", "error"].includes(m.type())) errors.push(m.text()); });
  await page.addInitScript(installPump, { skipDraws });
  await page.addInitScript(installAutopilot);
  // Three announces its scenes to this hook, which its developer tools use.
  if (observe) await page.addInitScript(() => {
    window.__three = [];
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener("observe", (e) => window.__three.push(e.detail));
  });
  await page.addInitScript((p) => { try { localStorage.setItem("antcarts:graphics", p); } catch { /* storage blocked */ } }, preset);
  await page.addInitScript((all) => { try { for (const k in all) localStorage.setItem(k, all[k]); } catch { /* storage blocked */ } }, storage);
  if (seed) await page.addInitScript((seed) => {
    let s = 0;
    window.__seed = () => { s = (seed * 7919) >>> 0; };
    window.__seed();
    Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }, seed);
  await page.goto(`${base}?track=${track}&start=1${params}`);
  await page.waitForFunction(() => window.antcartsDebug && !document.querySelector("#loading"), null, { timeout: 90000 });
  await page.evaluate(() => { window.__manual = true; });
  await page.waitForTimeout(120);
  if (seed) await page.evaluate(() => window.__seed());
  return { browser, page, errors };
}
