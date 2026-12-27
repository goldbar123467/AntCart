import { describe, expect, it } from "vitest";
import * as T from "three";
import { Smoothing, tick } from "../src/render/smoothing";

describe("Drawing between simulation steps", () => {
  const drive = (hz: number, seconds = 2) => {
    const kart = new T.Object3D(),
      camera = new T.PerspectiveCamera(60, 1);
    const view = new Smoothing([kart], camera);
    const seen: number[] = [];
    let bank = 0;
    for (let i = 0; i < hz * seconds; i++) {
      bank += 1 / hz;
      while (bank + 1e-8 >= tick) {
        bank -= tick;
        kart.position.x += 28 * tick;
        view.capture();
      }
      view.show(bank / tick);
      seen.push(kart.position.x);
      view.restore();
    }
    return { seen, kart };
  };
  it.each([60, 75, 144, 165, 240])("advances evenly on every picture at %i Hz", (hz) => {
    const { seen } = drive(hz);
    const steps = seen.slice(4).map((x, i) => x - seen[i + 3]);
    for (const s of steps) expect(s).toBeCloseTo(28 / hz, 6);
  });
  it("never leaves a blended pose behind for the physics", () => {
    const { kart } = drive(144, 1);
    const whole = kart.position.x / (28 * tick);
    expect(whole).toBeCloseTo(Math.round(whole), 6);
  });
  it("cuts across a restart instead of sweeping through the scenery", () => {
    const kart = new T.Object3D(),
      view = new Smoothing([kart], new T.PerspectiveCamera());
    kart.position.x = 400;
    view.capture();
    view.show(0.5);
    expect(kart.position.x).toBe(400);
  });
  it("blends attitude and field of view with the position", () => {
    const kart = new T.Object3D(),
      camera = new T.PerspectiveCamera(60, 1);
    const view = new Smoothing([kart], camera);
    kart.rotation.set(0, 0.2, 0);
    camera.fov = 70;
    view.capture();
    view.show(0.5);
    expect(kart.rotation.y).toBeCloseTo(0.1);
    expect(camera.fov).toBe(65);
    view.restore();
    expect(camera.fov).toBe(70);
  });
});
