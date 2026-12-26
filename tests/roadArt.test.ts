import { afterEach, describe, expect, it, vi } from "vitest";
import type { trackId } from "../src/render/course";

// Watch the actual paint and animation implementations, not just the chunk
// entry points. A static dependency through a helper also breaks isolation.
const family = {
  tokyo: ["roads/night"],
  roof: ["roads/night"],
  metro: ["roads/night"],
  yuzu: ["yuzuWorks"],
  onsen: ["onsenPrint", "onsenWorks", "springFish"],
  press: ["pressInk"],
  ice: ["iceBurst", "icePrint"],
  loom: ["sailSnatch", "silkPrint"],
  tilt: ["poolPrint", "sharkBall"],
  maki: ["roads/maki"],
} satisfies Record<typeof trackId, string[]>;

const modules = new Set(Object.values(family).flat());

describe("road artwork loading", () => {
  afterEach(() => {
    for (const name of modules) vi.doUnmock("../src/render/" + name);
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  for (const id of Object.keys(family) as (typeof trackId)[]) {
    it("evaluates just the " + id + " family, once, and only when requested", async () => {
      vi.stubEnv("ANTCARTS_TRACK", id);
      const evaluated: string[] = [];
      for (const name of modules) {
        vi.doMock("../src/render/" + name, async (original) => {
          evaluated.push(name);
          return original();
        });
      }
      const { loadRoadArt } = await import("../src/render/underpass");
      expect(evaluated).toEqual([]);
      const [art, again] = await Promise.all([loadRoadArt(id), loadRoadArt(id)]);
      expect(evaluated.sort()).toEqual(family[id]);
      expect(art.launch).toBe(again.launch);
      expect(typeof art.pave).toBe("function");
      expect(Boolean(art.install)).toBe(!["roads/night", "roads/maki"].includes(family[id][0]));
      expect(Boolean(art.attachSpoils)).toBe(id === "loom");
      expect(Boolean(art.tiles)).toBe(["press", "onsen", "tilt", "loom", "ice", "maki"].includes(id));
      expect(Boolean(art.jump)).toBe(id === "roof");
      expect(Boolean(art.split)).toBe(id === "yuzu");
      for (const [start, , count] of art.turns) {
        expect(start).toBeGreaterThan(0);
        expect(count).toBeGreaterThan(0);
        expect(start + (count - 1) * 0.008).toBeLessThan(1);
      }
    });
  }
});
