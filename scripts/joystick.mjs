import assert from "node:assert/strict";

// Continuous sweeps at the shared 844 x 390 championship / trial viewport.
export async function sweep(page) {
  const cdp = await page.context().newCDPSession(page);
  return (type, dx = 0, dy = 0) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: type === "End" ? [] : [{ x: 170 + dx, y: 247 + dy, id: 6 }],
    });
}

// Real touch contacts, including pointer capture, movement and release. Do
// not turn on the alternate split buttons or substitute desktop key events.
export async function joystick(page) {
  const cdp = await page.context().newCDPSession(page);
  const zone = await page.locator('[data-pad="stick"]').boundingBox();
  assert.ok(zone?.width > 135, "Default steering pad must be reachable");
  const origin = { x: zone.x + zone.width * 0.39, y: zone.y + zone.height * 0.58, id: 1 };
  const send = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type: "touch" + type, touchPoints });
  const state = () => page.evaluate(() => window.antcartsDebug().pad);
  return {
    async drag(dx, dy = 0, drift = false) {
      const point = { ...origin, x: origin.x + dx, y: origin.y + dy };
      await send("Start", origin);
      await send("Move", point);
      if (drift) {
        const rect = await page.locator('[data-pad="drift"]').boundingBox();
        assert.ok(rect && rect.width >= 48 && rect.height >= 48);
        await send("Start", point, { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id: 2 });
      }
      await page.waitForFunction(
        ([x, y, drift]) => {
          const pad = window.antcartsDebug().pad;
          return (
            (!x || pad.axis * Math.sign(-x) > 0.2) &&
            (!y || pad.pitch * Math.sign(y) > 0.2) &&
            pad.drifting === drift &&
            pad.touches === (drift ? 2 : 1)
          );
        },
        [dx, dy, drift],
        { timeout: 3000 },
      );
      return state();
    },
    async release() {
      await send("End");
      const pad = await state();
      assert.ok(!pad.axis && !pad.pitch && !pad.touches && !pad.drifting, "No held contacts after release");
    },
  };
}
