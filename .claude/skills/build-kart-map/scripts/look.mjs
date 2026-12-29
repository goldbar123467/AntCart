// Stands a chase camera anywhere on a circuit, on any lap, and takes pictures.
// Prints the draw calls and triangles of each view. Needs a running preview.
//   ANTCARTS_URL=http://127.0.0.1:4174/ node .claude/skills/build-kart-map/scripts/look.mjs tokyo 4 40@3 88:-6 fork0:0.3@2 top:50:124:120
//
// A view is one of these, and "@2" at the end picks the lap (1 if left out):
//   88              chase camera at that many metres from the start line
//   88:-6           the same, six metres left of the middle
//   fork0:0.3       on the first branch, three tenths of the way along
//   top:x:z:height  from above, without fog
// Pictures and a contact sheet land in test-results/look/. SIZE=390x844 looks
// through a phone.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { openRace } from "../../../../scripts/pump.mjs";
const root = resolve(import.meta.dirname, "../../../..");
const [track, ...views] = process.argv.slice(2);
if (!track || !views.length) throw new Error("Usage: look.mjs <track> <view> ...");
const out = resolve(root, "test-results/look");
mkdirSync(out, { recursive: true });
const [width, height] = (process.env.SIZE ?? "1120x630").split("x").map(Number);
const map = JSON.parse(readFileSync(resolve(root, `public/assets/maps/${track}.json`), "utf8"));

/** Point on a chain of samples, at a fraction between two of them. */
function along(list, i, closed) {
  const n = list.length,
    index = (k) => (closed ? ((k % n) + n) % n : Math.max(0, Math.min(k, n - 1)));
  const [p, q, f] = [list[index(Math.floor(i))], list[index(Math.floor(i) + 1)], i - Math.floor(i)];
  return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, z: p.z + (q.z - p.z) * f, bank: p.bank ?? 0 };
}
/** Same place as the game's own camera: 6 m back, 3.6 m up, looking 11 m ahead. */
function chase(list, i, step, closed, lane) {
  const back = along(list, i - 6 / step, closed),
    front = along(list, i + 11 / step, closed);
  const [dx, dz] = [front.x - back.x, front.z - back.z],
    n = Math.hypot(dx, dz) || 1;
  const at = (p, x, up) => [p.x - (dz / n) * x, p.y + Math.tan(p.bank) * x + up, p.z + (dx / n) * x];
  return { eye: at(back, lane, 3.6), aim: at(front, lane * 0.8, 1) };
}
function place(view) {
  const [spec, lap = "1"] = view.split("@");
  const [kind, ...rest] = spec.split(":"),
    n = rest.map(Number);
  if (kind === "top") return { lap: +lap, top: true, eye: [n[0], n[2] ?? 150, n[1] + (n[2] ?? 150) * 0.4], aim: [n[0], 0, n[1]] };
  if (kind.startsWith("fork")) {
    const f = map.forks[Number(kind.slice(4)) || 0];
    return { lap: +lap, ...chase(f.points, n[0] * 96, f.length / 96, false, n[1] ?? 0) };
  }
  const step = map.length / map.main.length;
  return { lap: +lap, ...chase(map.main, Number(kind) / step, step, true, n[0] ?? 0) };
}

const { browser, page, errors } = await openRace({ track, viewport: { width, height }, params: process.env.PARAMS ?? "", preset: process.env.PRESET ?? "high", skipDraws: true, observe: true });
await page.evaluate(() => {
  // Let the count run out and the street wake up. Nobody touches the throttle,
  // so the player waits on the grid while the rivals drive off.
  for (let i = 0; i < 700 && (window.antcartsDebug().countdown > 0 || window.antcartsDebug().simTime < 6); i++) window.__pump(1000 / 60);
  const scene = window.__three.filter((o) => o.isScene).sort((a, b) => b.children.length - a.children.length)[0],
    renderer = window.__three.filter((o) => o.isWebGLRenderer || o.renderBufferDirect).at(-1);
  let camera;
  const render = renderer.render;
  renderer.render = function (s, c) {
    if (s === scene && c.isPerspectiveCamera) camera = c;
    return render.call(this, s, c);
  };
  window.__pump(16);
  window.__pump(16);
  renderer.render = render;
  if (!camera) throw new Error("The race never drew a frame");
  window.__look = { scene, renderer, camera: camera.clone(), shots: [] };
});
for (const view of views) {
  const { calls, triangles, url } = await page.evaluate(
    async ({ view, eye, aim, lap, top }) => {
      const { scene, renderer, camera, shots } = window.__look;
      // The corridor probe sets the whole world to a lap. One metre is enough.
      await window.antcartsCorridor(lap, 0, 1);
      camera.clearViewOffset();
      camera.position.set(...eye);
      camera.fov = top ? 50 : camera.aspect < 0.91 ? 80 : 66;
      camera.lookAt(...aim);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      // Push the fog away instead of removing it: some shaders count on it.
      const { fog } = scene,
        range = fog && [fog.near, fog.far];
      if (top && fog) [fog.near, fog.far] = [1e4, 2e4];
      window.__rasterize = true;
      renderer.setRenderTarget(null);
      renderer.info.reset();
      renderer.render(scene, camera);
      const { calls, triangles } = renderer.info.render,
        url = renderer.domElement.toDataURL("image/jpeg", 0.88);
      window.__rasterize = false;
      if (range) [fog.near, fog.far] = range;
      shots.push({ view, url });
      return { calls, triangles, url };
    },
    { view, ...place(view) },
  );
  const file = resolve(out, `${track}-${view.replace(/[^\w@.-]/g, "_")}.jpg`);
  writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
  console.log(`${file}  ${calls} draws, ${triangles} triangles`);
}
if (views.length > 1) {
  const url = await page.evaluate(async () => {
    const decode = (url) => createImageBitmap(new Blob([Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0))], { type: "image/jpeg" }));
    const images = await Promise.all(window.__look.shots.map(({ url }) => decode(url)));
    const wide = images[0].width > images[0].height,
      cols = Math.min(images.length, wide ? 2 : 4),
      w = wide ? 800 : 400,
      h = Math.round((images[0].height * w) / images[0].width);
    const sheet = document.createElement("canvas");
    sheet.width = w * cols;
    sheet.height = h * Math.ceil(images.length / cols);
    const c = sheet.getContext("2d");
    images.forEach((image, i) => {
      const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
      c.drawImage(image, x, y, w, h);
      c.font = "bold 22px sans-serif";
      c.fillStyle = "#000b";
      c.fillRect(x, y, c.measureText(window.__look.shots[i].view).width + 20, 32);
      c.fillStyle = "#fff";
      c.fillText(window.__look.shots[i].view, x + 10, y + 23);
    });
    return sheet.toDataURL("image/jpeg", 0.88);
  });
  const file = resolve(out, `${track}-sheet.jpg`);
  writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
  console.log(file);
}
const real = errors.filter((e) => !/ReadPixels|KHR_parallel|GPU stall/.test(e));
if (real.length) console.log(real.slice(0, 5));
await browser.close();
