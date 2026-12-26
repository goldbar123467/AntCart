import { describe, it, expect } from "vitest";
import type { CupResult } from "../src/game/simulation/cups";
import { stageCue } from "../src/ui/screens/cupGarage";
import { gearArt } from "../src/ui/screens/cupArt";
import { cups } from "../src/game/simulation/cups";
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

describe("Championship poster and gold finish", () => {
  it("points each save at the next leg and prints past ranks from real finish order", () => {
    expect(stageCue(0, [])).toEqual({ state: "open", label: "01" });
    const save = ["23014567", "10234567"];
    expect(stageCue(0, save)).toEqual({ state: "done", label: "3rd" });
    expect(stageCue(1, save)).toEqual({ state: "done", label: "2nd" });
    expect(stageCue(2, save)).toEqual({ state: "next", label: "03" });
    expect(stageCue(0, ["12345670"]).label).toBe("8th");
  });
  it("keeps a distinct ink and gold emblem for each award", () => {
    const marks = cups.flatMap(({ id }) => [gearArt(id), gearArt(id, true)]);
    expect(new Set(marks).size).toBe(cups.length * 2);
    for (const mark of marks) expect(mark).not.toContain("undefined");
  });
  it("lists every round of Ripjaw Relay in order", () => {
    const r = standings(2, { id: "rip", round: 1 });
    expect(cupStatus(r).cup.tracks).toEqual(["ice", "loom", "tilt"]);
    expect(cupStatus(r).next).toBe("Spindle Riot");
    expect(cupStatus({ ...r, round: 2 }).next).toBe("Riptide Tilt");
    expect(cupStatus(r).callout).toBe("3 points above fourth");
  });
  it("reserves the foil announcement for an awarded first overall, including prior podium holders", () => {
    const r = standings(1, { id: "rip", round: 3, gold: true });
    expect(cupStatus(r)).toMatchObject({ callout: "Gold Tidebreaker unlocked", champion: true, foil: true });
    expect(cupStatus({ ...r, trophy: "Tidebreaker" }).callout).toBe("Gold Tidebreaker unlocked");
    expect(cupStatus({ ...r, gold: undefined })).toMatchObject({
      champion: true,
      foil: false,
      callout: "Cup champion",
    });
    expect(cupStatus({ ...r, saved: false })).toMatchObject({
      champion: false,
      foil: false,
      callout: "Progress not saved",
    });
    expect(cupStatus({ ...r, round: 2 }).foil).toBe(false);
    expect(cupStatus(standings(3, { id: "rip", round: 3, trophy: "Tidebreaker" }))).toMatchObject({
      foil: false,
      callout: "Tidebreaker unlocked",
    });
  });
});
