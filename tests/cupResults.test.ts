import { describe, it, expect } from "vitest";
import type { CupResult } from "../src/game/simulation/cups";
import { cupStatus } from "../src/ui/screens/cupResults";

function standings(rank: number, options: Partial<CupResult> = {}): CupResult {
  const points = [21, 16, 14, 13, 9, 9, 5, 3];
  const rows = points.map((p, i) => ({
    name: i === rank - 1 ? "You" : "Rival",
    player: i === rank - 1,
    points: p,
    gained: [12, 7, 9, 5, 4, 2, 3, 1][i],
  }));
  return { rows, id: "pirate", round: 2, saved: true, ...options };
}

describe("series points slip", () => {
  it("uses the next track in order and ranks by cumulative position", () => {
    expect(cupStatus(standings(4))).toMatchObject({
      place: 4,
      final: false,
      callout: "1 point off third",
      next: "Metro Driftway",
    });
    expect(cupStatus(standings(2, { id: "fold", round: 1 }))).toMatchObject({
      place: 2,
      final: false,
      next: "Koi Kiln Springs",
    });
  });
  it("explains the podium cut on a tiebreak", () => {
    const draw = standings(4);
    draw.rows[3].points = draw.rows[2].points;
    expect(cupStatus(draw).callout).toMatch(/tied on points/i);
    expect(cupStatus(standings(5)).callout).toBe("5 points off third");
  });
  it("shows a first trophy only when the game awarded it", () => {
    const won = standings(3, { id: "fold", round: 3, trophy: "Dawn Ray" });
    expect(cupStatus(won)).toMatchObject({
      next: null,
      final: true,
      callout: "Dawn Ray unlocked",
    });
    expect(cupStatus({ ...won, trophy: undefined }).callout).toBe("Dawn Ray earned");
    expect(cupStatus({ ...won, saved: false }).callout).toMatch(/not saved/i);
    expect(cupStatus(standings(8, { round: 3 })).callout).toBe("Top 3 wins Reel Reaper");
  });
});
