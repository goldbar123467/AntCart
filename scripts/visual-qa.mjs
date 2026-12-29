import { installAutopilot } from "./autopilot.mjs";
import { joystick } from "./joystick.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const projectRoot = resolve(import.meta.dirname, "..");
const outputDir = resolve(projectRoot, "test-results");
const targetUrl = process.env.ANTCARTS_URL ?? "http://127.0.0.1:5174/";
const stamp = new Date().toISOString().replace(/[:.]/g, "-");

async function importPlaywright() {
  try {
    return await import("playwright");
  } catch (error) {
    console.error("Playwright is required for visual QA. Install it with `npm install -D playwright`.");
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

async function assertServerReachable() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(targetUrl, {
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error(`Could not reach AntCarts at ${targetUrl}. Start the dev server with \`npm run dev\`.`);
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  } finally {
    clearTimeout(timeout);
  }
}

async function captureScreenshot(page, screenshots, label) {
  const path = resolve(outputDir, `visual-qa-${stamp}-${label}.jpg`);
  await page.screenshot({ path, fullPage: false, type: "jpeg", quality: 78 });
  screenshots.push(path);
}

async function readPageState(page) {
  return page.evaluate(() => {
    const debug = window.antcartsDebug?.() ?? null;
    const gaugeText =
      document.querySelector(".speed-gauge")?.textContent?.replace(/\s+/g, " ").trim() ?? null;
    const canvasRect = document.querySelector("canvas")?.getBoundingClientRect();
    const activeScreens = [...document.querySelectorAll(".ac-screen.is-active")]
      .map((node) => [...node.classList].filter((name) => name !== "ac-screen" && name !== "is-active"))
      .flat();
    const hasTrackListButton = document.querySelector(".ac-start [data-action='tracks']") !== null;

    return {
      debug,
      gaugeText,
      activeScreens,
      hasTrackListButton,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio,
      },
      canvas: canvasRect
        ? {
            x: Math.round(canvasRect.x),
            y: Math.round(canvasRect.y),
            width: Math.round(canvasRect.width),
            height: Math.round(canvasRect.height),
          }
        : null,
    };
  });
}

async function holdKeys(page, keys, durationMs) {
  await page.evaluate((codes) => {
    const keyForCode = (code) => {
      if (code === "KeyW") return "w";
      if (code === "KeyA") return "a";
      if (code === "KeyS") return "s";
      if (code === "KeyD") return "d";
      return code;
    };

    for (const code of codes) {
      const event = new KeyboardEvent("keydown", {
        bubbles: true,
        key: keyForCode(code),
      });
      Object.defineProperty(event, "code", { value: code });
      window.dispatchEvent(event);
    }
  }, keys);

  await page.waitForTimeout(durationMs);

  await page.evaluate((codes) => {
    const keyForCode = (code) => {
      if (code === "KeyW") return "w";
      if (code === "KeyA") return "a";
      if (code === "KeyS") return "s";
      if (code === "KeyD") return "d";
      return code;
    };

    for (const code of [...codes].reverse()) {
      const event = new KeyboardEvent("keyup", {
        bubbles: true,
        key: keyForCode(code),
      });
      Object.defineProperty(event, "code", { value: code });
      window.dispatchEvent(event);
    }
  }, keys);
}

/** Drives properly for a while, then leans on one direction for the picture. */
async function driveThenTurn(page, ms, code) {
  await page.evaluate(
    ({ ms, code }) =>
      new Promise((done) => {
        const end = performance.now() + ms;
        const tick = () => {
          if (performance.now() < end) {
            window.__drive();
            requestAnimationFrame(tick);
            return;
          }
          window.__release();
          for (const c of ["KeyW", code]) window.dispatchEvent(new KeyboardEvent("keydown", { code: c, bubbles: true }));
          setTimeout(done, 420);
        };
        tick();
      }),
    { ms, code },
  );
}
async function letGo(page) {
  await page.evaluate(() => {
    for (const code of ["KeyW", "KeyA", "KeyD"]) window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true }));
  });
}

async function focusGamePage(page) {
  await page.evaluate(() => {
    document.body.tabIndex = -1;
    document.body.focus();
  });
}

async function clickSelector(page, selector) {
  const clicked = await page.evaluate((targetSelector) => {
    const target = document.querySelector(targetSelector);
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    target.click();
    return true;
  }, selector);

  if (!clicked) {
    throw new Error(`Could not click ${selector}`);
  }
}

async function runScenario(browser, scenario) {
  console.log(`Visual QA: starting ${scenario.name}`);
  const scenarioUrl = new URL(targetUrl);
  scenarioUrl.searchParams.set("course", "rookie");

  scenarioUrl.searchParams.delete("start");
  const context = await browser.newContext({
    viewport: scenario.viewport,
    deviceScaleFactor: scenario.deviceScaleFactor ?? 1,
    isMobile: scenario.isMobile ?? false,
    hasTouch: scenario.hasTouch ?? false,
  });
  const page = await context.newPage();
  await page.addInitScript(installAutopilot);
  // Vite hot reload would otherwise silently replace a turn with the title screen.
  await page.routeWebSocket(/^wss?:\/\/(?:localhost|127\.0\.0\.1):\d+\/\?token=/, (socket) => {
    socket.onMessage(() => {});
    socket.send(JSON.stringify({ type: "connected" }));
  });
  const pageErrors = [];
  const consoleErrors = [];
  const screenshots = [];

  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (["error","warning"].includes(message.type())) {
      const text = message.text();
      // Notes from the software renderer about itself, not about the game.
      if (chromiumPath && /GPU stall due to ReadPixels|KHR_parallel_shader_compile/.test(text)) return;
      consoleErrors.push(text);
    }
  });

  await page.goto(scenarioUrl.toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForFunction(() => typeof window.antcartsDebug === "function", {
    timeout: 10000,
  });
  await page.waitForFunction(() => {
    const value = document.querySelector(".speed-gauge .speed-value");
    return value && value.textContent && value.getBoundingClientRect().width > 0;
  }, { timeout: 10000 });
  await focusGamePage(page);
  await page.waitForFunction(() => window.antcartsDebug?.().phase === "menu", { timeout: 10000 });
  await page.waitForTimeout(350);
  await captureScreenshot(page, screenshots, `${scenario.name}-landing`);
  const afterLanding = await readPageState(page);

  await clickSelector(page, ".ac-start [data-action='options']");
  await page.waitForFunction(() => window.antcartsDebug?.().phase === "paused", { timeout: 10000 });
  await captureScreenshot(page, screenshots, `${scenario.name}-options`);
  const afterOptions = await readPageState(page);

  await clickSelector(page, ".ac-pause [data-action='resume']");
  await page.waitForFunction(() => window.antcartsDebug?.().phase === "menu", { timeout: 10000 });

  await clickSelector(page, ".ac-start [data-action='start']");
  await page.waitForFunction(() => window.antcartsDebug?.().phase === "race", { timeout: 10000 });
  await page.waitForTimeout(350);
  const afterRaceStart = await readPageState(page);

  const stick = scenario.hasTouch ? await joystick(page) : null;
  if (stick) {
    await stick.drag(-41);
    await page.waitForTimeout(scenario.driveMs);
  } else await driveThenTurn(page, scenario.driveMs, "KeyA");
  await captureScreenshot(page, screenshots, `${scenario.name}-left-turn`);
  const afterLeftTurn = await readPageState(page);
  if (!stick) await letGo(page);

  if (stick) {
    await stick.release();
    await page.locator(".pit").tap();
  } else await page.keyboard.press("Escape");
  await page.waitForFunction(() => window.antcartsDebug?.().phase === "paused", { timeout: 10000 });
  await captureScreenshot(page, screenshots, `${scenario.name}-paused-race`);
  const afterPausedRace = await readPageState(page);

  await clickSelector(page, ".ac-pause [data-action='resume']");
  await page.waitForFunction(() => window.antcartsDebug?.().phase === "race", { timeout: 10000 });

  if (stick) {
    await stick.drag(46);
    await page.waitForTimeout(Math.round(scenario.driveMs * 0.75));
  } else await driveThenTurn(page, Math.round(scenario.driveMs * 0.75), "KeyD");
  await captureScreenshot(page, screenshots, `${scenario.name}-right-turn`);
  const afterRightTurn = await readPageState(page);
  if (!stick) await letGo(page);

  if (stick) {
    await stick.release();
    await page.waitForTimeout(Math.round(scenario.driveMs * 0.45));
  } else await holdKeys(page, ["KeyW"], Math.round(scenario.driveMs * 0.45));
  const afterRecovery = await readPageState(page);

  await context.close();
  console.log(`Visual QA: finished ${scenario.name}`);

  const maxSpeed = Math.max(
    afterLeftTurn.debug?.speedMps ?? 0,
    afterRightTurn.debug?.speedMps ?? 0,
    afterRecovery.debug?.speedMps ?? 0,
  );

  return {
    name: scenario.name,
    viewport: scenario.viewport,
    screenshots,
    states: {
      afterLanding,
      afterOptions,
      afterRaceStart,
      afterLeftTurn,
      afterPausedRace,
      afterRightTurn,
      afterRecovery,
    },
    maxSpeedMps: Number(maxSpeed.toFixed(3)),
    pageErrors,
    consoleErrors,
  };
}

function toMarkdown(report, reportPath) {
  const lines = [
    "# AntCarts Visual QA",
    "",
    `- URL: ${report.url}`,
    `- Started: ${report.startedAt}`,
    `- Report: ${reportPath}`,
    "",
  ];

  for (const scenario of report.scenarios) {
    lines.push(`## ${scenario.name}`);
    lines.push("");
    lines.push(`- Viewport: ${scenario.viewport.width}x${scenario.viewport.height}`);
    lines.push(`- Max speed: ${scenario.maxSpeedMps} m/s`);
    lines.push(`- Gauge: ${scenario.states.afterRecovery.gaugeText ?? "missing"}`);

    for (const screenshot of scenario.screenshots) {
      lines.push(`- Screenshot: ${screenshot}`);
    }

    if (scenario.pageErrors.length || scenario.consoleErrors.length) {
      lines.push(`- Page errors: ${scenario.pageErrors.join(" | ") || "none"}`);
      lines.push(`- Console errors: ${scenario.consoleErrors.join(" | ") || "none"}`);
    }

    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

await mkdir(outputDir, { recursive: true });
await assertServerReachable();

const { chromium } = await importPlaywright();
// ANTCARTS_CHROMIUM points at an installed browser on machines without a
// Playwright download or a graphics card. Drawing is then done in software.
const chromiumPath = process.env.ANTCARTS_CHROMIUM;
const browser = await chromium.launch({
  headless: true,
  executablePath: chromiumPath || undefined,
  args: chromiumPath
    ? ["--enable-unsafe-swiftshader"]
    : ["--enable-webgl", "--enable-gpu", "--use-angle=d3d11"],
});

const scenarios = [];

try {
  scenarios.push(
    await runScenario(browser, {
      name: "desktop",
      viewport: { width: 1365, height: 768 },
      driveMs: 12000,
    }),
  );
  scenarios.push(
    await runScenario(browser, {
      name: "mobile",
      viewport: { width: 844, height: 390 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      driveMs: 12000,
    }),
  );
} finally {
  await browser.close();
}

const report = {
  url: targetUrl,
  startedAt: new Date().toISOString(),
  scenarios,
};
const jsonPath = resolve(outputDir, `visual-qa-${stamp}.json`);
const mdPath = resolve(outputDir, `visual-qa-${stamp}.md`);
const latestJsonPath = resolve(outputDir, "visual-qa-latest.json");
const latestMdPath = resolve(outputDir, "visual-qa-latest.md");

await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
await writeFile(latestJsonPath, `${JSON.stringify(report, null, 2)}\n`);
await writeFile(mdPath, toMarkdown(report, jsonPath));
await writeFile(latestMdPath, toMarkdown(report, jsonPath));

const failures = [];

for (const scenario of scenarios) {
  if (scenario.maxSpeedMps < 4) {
    failures.push(`${scenario.name}: drive did not move the kart enough`);
  }

  if (scenario.states.afterLanding.debug?.phase !== "menu") {
    failures.push(`${scenario.name}: landing did not start in menu phase`);
  }

  if (scenario.states.afterLanding.hasTrackListButton) {
    failures.push(`${scenario.name}: removed track-list button is still visible`);
  }

  if (scenario.states.afterOptions.debug?.phase !== "paused") {
    failures.push(`${scenario.name}: options screen did not enter paused phase`);
  }

  if (scenario.states.afterRaceStart.debug?.phase !== "race") {
    failures.push(`${scenario.name}: Start Race did not enter race phase`);
  }

  if (scenario.states.afterPausedRace.debug?.phase !== "paused") {
    failures.push(`${scenario.name}: pause did not stop the race`);
  }

  const left = scenario.states.afterLeftTurn.debug;
  const right = scenario.states.afterRightTurn.debug;
  if (left?.phase !== "race" || right?.phase !== "race" || right.distance <= left.distance) {
    failures.push(`${scenario.name}: lost forward motion during the steering test`);
  }
  if (scenario.name === "mobile" && !(left?.pad.axis > 0.2 && right?.pad.axis < -0.2)) {
    failures.push("mobile: the joystick did not steer in both directions");
  }

  if (scenario.pageErrors.length > 0) {
    failures.push(`${scenario.name}: page errors: ${scenario.pageErrors.join(" | ")}`);
  }

  if (scenario.consoleErrors.length > 0) {
    failures.push(`${scenario.name}: console errors: ${scenario.consoleErrors.join(" | ")}`);
  }

  for (const state of Object.values(scenario.states)) {
    if (!state.debug) {
      failures.push(`${scenario.name}: missing window.antcartsDebug state`);
    }

    if (!state.gaugeText?.includes("MPH")) {
      failures.push(`${scenario.name}: MPH gauge text missing`);
    }

    if (!state.canvas || state.canvas.width < scenario.viewport.width * 0.95) {
      failures.push(`${scenario.name}: WebGL canvas does not fill the viewport`);
    }
  }
}

console.log(`Visual QA report: ${jsonPath}`);
for (const scenario of scenarios) {
  for (const screenshot of scenario.screenshots) {
    console.log(`Screenshot: ${screenshot}`);
  }
}

if (failures.length > 0) {
  console.error("Visual QA failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}
