// Isolated 8-racer cost at the start line and in a passing pack.
// Requires the Vite development server (npm run dev).
import { chromium, webkit } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
const target = new URL("/kart-profile", process.env.ANTCARTS_URL || "http://127.0.0.1:5174/");
const dir = "test-results/pass03-karts";
const browserType = process.env.WEBKIT ? webkit : chromium;
const name = (process.argv[2] || "sample") + "-" + browserType.name();
const browser = await browserType.launch(
  browserType === webkit ? {} : { args: ["--enable-gpu", "--use-angle=d3d11"] },
);
try {
  await mkdir(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.route(target.toString(), (r) =>
    r.fulfill({ contentType: "text/html", body: '<!doctype html><body style="margin:0"></body>' }),
  );
  await page.goto(target.toString());
  await page.evaluate(async () => {
    const imports = (await (await fetch("/src/render/karts.ts")).text()).split('"');
    const T = await import(imports.find((p) => p.includes("/three.js")));
    const { createRacer, animateRacer, loadKit, setRacerTier } = await import("/src/render/karts.ts");
    const { animateFlightRig } = await import(imports.find((p) => p.includes("flightRig.ts")));
    const { gridDistance, startOffset, gridLane } = await import("/src/game/simulation/grandPrix.ts");
    const { grid } = await import("/src/game/simulation/roster.ts");
    const scene = new T.Scene(),
      renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true });
    const kit = await loadKit(renderer, true);
    document.body.appendChild(renderer.domElement);
    const cam = new T.PerspectiveCamera(68, 844 / 390, 0.1, 140);
    const sun = new T.DirectionalLight(0xffffff, 3.2);
    sun.position.set(-4, 6, 1);
    scene.add(sun);
    scene.background = new T.Color(0x4f649a);
    const paints = [0x32d774, 0xffc522, 0x297cff, 0xad4aff, 0x00e5ff, 0xff7821, 0xff54a1];
    const ai = grid({ driver: 0, kart: 0 }, () => 0.35).map(({ driver, kart }, i) =>
      createRacer(kit, paints[i], driver, kart),
    );
    const player = createRacer(kit);
    const active = [player, ...ai];
    scene.add(...active);
    const motion = { wing: 0, prop: 0, bank: 0.13, pitch: 0.07 };
    function animate() {
      for (const car of active) {
        animateFlightRig(car, motion, 1 / 60, 27);
        animateRacer(car, 1 / 60, 27, 0.28, 0, 0, false);
      }
    }
    window.test = (tier, mode) => {
      const pixelRatio = tier === "medium" ? 1.25 : 1;
      if (renderer.domElement.width !== Math.floor(844 * pixelRatio)) {
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(844, 390);
      }
      const start = mode === "start";
      motion.wing = +(mode === "air");
      motion.prop = +(mode === "water");
      ai.forEach((car, i) => {
        setRacerTier?.(car, tier);
        car.position.set(gridLane(i), 0, gridDistance - startOffset(i) + (start ? 0 : 3.9));
      });
      cam.position.set(0, start ? 4.23 : 3.5, start ? 7.1 : 6.5);
      cam.lookAt(0, 1, -7);
      animate();
      const t = performance.now();
      renderer.render(scene, cam);
      // CPU-side submit only. No GPU fence or readback inside the timers.
      const submitMs = performance.now() - t;
      const { calls, triangles } = renderer.info.render;
      const timings = [];
      for (let i = 0; i < 7; i++) {
        const now = performance.now();
        for (let j = 0; j < 800; j++) animate();
        timings.push(((performance.now() - now) * 1000) / 800);
      }
      const animationUs = timings.sort((a, b) => a - b)[3];
      renderer.render(scene, cam);
      const lods = ai.map((a) => a.getObjectByProperty("isLOD", true));
      return {
        tier,
        mode,
        calls,
        triangles,
        animationUs,
        submitMs,
        lods: lods.map((l) => l.getCurrentLevel()),
        playerTris: player.children[0].geometry.drawRange.count / 3,
      };
    };
  });
  const results = [];
  for (const tier of ["medium", "low"])
    for (const mode of ["start", "pass", "air", "water"]) {
      const row = await page.evaluate(([tier, mode]) => window.test(tier, mode), [tier, mode]);
      console.log(
        tier,
        mode,
        row.calls,
        row.triangles,
        row.animationUs.toFixed(2),
        row.submitMs.toFixed(2),
        row.lods.join(""),
      );
      results.push(row);
      // Sample the WebGL drawing buffer directly to keep the actual DPR.
      // Separate live scene screenshots validate browser compositing.
      const png = await page.evaluate(() => document.querySelector("canvas").toDataURL().split(",")[1]);
      await writeFile(dir + "/" + name + "-" + tier + "-" + mode + ".png", Buffer.from(png, "base64"));
    }
  await writeFile(dir + "/" + name + ".json", JSON.stringify({ results, errors }, null, 2));
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await browser.close();
}
