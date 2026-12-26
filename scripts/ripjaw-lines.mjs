import assert from "node:assert/strict";

// Replay the same touch gestures in solo trials and championship traffic.
export function ripjawLines({ p, go, snap, finger, report }) {
  async function carve(stick, lap, length) {
    const base = lap * length;
    let s;
    for (const start of [52, 131, 224, 300]) {
      s = await go(base + start);
      await stick.drag(s.lateral > 0 ? -41 : 41, 0, true);
      const held = await go(base + start + 29);
      await snap("ice-" + lap + "-carve-" + start);
      await stick.release();
      s = await go(base + start + 38);
      console.log("shave", lap + 1, start, held.drift.toFixed(3), s.shave.scoops, s.shave.launches);
      if (s.shave.scoops === 2) break;
    }
    assert.equal(s.shave.launches, lap + 1);
    assert.ok(s.shave.wave.life > 0 && s.boostTimer > 1.4);
    if (lap === 2) assert.ok(s.finalKick && s.shave.wave.width > 7);
    await snap("ice-" + lap + "-wave");
    if (process.env.ICE_GP) {
      const after = await go(s.distance + 40);
      console.log("wave", lap + 1, after.shave.hits, after.shave.shattered);
      await snap("ice-" + lap + "-front");
    }
  }

  async function whiskers(f, lap, length) {
    const start = lap * length;
    let s = await go(start + f.start - 16);
    const a = s.sailRun.targets,
      trace = [],
      prefix = "loom-" + lap;
    let prev = s.lateral,
      clock = s.simTime,
      next = 0;
    const marks = [f.start - 11, a[0].d - 20, a[0].d - 7, a[1].d - 29, a[1].d - 8, a[1].d + 9];
    await finger("Start");
    while (s.routeMeters < f.start + (f.end - f.start) * 0.68) {
      const goal = s.routeMeters < a[0].d + 1 ? a[0].lane : s.routeMeters < a[1].d + 1 ? a[1].lane : 5;
      const dx = goal - s.lateral - (0.31 * (s.lateral - prev)) / Math.max(0.01, s.simTime - clock);
      const x = Math.abs(dx) < 0.33 ? 0 : Math.round(Math.sign(dx) * Math.min(49, 12 + 7.6 * Math.abs(dx)));
      const y = s.routeMeters < a[1].d + 1 ? -57 : 0;
      await finger("Move", x, y);
      if (s.routeMeters >= marks[next]) {
        if (next === 1 || next === 3)
          assert.equal(await p.locator(".pad-origin").getAttribute("data-pitch"), "lift");
        await snap(prefix + "-silk-" + next++);
      }
      trace.push([
        s.routeMeters,
        s.lateral,
        s.flight.lift,
        s.flight.pitch,
        s.rings,
        s.sailRun.hits,
        s.pad.pitch,
      ]);
      prev = s.lateral;
      clock = s.simTime;
      s = await go(s.distance + 1.2);
    }
    await finger("End");
    s = await go(start + f.end + 12);
    assert.equal(s.pad.pitch, 0);
    assert.equal(await p.locator(".pad-origin").isHidden(), true);
    await snap(prefix + "-bank");
    (report.silk ??= []).push({ lap, trace, run: s.sailRun, landing: s.lastLanding });
    console.log("sail", lap, s.sailRun.hits, s.sailRun.banks, s.lastLanding, s.sailRun.boost);
    assert.equal(s.sailRun.hits, 2);
    assert.equal(s.sailRun.banks, lap + 1);
    return go(start + f.end + 46);
  }

  async function jackpot(lap, length) {
    const start = lap * length;
    let s = await go(start + 25);
    const trace = [],
      prefix = "tilt-" + lap;
    let prev = s.lateral,
      clock = s.simTime,
      next = 0;
    const marks = [31, 73, 95, 101, 119, 172, 196, 223, 291, 318];
    await finger("Start");
    while (s.routeMeters < 328) {
      const row = s.pinball.rows[s.pinball.next];
      const goal = row ? (row.twin ? 1 : Math.sign(row.lane)) * 4.1 : 0;
      const dx = goal - s.lateral - (0.31 * (s.lateral - prev)) / Math.max(0.01, s.simTime - clock);
      const x = Math.abs(dx) < 0.2 ? 0 : Math.round(Math.sign(dx) * Math.min(48, 12 + 7.7 * Math.abs(dx)));
      await finger("Move", x, 0);
      if (s.routeMeters >= marks[next]) await snap(prefix + "-" + marks[next++]);
      trace.push([s.routeMeters, s.lateral, row?.lane, s.pinball.grazes, s.pinball.hits, s.pad.axis]);
      prev = s.lateral;
      clock = s.simTime;
      s = await go(s.distance + 1.3);
    }
    await finger("End");
    (report.tilt ??= []).push({ lap, trace, bank: s.pinball });
    console.log("graze", lap, s.pinball.grazes, s.pinball.hits, s.pinball.total, s.pinball.paid);
    assert.ok(s.pinball.grazes >= 2);
  }

  // The Trike carries more speed out of the pool than the Heavy. Aim at
  // the service lane, correcting for lateral momentum until the actual fork.
  async function cut(offset, fork, prefix) {
    let s = await go(offset + fork - 48);
    let prev = s.lateral, clock = s.simTime;
    await finger("Start");
    while (!s.shortcut && s.distance < offset + fork + 1) {
      const velocity = (s.lateral - prev) / Math.max(0.01, s.simTime - clock);
      const dx = -7.6 - s.lateral - velocity * 0.31;
      await finger("Move", Math.abs(dx) < 0.2 ? 0 : Math.sign(dx) * Math.min(68, 13 + Math.abs(dx) * 10));
      prev = s.lateral;
      clock = s.simTime;
      s = await go(s.distance + 1.5);
    }
    await finger("End");
    console.log(prefix, s.shortcut, s.lateral.toFixed(2), s.speedMps);
    s = await go(offset + fork + 38);
    await snap(prefix + "-cut");
    (report.cuts ??= []).push({ prefix, entered: s.shortcut, lane: s.lateral, speed: s.speedMps });
    assert.ok(s.shortcut);
  }

  async function tiltRoute(lap, length, fork) {
    const offset = lap * length,
      prefix = "tilt-" + lap;
    if (fork) await cut(offset, fork, prefix);
    else {
      let entry = await go(offset + 642);
      await finger("Start");
      await finger("Move", -64, 0);
      while (entry.lateral > -8.3 && entry.routeMeters < 672) entry = await go(entry.distance + 1.45);
      await finger("End");
    }
    let s = await go(offset + 731);
    await snap(prefix + "-drain");
    assert.ok(s.shortcut);
    await go(offset + 960);
    await finger("Start");
    await finger("Move", 0, -55);
    s = await go(offset + 1010);
    await finger("Move", 64, -46);
    while (s.lateral < 4.6 && s.routeMeters < 1039) s = await go(s.distance + 1.45);
    await finger("End");
    s = await go(offset + 1090);
    await snap(prefix + "-upper");
    console.log("Drain + deck", lap, s.rank, s.rings, s.onHighLine, s.lastLanding);
    (report.routes ??= []).push({
      lap,
      rank: s.rank,
      rings: s.rings,
      upper: s.onHighLine,
      landing: s.lastLanding,
    });
    assert.ok(s.onHighLine && s.lastLanding === "clean");
  }
  return { carve, whiskers, jackpot, tiltRoute, cut };
}
