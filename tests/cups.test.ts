import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import {
  cups,
  currentCup,
  cupURL,
  enterCup,
  cupGrid,
  cupCruise,
  cupBrief,
  liveCupRank,
  loadTrophies,
  equipTrophy,
  toggleFoil,
  wearsGold,
  resumeCup,
  settleCup,
  cupTrack,
  cupOrder,
  type CupRun,
} from "../src/game/simulation/cups";
import { circuits } from "../src/game/simulation/roster";
import { place } from "../src/game/simulation/grandPrix";
import { mulberry32 } from "../src/game/random";

const build = { driver: 2, kart: 2 },
  base = "http://localhost:4175/?trial=1#old";
let raw: string | null;
beforeEach(() => {
  raw = null;
  vi.stubGlobal("localStorage", {
    getItem: () => raw,
    setItem: (_: string, v: string) => (raw = v),
  });
});
afterEach(() => vi.unstubAllGlobals());
function play(run: CupRun, line = "01234567", saved = true) {
  const [player, ...bots] = Array.from({ length: 8 }, (_, i) => ({
    distance: 0,
    finish: 130 + line.indexOf(String(i)),
  }));
  return settleCup({ run, saved }, player, bots)!;
}
function next(run: CupRun) {
  return play(run).next!;
}

describe("Championship field and standings", () => {
  it("gives different chassis an edge on the rooftop and in the deep canal", () => {
    const city = enterCup("pirate", build, "pro"),
      roof = next(city),
      metro = next(roof);
    const heavy = { driver: 1, kart: 4 },
      scout = { driver: 2, kart: 2 };
    expect(cupCruise(roof, scout)).toBeGreaterThan(cupCruise(roof, heavy));
    expect(cupCruise(metro, heavy)).toBeGreaterThan(cupCruise(metro, scout));
    for (const track of [city, roof, metro])
      for (const rival of cupGrid(city)) {
        expect(cupCruise(track, rival)).toBeGreaterThanOrEqual(22.19);
        expect(cupCruise(track, rival)).toBeLessThanOrEqual(24.91);
      }
  });
  it("keeps the nine campaign districts in order and the Maki bonus race outside cups", () => {
    const routes = cups.flatMap((c) => [...c.tracks]);
    expect(cups).toHaveLength(3);
    expect(cups.every((c) => c.tracks.length === 3)).toBe(true);
    expect(routes).toEqual(circuits.filter((t) => t.id !== "maki").map((t) => t.id));
    expect(circuits.some((t) => t.id === "maki")).toBe(true);
    expect(new Set(routes).size).toBe(9);
  });
  it("favours a different rival in the slide, the flight and the pinball lanes", () => {
    const slide = enterCup("rip", build, "rookie"),
      gap = next(slide),
      balls = next(gap);
    const kits = [{ driver: 3, kart: 1 }, { driver: 2, kart: 2 }, { driver: 1, kart: 3 }];
    for (const [index, district] of [slide, gap, balls].entries()) {
      const speeds = kits.map((rig) => cupCruise(district, rig));
      expect(speeds[index]).toBe(Math.max(...speeds));
      expect(new Set(speeds).size).toBe(3);
    }
  });
  it("shows earned points at the next start and breaks a rival tie on the last finish", () => {
    const first = enterCup("rip", build, "rookie");
    expect(cupBrief(first)).toMatchObject({ round: 1, district: "ice", bank: 0, rival: null });
    const second = play(first, "10234567").next!;
    expect(cupBrief(second)).toMatchObject({ round: 2, district: "loom", bank: 9, rival: { name: "Mica", points: 12 } });
    play(second, "20134567");
    expect(cupBrief(resumeCup("rip")!)).toEqual({
      series: "Ripjaw Relay",
      round: 3,
      rounds: 3,
      district: "tilt",
      bank: 18,
      rival: { name: "Jet", points: 19 },
    });
  });
  for (const { id, tracks, trophy } of cups) {
    it("keeps all builds and the class across a " + id + " resume, then awards once", () => {
      const start = enterCup(id, build, "elite"),
        grid = cupGrid(start);
      expect(new Set(grid.map((b) => b.driver + "-" + b.kart)).size).toBe(7);
      const second = next(start);
      expect(resumeCup(id)).toMatchObject({ ...build, mode: "elite", round: 2 });
      expect(enterCup(id, { driver: 3, kart: 1 }, "pro", true)).toEqual(second);
      expect(cupGrid(second)).toEqual(grid);
      const third = next(second);
      expect([start, second, third].map(cupTrack)).toEqual(tracks);
      expect(equipTrophy(id)).toBe(false);
      const award = play(third);
      expect(award.result.trophy).toBe(trophy);
      expect(award.result.gold).toBe(true);
      expect(award.result.rows[0]).toMatchObject({ player: true, gained: 12, points: 36 });
      expect(award.next).toBeUndefined();
      expect(resumeCup(id)).toBeNull();
      expect(equipTrophy(id)).toBe(true);
      expect(loadTrophies().equipped).toBe(id);
      const repeat = play(next(next(enterCup(id, build, "pro")))).result;
      expect(repeat.trophy).toBeUndefined();
      expect(repeat.gold).toBeUndefined();
      expect(loadTrophies().owned).toEqual([id]);
      expect(equipTrophy(null)).toBe(true);
      expect(loadTrophies().equipped).toBeNull();
    });
  }
  it("breaks a tie on the most recent race without awarding a fourth place", () => {
    const first = enterCup("fold", build, "rookie");
    const second = play(first, "10234567").next!;
    const tie = play(second);
    expect(tie.result.rows.slice(0, 2).map((r) => [r.name, r.points])).toEqual([
      ["You", 21],
      ["Mica", 21],
    ]);
    const last = play(tie.next!, "12345670").result;
    expect(last.rows[0].name).toBe("Mica");
    expect(last.rows.find((r) => r.player)?.points).toBe(22);
    const bad = enterCup("pirate", build, "rookie");
    const fourth = (s: CupRun) => play(s, "12304567");
    const missed = fourth(fourth(fourth(bad).next!).next!).result;
    expect(missed.rows[3].player).toBe(true);
    expect(missed.trophy).toBeUndefined();
    expect(loadTrophies().owned).not.toContain("pirate");
  });
  it("matches projected live podium rank against 512 scoreboards, including tied distances", () => {
    const random = mulberry32(817);
    const run = next(next(enterCup("pirate", build, "pro")));
    const projected = liveCupRank(run);
    for (let i = 0; i < 512; i++) {
      const [player, ...bots] = Array.from({ length: 8 }, () => ({
        finish: Math.floor(random() * 13) + 120,
        distance: Math.floor(random() * 3),
      }));
      const racers = bots.map((b) => ({ ...b, finish: random() < 0.5 ? null : b.finish }));
      const order = cupOrder(player, racers);
      const rank = place(player, racers);
      expect(rank).toBe(order.indexOf("0") + 1);
      const actual = settleCup({ run, saved: false }, player, racers)!.result;
      expect(actual.rows.findIndex((s) => s.player) + 1).toBe(projected(player, racers, rank));
    }
  });
  it("does not advance on a timeout or with a missing rider", () => {
    const run = next(enterCup("pirate", build, "pro")),
      active = { run, saved: true },
      before = raw;
    const bot = { finish: 170, distance: 42 };
    expect(settleCup(active, { finish: null, distance: 1 }, Array(7).fill(bot))).toBeUndefined();
    expect(settleCup(active, bot, [])).toBeUndefined();
    expect(raw).toBe(before);
  });
});
describe("Cup navigation and storage", () => {
  it("keeps old gear and unfinished series, then upgrades just the winning crest", () => {
    const old = next(enterCup("fold", build, "elite"));
    raw = JSON.stringify({ owned: ["pirate"], equipped: "pirate", active: { fold: old } });
    const podium = (run: CupRun) => play(run, "12034567");
    const third = podium(podium(podium(enterCup("rip", build, "pro")).next!).next!);
    expect(third.result.trophy).toBe("Tidebreaker");
    expect(third.result.gold).toBeUndefined();
    expect(equipTrophy("rip")).toBe(true);
    expect(toggleFoil(true)).toBe(false);
    expect(wearsGold(loadTrophies())).toBe(false);
    const final = next(next(enterCup("rip", build, "elite")));
    const win = play(final).result;
    expect(win.trophy).toBeUndefined();
    expect(win.gold).toBe(true);
    expect(wearsGold(loadTrophies())).toBe(true);
    expect(toggleFoil(false)).toBe(true);
    expect(wearsGold(loadTrophies())).toBe(false);
    equipTrophy("pirate");
    expect(loadTrophies()).toEqual({ owned: ["pirate", "rip"], equipped: "pirate", foil: false, gold: ["rip"] });
    equipTrophy("rip");
    expect(wearsGold(loadTrophies())).toBe(false);
    expect(toggleFoil(true)).toBe(true);
    equipTrophy("pirate");
    expect(wearsGold(loadTrophies())).toBe(false);
    expect(resumeCup("fold")).toMatchObject(old);
  });
  it("awards gold for final points even when a different racer took the last flag", () => {
    const third = next(next(enterCup("rip", build, "pro")));
    const finish = play(third, "12034567");
    expect(finish.result.rows[0]).toMatchObject({ player: true, gained: 7, points: 31 });
    expect(finish.result.gold).toBe(true);
    expect(play(third).result.saved).toBe(false);
    expect(loadTrophies().gold).toEqual(["rip"]);
  });
  it("does not announce prizes when the final save fails", () => {
    const third = next(next(enterCup("rip", build, "rookie")));
    vi.stubGlobal("localStorage", { getItem: () => raw, setItem() { throw Error("full"); } });
    const finish = play(third).result;
    expect(finish.saved).toBe(false);
    expect(finish.trophy).toBeUndefined();
    expect(finish.gold).toBeUndefined();
    expect(resumeCup("rip")).toMatchObject(third);
    expect(loadTrophies().gold).toEqual([]);
  });
  it("accepts only the matching series, race, class, track and build", () => {
    const fresh = enterCup("pirate", build, "pro");
    const run = next(fresh);
    const url = cupURL(base, run);
    expect(url.hash).toBe("");
    expect(url.searchParams.has("trial")).toBe(false);
    expect(currentCup(url, build, "roof", "pro")?.run).toEqual(run);
    expect(currentCup(url, build, "roof", "rookie")).toBeUndefined();
    expect(currentCup(url, { ...build, kart: 0 }, "roof", "pro")).toBeUndefined();
    expect(currentCup(url, build, "metro", "pro")).toBeUndefined();
    for (const [key, v] of Object.entries({
      cup: "fold",
      round: "3",
      field: "abc",
      trial: "1",
      start: "0",
    })) {
      const other = new URL(url);
      other.searchParams.set(key, v);
      expect(currentCup(other, build, "roof", "pro")).toBeUndefined();
    }
  });
  it("does not overwrite a later lap of another race from a stale tab", () => {
    const original = enterCup("fold", build, "pro"),
      old = enterCup("fold", build, "elite");
    const second = next(original);
    const replace = enterCup("fold", build, "rookie");
    expect(play(old).result.saved).toBe(false);
    const third = next(second);
    expect(play(second).result.saved).toBe(false);
    expect(play(replace).result.saved).toBe(false);
    expect(resumeCup("fold")).toMatchObject(third);
    const retry = enterCup("fold", build, "elite");
    const retryPage = currentCup(cupURL(base, retry), build, "yuzu", "elite")!;
    expect(play(retryPage.run).result.saved).toBe(true);
    expect(resumeCup("fold")).toMatchObject({ mode: "elite", round: 2 });
  });
  it("keeps independent progress and ignores malformed saves, orders and bogus equipment", () => {
    next(enterCup("fold", build, "rookie"));
    next(next(enterCup("pirate", build, "pro")));
    expect(resumeCup("fold")?.round).toBe(2);
    expect(resumeCup("pirate")?.round).toBe(3);
    const record = JSON.parse(raw!);
    for (const patch of [
      { mode: "max" },
      { finishes: ["01123456"] },
      { finishes: [] },
      { seed: -1 },
      { driver: 4 },
      { kart: null },
    ]) {
      raw = JSON.stringify({
        ...record,
        equipped: "pirate",
        owned: ["fake", "fold", "fold"],
        gold: ["fake", "pirate", "rip"],
        foil: "invalid",
        active: { fold: { ...record.active.fold, ...patch } },
      });
      expect(resumeCup("fold")).toBeNull();
      expect(loadTrophies()).toEqual({ owned: ["fold"], equipped: null, foil: true, gold: [] });
    }
    raw = "{";
    expect(loadTrophies().owned).toEqual([]);
  });
  it("supports an unsaved tour when storage throws without unlocking fake trophies", () => {
    vi.stubGlobal("localStorage", {
      getItem() {
        throw Error("blocked");
      },
      setItem() {
        throw Error("blocked");
      },
    });
    const run = next(enterCup("pirate", build, "rookie"));
    const url = cupURL(base, run, false);
    const session = currentCup(url, build, "roof", "rookie")!;
    expect(session.saved).toBe(false);
    const third = play(session.run, undefined, false).next!;
    expect(play(third, undefined, false).result).toMatchObject({ saved: false, round: 3 });
    expect(loadTrophies().owned).toEqual([]);
    url.hash = "standings=12121212";
    expect(currentCup(url, build, "roof", "rookie")).toBeUndefined();
    expect(equipTrophy(null)).toBe(false);
  });
});
