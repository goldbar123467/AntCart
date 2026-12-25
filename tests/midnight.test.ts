import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { Vector3 } from "three";
import {
  bank,
  curve,
  width,
  routeLength,
  divisions,
  centerline,
  cutIn,
  cutOut,
  shortcutPoint,
  cutLength,
} from "../src/render/course";
import { locate, chooseDeck, heightAt } from "../src/game/simulation/deck";
import { gridLane, startOffset } from "../src/game/simulation/grandPrix";

const length = routeLength();
function glb(asset: string) {
  const b = readFileSync("public/assets/" + asset + ".glb");
  expect(b.toString("ascii", 0, 4)).toBe("glTF");
  expect(b.readUInt32LE(8)).toBe(b.length);
  const j = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
  expect(j.extensionsRequired).toContain("EXT_meshopt_compression");
  return j as {
    nodes: { name?: string; extras?: { channel: string } }[];
    materials: { name: string; doubleSided?: boolean }[];
  };
}
describe("Midnight Tokyo", () => {
  it("ships both decks, girder and rail channels, plus an independent collision surface", () => {
    const parts = glb("maps/tokyo").nodes.map((n) => n.extras?.channel);
    expect(parts).toEqual(
      expect.arrayContaining([
        "Girders",
        "Rose",
        "Cyan",
        "Sodium",
        "Concrete",
        "Edge",
        "Collision",
        "Asphalt",
        "Service",
      ]),
    );
  });
  it("ships backface-culled hulls for the foreground and rigged vehicle", () => {
    const alley = glb("props/alley"),
      kart = glb("karts/roadster");
    for (const g of [alley, kart]) {
      const ink = g.materials.find((m) => m.name === "Outline");
      expect(ink).toBeDefined();
      expect(ink?.doubleSided).not.toBe(true);
    }
    expect(alley.nodes.map((x) => x.name)).toEqual(
      expect.arrayContaining(["Express", "Tank", "MilkCrate", "Shutter", "Vendor", "Sodium"]),
    );
    expect(kart.nodes.map((x) => x.name)).toEqual(
      expect.arrayContaining(["Roadster", "Pilot", "FeelerL", "Steering", "FrontL", "RearR"]),
    );
  });
  it("leaves room to pass a kart between any pair on the front row", () => {
    expect(width).toBe(24);
    for (let i = 0; i < 4; i++) {
      expect(Math.abs(gridLane(i)) + 1.864 / 2).toBeLessThan(width / 2);
      expect(startOffset(i)).toBe(startOffset(0));
      if (i) expect(gridLane(i) - gridLane(i - 1)).toBeGreaterThan(1.864 * 2);
    }
  });
  it("keeps baked waypoint positions, banking and live deck heights aligned", () => {
    const data = JSON.parse(readFileSync("public/assets/maps/tokyo.json", "utf8"));
    expect(data.length).toBeCloseTo(length, 4);
    expect(data.width).toBe(width);
    expect(data.main.length).toBe(divisions);
    centerline().forEach((p, i) => {
      const q = data.main[i];
      expect(p.distanceTo(new Vector3(q.x, q.y, q.z))).toBeLessThan(0.00001);
      expect(q.bank).toBeCloseTo(bank(i / divisions), 5);
    });
    expect(
      (Math.max(...data.main.map((q: { bank: number }) => Math.abs(q.bank))) * 180) / Math.PI,
    ).toBeCloseTo(22, 2);
  });
  it("retains the current deck across the same XZ position, in both directions", () => {
    for (const delta of [-0.6, 0.6]) {
      const under = locate(new Vector3(), 93 + delta, false);
      const over = locate(new Vector3(), 0.481 * length + delta, false);
      expect(over.height - under.height).toBeCloseTo(15, 1);
      expect(over.progress - under.progress).toBeGreaterThan(0.39);
      expect(under.progress * length).toBeCloseTo(93, 0);
    }
  });
  it("takes the express only from the marked left lane", () => {
    for (const lane of [-8, 0, 7]) {
      const t = cutIn + 0.00024,
        v = curve.getTangentAt(t);
      const p = curve.getPointAt(t).addScaledVector(new Vector3(-v.z, 0, v.x), lane);
      const prev = cutIn * length - 0.2;
      expect(chooseDeck(prev, locate(p, prev, false), false)).toBe(lane < 0);
    }
  });
  it("keeps both merge points level and remaps express progress monotonically", () => {
    expect(cutLength).toBeLessThan((cutOut - cutIn) * length);
    for (const [u, t] of [
      [0, cutIn],
      [1, cutOut],
    ]) {
      expect(shortcutPoint(u).y).toBeCloseTo(heightAt(t, -7.6) - 0.055, 4);
      expect(bank(t)).toBeCloseTo(0, 4);
    }
    let previous = cutIn * length;
    for (let i = 1; i <= 96; i++) {
      const sample = locate(shortcutPoint(i / 96), previous, true);
      expect(sample.progress * length).toBeGreaterThan(previous);
      previous = sample.progress * length;
    }
    expect(previous).toBeCloseTo(cutOut * length, 2);
  });
});
it("holds the fork through the angled mouth while letting a reversing driver back out", () => {
  const projection = locate(shortcutPoint(0), cutIn * routeLength(), true);
  const shoulder = { ...projection, raw: -0.55 / cutLength };
  expect(chooseDeck(cutIn * routeLength(), shoulder, true)).toBe(true);
  expect(chooseDeck(cutIn * routeLength(), shoulder, true, true)).toBe(false);
  expect(chooseDeck(cutIn * routeLength(), { ...shoulder, raw: 1 }, true)).toBe(false);
});
