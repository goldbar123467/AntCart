// Counts how often the average world pixel is shaded by opaque meshes, and
// which mesh does it. Exact and repeatable on any machine, unlike a timing:
// each fragment that passes the depth test adds 1/255 to the target's alpha.
// 1.00 would mean that nothing was painted and then covered up.
//   npm run build && npm run preview, then: node scripts/overdraw-qa.mjs tokyo roof
//   TOP=12 lists the meshes that waste most: shaded and still visible, in screens.
import { openRace } from "./pump.mjs";
const all = ["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt", "maki"];
const tracks = process.argv.length > 2 ? process.argv.slice(2) : all;
const at = (process.env.AT ?? "30,160,290,420,550,680,810").split(",").map(Number);
const top = Number(process.env.TOP ?? 0);

async function check(track) {
  const { browser, page } = await openRace({ track, viewport: { width: 640, height: 360 }, skipDraws: true, observe: true, preset: "high", seed: 1 });
  const { stops, meshes } = await page.evaluate(async (at) => {
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    const renderer = window.__three.filter((x) => x.renderBufferDirect).at(-1);
    const gl = renderer.getContext(), draw = renderer.renderBufferDirect;
    const names = ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"];
    const meshes = {};
    let field = "", before = 0, pixels = null;
    const alpha = (w, h) => {
      if (pixels?.length !== w * h * 4) pixels = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let sum = 0;
      for (let i = 3; i < pixels.length; i += 4) sum += pixels[i];
      return sum / (w * h);
    };
    renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const target = renderer.getRenderTarget();
      if (!field || !target?.depthTexture || material.isMeshDepthMaterial)
        return draw.call(this, camera, scene, geometry, material, object, group);
      // Three has set its own state by the time the draw call goes out. Step in
      // there and put blending back afterwards.
      const glass = material.transparent, drawn = names.map((n) => gl[n]);
      names.forEach((n, i) => {
        gl[n] = function (...a) {
          gl.enable(gl.BLEND);
          gl.blendColor(0, 0, 0, glass ? 0 : 1 / 255);
          gl.blendFuncSeparate(gl.ONE, gl.ZERO, gl.CONSTANT_ALPHA, gl.ONE);
          drawn[i].apply(gl, a);
          if (!glass) gl.disable(gl.BLEND);
        };
      });
      draw.call(this, camera, scene, geometry, material, object, group);
      for (const n of names) delete gl[n];
      if (glass) return;
      const sum = alpha(target.viewport.z, target.viewport.w);
      const size = geometry.boundingSphere ? ` r${geometry.boundingSphere.radius.toFixed(0)}` : "";
      const k = `${object.name || object.type + size} @${object.renderOrder.toFixed(0)}${material.isMeshLambertMaterial ? " lit" : ""}`;
      const row = (meshes[k] ??= { shaded: 0, seen: 0 });
      row[field] += sum - before;
      before = sum;
    };
    const pass = (which, clear) => {
      field = which;
      before = 0;
      // A plain background clears with an alpha of one.
      const color = gl.clearColor, wipe = gl.clear;
      gl.clearColor = (r, g, b) => color.call(gl, r, g, b, 0);
      gl.clear = (bits) => wipe.call(gl, clear ? bits : bits & gl.COLOR_BUFFER_BIT);
      renderer.state.buffers.color.reset();
      window.__pump(0);
      delete gl.clearColor;
      delete gl.clear;
      renderer.state.reset();
      field = "";
      return before;
    };
    key("keydown", "KeyW");
    const stops = [];
    for (let i = 0; i < 60 * 120 && stops.length < at.length; i++) {
      window.__pump(1000 / 60);
      const s = window.antcartsDebug();
      key(s.lateral > 0.7 ? "keydown" : "keyup", "KeyA");
      key(s.lateral < -0.7 ? "keydown" : "keyup", "KeyD");
      if (i % 200 === 0) await new Promise((r) => setTimeout(r));
      if (s.distance < at[stops.length]) continue;
      window.__rasterize = true;
      const shaded = pass("shaded", true);
      // The same frame over its own depth: only what is visible passes now.
      stops.push([shaded, pass("seen", false)]);
      window.__rasterize = false;
    }
    return { stops, meshes };
  }, at);
  await browser.close();
  const mean = (k) => stops.reduce((a, x) => a + x[k], 0) / stops.length;
  console.log(track.padEnd(6), "shaded", mean(0).toFixed(3), "visible", mean(1).toFixed(3), " by place", stops.map((x) => x[0].toFixed(2)).join(" "));
  const rows = Object.entries(meshes).map(([k, m]) => ({ k, shaded: m.shaded / stops.length, seen: m.seen / stops.length }));
  for (const r of rows.sort((a, b) => b.shaded - b.seen - a.shaded + a.seen).slice(0, top))
    console.log("   ", r.shaded.toFixed(3), r.seen.toFixed(3), r.k);
}
const queue = [...tracks];
await Promise.all([0, 1].map(async () => { while (queue.length) await check(queue.shift()); }));
