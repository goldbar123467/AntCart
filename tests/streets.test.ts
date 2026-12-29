import { beforeAll, describe, expect, it, vi } from "vitest";
import { Vector3 } from "three";
import { stepArcadeKart, createArcadeKartState, wallBerth, wallBounce, wallSlide } from "../src/game/arcadeKart";
import { Battle } from "../src/game/simulation/battle";
import { gridLane, startOffset } from "../src/game/simulation/grandPrix";
import { Racecraft } from "../src/game/simulation/racecraft";
import { tune } from "../src/game/simulation/roster";

// Streets for a kart race between houses: 8 to 12 m wide, with a real side alley.
vi.mock("../src/render/courses/index.ts", async () => {
  const { streetLab } = await import("./helpers/streetLab");
  return { layouts: { tokyo: streetLab } };
});
type Deck = typeof import("../src/game/simulation/deck");
type Route = typeof import("../src/render/course");
let deck: Deck, route: Route, length: number;
beforeAll(async () => {
  route = await import("../src/render/course");
  deck = await import("../src/game/simulation/deck");
  length = route.routeLength();
});
const at = (d: number, lane = 0) => {
  const t = d / length,
    n = route.curve.getTangentAt(t);
  return route.curve.getPointAt(t).addScaledVector(new Vector3(-n.z, 0, n.x), lane).setY(deck.heightAt(t, lane));
};

describe("an alley in the wall of a street", () => {
  /** Drives on a fixed heading from a spot in the street, as the game does. */
  function drive(from: number, lane: number, turn: number | Vector3, metres: number, lap = 0) {
    const p = at(from, lane),
      t = route.curve.getTangentAt(from / length),
      heading = typeof turn === "number" ? Math.atan2(-t.x, -t.z) + turn : Math.atan2(p.x - turn.x, p.z - turn.z);
    let service = false,
      d = from;
    for (let i = 0; i < metres / 0.4; i++) {
      p.x -= Math.sin(heading) * 0.4;
      p.z -= Math.cos(heading) * 0.4;
      const n = deck.locate(p, d, service),
        rails = service ? deck.branchLimits(d) : deck.roadLimits(d, lap);
      d = n.progress * length;
      if (n.lateral > rails.min && n.lateral < rails.max) continue;
      const other = deck.throughMouth(p, d, p.y, service, lap);
      if (!other) return { service, d, wall: true };
      d = other.progress * length;
      service = !service;
    }
    return { service, d, wall: false };
  }
  it("is only taken by turning into it", () => {
    const { start, length: long } = deck.splits[0],
      inside = route.forks[0].point(14 / long);
    for (const lane of [-4, -2, 0, 2]) {
      expect(drive(start + 1, lane * 0.8, 0, 18)).toMatchObject({ service: false, wall: false });
      const from = at(start + 1, lane);
      expect(drive(start + 1, lane, inside, from.distanceTo(inside))).toMatchObject({ service: true, wall: false });
    }
  });
  it("has a house on its corner", () => {
    const { start, length: long } = deck.splits[0];
    expect(drive(start + 1, 4, route.forks[0].point(14 / long), 12)).toMatchObject({ wall: true });
  });
  it("is a wall for whoever misses it, and shut when it is shut", () => {
    const { start } = deck.splits[0];
    expect(drive(start - 34, 2, -0.5, 16)).toMatchObject({ service: false, wall: true });
    route.forks[0].laps = [2];
    (deck.splits[0] as { laps?: number[] }).laps = [2];
    const inside = route.forks[0].point(14 / deck.splits[0].length);
    expect(drive(start + 1, 1, inside, 12, 0)).toMatchObject({ service: false, wall: true });
    expect(drive(start + 1, 1, inside, 12, 1)).toMatchObject({ service: true });
    route.forks[0].laps = undefined;
    (deck.splits[0] as { laps?: number[] }).laps = undefined;
  });
  it("lets a kart back into the street before the houses begin", () => {
    // Along the alley's own way out, then left across the street.
    const { start, end, length: long } = deck.splits[0],
      scale = (end - start) / long;
    const pose = deck.servicePose(end - 4 * scale, 0, { position: new Vector3(), heading: 0, pitch: 0 });
    const p = pose.position,
      heading = pose.heading + 0.4;
    let service = true,
      d = end - 4 * scale;
    for (let i = 0; i < 30 && service; i++) {
      p.x -= Math.sin(heading) * 0.4;
      p.z -= Math.cos(heading) * 0.4;
      const n = deck.locate(p, d, true);
      d = n.progress * length;
      if (n.raw >= 1) service = false;
      else if (Math.abs(n.lateral) > deck.branchLimits(d).max) {
        expect(deck.throughMouth(p, d, p.y, true, 0)).not.toBeNull();
        service = false;
      }
    }
    expect(service).toBe(false);
  });
  it("slows rivals down for its bends", () => {
    const pace = deck.splits[0].pace!;
    expect(Math.min(...Array.from(pace))).toBeLessThan(20);
    expect(Math.max(...Array.from(pace))).toBeGreaterThan(24);
  });
});

describe("eight karts in a street", () => {
  function race(seed: number) {
    let dice = seed;
    const random = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
    const entries = Array.from({ length: 7 }, (_, i) => ({ driver: (i + seed) % 4, kart: i % 5 }));
    const specs = entries.map(tune);
    const battle = new Battle([95, ...specs.map((s) => s.mass)], length, () => {}, deck.splits);
    const craft = new Racecraft(
      entries, length,
      { paved: deck.pavedLimits, islands: route.islands, forks: deck.splits },
      deck.trackSamples, [],
    );
    const rivals = specs.map((s, i) => ({ speed: 0, baseSpeed: s.maxSpeed - 1.5 - (i % 3) * 0.6, surface: { mode: "road", boost: 0 }, offset: 0 }));
    const pack = battle.riders;
    pack.forEach((r, i) => {
      r.distance = i ? startOffset(i - 1) : -17;
      r.lane = i ? gridLane(i - 1) : 0;
    });
    let overlap = 0,
      outside = 0,
      stuck = 0,
      passes = 0,
      order = "";
    const dt = 1 / 60;
    let playerSpeed = 0,
      time = 0;
    while (pack.slice(1).some((r) => r.distance < 3 * length) && time < 240) {
      time += dt;
      // The player's kart is just another steady driver here.
      const g = craft.guide(pack[0].distance + 8);
      playerSpeed = Math.min(playerSpeed + 13.5 * dt, 27, (g?.pace ?? 40) * 0.9);
      pack[0].distance += playerSpeed * dt;
      pack[0].lane += Math.max(-4 * dt, Math.min(4 * dt, (g?.lane ?? 0) - pack[0].lane));
      battle.tick(dt);
      craft.tick(dt, pack, rivals, playerSpeed, 0, false);
      rivals.forEach((r, i) => {
        const me = pack[i + 1], c = craft.commands[i];
        if (me.finished) return;
        if (random() < 0.0004) battle.hit(i + 1, 0, 1);
        r.offset = (r.offset + me.push * dt) * Math.exp(-dt * 1.32);
        const goal = me.spin ? 4 : Math.min(c.limit, c.hold, c.cruise * Math.min(1, (time * specs[i].acceleration) / 23));
        r.speed += Math.max(-(me.spin ? 120 : goal >= Math.min(c.limit, c.hold) ? 60 : 18) * dt, Math.min((me.grace ? 27 : 40) * dt, goal - r.speed));
        me.distance = craft.advance(i, me.distance, r.speed * dt, r.offset);
        me.service = c.service;
        const { min, max } = me.service ? deck.branchLimits(me.distance) : deck.roadLimits(me.distance, 0);
        me.lane = Math.min(max, Math.max(min, c.lane + r.offset));
        if (c.lane < min - 0.05 || c.lane > max + 0.05) outside++;
        if (r.speed < 3 && time > 3 && !me.spin) stuck++;
        me.finished = me.distance >= 3 * length;
      });
      for (let a = 1; a < 8; a++)
        for (let b = 1; b < a; b++)
          if (pack[a].service === pack[b].service && !pack[a].finished && !pack[b].finished && !pack[a].spin && !pack[b].spin &&
              Math.abs(pack[a].distance - pack[b].distance) < 1.6 && Math.abs(pack[a].lane - pack[b].lane) < 1.1) overlap++;
      const now = pack.map((r, i) => [r.distance, i]).slice(1).sort((x, y) => y[0] - x[0]).map((x) => x[1]).join("");
      if (order && now !== order) passes++;
      order = now;
    }
    const cuts = craft.commands.reduce((sum, c) => sum + c.cuts, 0);
    return { time, overlap, outside, stuck, passes, cuts };
  }
  it("never pile up, never leave the street, pass each other and use the alley", () => {
    for (const seed of [3, 11, 58]) {
      const result = race(seed);
      expect(result.time).toBeLessThan(200);
      expect(result.stuck).toBe(0);
      expect(result.outside).toBe(0);
      // Frames in three laps. Somebody who was just hit is slow and may be
      // brushed on the way past. A pile-up takes seconds.
      expect(result.overlap).toBeLessThan(13);
      expect(result.passes).toBeGreaterThan(20);
      expect(result.cuts).toBeGreaterThan(2);
    }
  });
});

describe("what a wall costs", () => {
  /** Metres lost in five seconds to a wall met at this angle, by somebody who
   * steers away a quarter of a second later. */
  function lost(degrees: number, react = 0.25) {
    const dt = 1 / 60;
    let kart = createArcadeKartState({ speed: 28 }),
      into = (degrees * Math.PI) / 180,
      x = 0, y = 6, push = 0, since = -1, off = 1, slowest = 28;
    let vx = 28 * Math.cos(into), vy = -28 * Math.sin(into);
    for (let t = 0; t < 5; t += dt) {
      if (since >= 0) since += dt;
      const steer = since > react && into > 0.02 ? 1 : 0;
      const before = kart.heading;
      kart = stepArcadeKart(kart, {
        controls: { forward: true, backward: false, left: !!steer, right: false, steerAxis: steer },
        speedLimit: 28 - 3.4 * kart.steer ** 2, boostTimer: 0, finished: false, deltaSeconds: dt,
      });
      into -= kart.heading - before;
      const follow = 1 - Math.exp(-22 * dt);
      vx += (kart.speed * Math.cos(into) - vx) * follow;
      vy += (-kart.speed * Math.sin(into) - vy) * follow;
      push *= Math.exp(-4 * dt);
      x += vx * dt;
      y += (vy + push) * dt;
      off += dt;
      const angle = Math.max(0, into);
      if (y < wallBerth(angle)) {
        y = wallBerth(angle);
        if (vy >= 0) continue;
        since = Math.max(0, since);
        if (off > 0.25) push += wallBounce(kart.speed * Math.sin(angle));
        kart.speed = wallSlide(kart.speed, angle, off > 0.25, dt);
        vx = Math.max(vx, Math.min(kart.speed, 8));
        vy = off = 0;
      }
      slowest = Math.min(slowest, kart.speed);
    }
    return { seconds: (140 - x) / 28, slowest };
  }
  it("is nothing for a brush, a moment for a glance and two seconds for a crash", () => {
    expect(lost(5).seconds).toBeLessThan(0.05);
    expect(lost(15).seconds).toBeLessThan(0.1);
    expect(lost(20).seconds).toBeGreaterThan(0.08);
    expect(lost(30).seconds).toBeGreaterThan(0.3);
    expect(lost(30).seconds).toBeLessThan(0.6);
    expect(lost(85).seconds).toBeGreaterThan(1.2);
    expect(lost(85, 1).seconds).toBeLessThan(2.4);
    for (const angle of [10, 30, 60, 85]) expect(lost(angle, 1).slowest).toBeGreaterThanOrEqual(7.9);
  });
});
