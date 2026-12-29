import * as T from "three";
import { describe, expect, it } from "vitest";
import { bowlLands, bowlThrown, breath, countSeconds } from "../src/game/startClock";
import { createBowl, type Ride } from "../src/render/tokyoBowl";

function setup() {
  const kart = new T.Group();
  kart.position.set(-110, 0, 0);
  kart.rotation.y = -Math.PI / 2;
  const bowl = createBowl(kart);
  const ride: Ride = { count: countSeconds + breath, kart, heading: kart.rotation.y, speed: 0, hit: 0 };
  let time = 0;
  const step = (dt = 1 / 60) => {
    ride.count -= dt;
    time += dt;
    kart.updateMatrixWorld(true);
    return bowl.frame(dt, time, ride);
  };
  const [, , sway] = bowl.root.children,
    flying = sway.children[1];
  return { kart, bowl, ride, step, sway, flying };
}

describe("the bowl of ramen", () => {
  it("leaves the cook's hand, lands once on the kart and stays there", () => {
    const { bowl, ride, step, flying, kart } = setup();
    const at = new T.Vector3();
    let landings = 0,
      closest = Infinity;
    while (ride.count > -3) {
      landings += Number(step().landed);
      expect(flying.visible).toBe(ride.count <= bowlThrown);
      if (!flying.visible) continue;
      bowl.root.updateMatrixWorld(true);
      const far = flying.getWorldPosition(at).distanceTo(kart.position);
      if (ride.count > bowlLands) {
        // Always on its way here, never back.
        expect(far).toBeLessThan(closest + 0.5);
        closest = Math.min(closest, far);
      } else expect(far).toBeLessThan(2.6);
    }
    expect(landings).toBe(1);
  });
  it("grows on the screen all the way to the kart", () => {
    const { ride, step, flying, bowl } = setup();
    const camera = new T.Vector3(-117, 3.4, 0),
      at = new T.Vector3();
    let shown = 0;
    while (ride.count > bowlLands + 0.02) {
      step();
      if (ride.count > bowlThrown) continue;
      bowl.root.updateMatrixWorld(true);
      const size = flying.scale.x / flying.getWorldPosition(at).distanceTo(camera);
      expect(size).toBeGreaterThan(0.04);
      shown = Math.max(shown, size);
    }
    expect(shown).toBeLessThan(0.3);
  });
  it("leans out of a bend, slops when something runs into it and settles again", () => {
    const { ride, step, sway, kart } = setup();
    while (ride.count > 0) step();
    ride.speed = 28;
    for (let i = 0; i < 90; i++) step();
    // A left bend, so its rim dips to the right.
    for (let i = 0; i < 60; i++) {
      ride.heading = kart.rotation.y += 1 / 60;
      expect(step().slop).toBe(0);
    }
    expect(sway.rotation.z).toBeLessThan(-0.1);
    ride.hit = 1;
    expect(step().slop).toBeGreaterThan(0.5);
    for (let i = 0; i < 400; i++) {
      ride.hit = Math.max(0, ride.hit - 0.04);
      expect(step().slop).toBe(0);
      expect(Math.abs(sway.rotation.z)).toBeLessThan(0.51);
    }
    expect(Math.abs(sway.rotation.z)).toBeLessThan(0.01);
  });
  it("slops on a hard landing, but not on a hill, whatever the display", () => {
    for (const rate of [30, 60, 144]) {
      const { ride, step, kart } = setup();
      while (ride.count > -1) step(1 / rate);
      for (let t = 0; t < 3; t += 1 / rate) {
        kart.position.y = 3 * Math.sin(t * 1.4);
        expect(step(1 / rate).slop).toBe(0);
      }
      const from = kart.position.y;
      for (let t = 0; t < 0.9; t += 1 / rate) {
        kart.position.y = from - 9 * t * t;
        step(1 / rate);
      }
      let slop = 0;
      for (let t = 0; t < 0.3; t += 1 / rate) slop = Math.max(slop, step(1 / rate).slop);
      expect(slop).toBeGreaterThan(0.3);
    }
  });
  it("starts over with the next race", () => {
    const { ride, step, flying, sway } = setup();
    while (ride.count > -5) step();
    ride.hit = 1;
    step();
    ride.count = countSeconds + breath;
    ride.hit = 0;
    step();
    expect(flying.visible).toBe(false);
    expect(sway.rotation.z).toBe(0);
  });
});
