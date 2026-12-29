import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";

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
  it("ships street, alleys, leap and dive, plus an independent collision surface", () => {
    const parts = glb("maps/tokyo").nodes.map((n) => n.extras?.channel);
    expect(parts).toEqual(
      expect.arrayContaining([
        "Girders",
        "Rose",
        "Cyan",
        "Concrete",
        "Verge",
        "KerbA",
        "Service",
        "ServiceB",
        "Launch",
        "Tiles",
        "Collision",
        "Asphalt",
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
});
