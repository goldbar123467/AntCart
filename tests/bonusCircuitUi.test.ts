import { describe, expect, it } from "vitest";
import { newStory } from "../src/game/campaign/state";
import { cups } from "../src/game/simulation/cups";
import { circuits } from "../src/game/simulation/roster";
import { trails } from "../src/game/economy/trails";
import { tapeLog, recording } from "../src/ui/campaign/broadcast";
import { storyCircuits, trackStrip } from "../src/ui/campaign/deck";
import { trailPrint } from "../src/ui/screens/trailInk";
import { tickets } from "../src/ui/screens/stamps";

describe("Bonus district and Story separation", () => {
  it("keeps Maki in the tenth slot with distinct route and streamers", () => {
    expect(circuits[9].id).toBe("maki");
    expect(tickets.maki.tip).toContain("Wasabi Cut");
    const prints = trails.map(trailPrint);
    expect(new Set(prints).size).toBe(trails.length);
    expect(prints.join("")).not.toContain("undefined");
  });

  it("retains the nine broadcasts in cup order even after bonus districts open", () => {
    const routes = cups.flatMap(c => c.tracks);
    expect(storyCircuits.map(c => c.id)).toEqual(routes);
    expect(storyCircuits).toHaveLength(9);
    expect(trackStrip(8).match(/<i /g)).toHaveLength(9);
    const champion = { ...newStory({driver: 1, kart: 1}, 183), champion: true };
    const log = tapeLog(champion, 8);
    expect(log.paper.match(/data-do="play-/g)).toHaveLength(9);
    expect(log.paper).toContain("9. Riptide Tilt");
    expect(log.paper).not.toContain("Maki Switch");
    for (let i = 0; i < routes.length; i++) {
      expect(recording(champion, i).paper).toContain(storyCircuits[i].name);
    }
  });
});
