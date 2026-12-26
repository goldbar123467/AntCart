import { afterEach, describe, expect, it, vi } from "vitest";
import {
  currentStory, isStory, newStory, settleStory, startStoryRace, storyAction, storyProgress, storyURL,
  type StoryState,
} from "../src/game/campaign/state";
import { commitStory, peekStory, readStory, storyKey } from "../src/game/campaign/save";
import { applyTune } from "../src/game/campaign/workshop";
import { cupGrid, cupStandings, cupTrack } from "../src/game/simulation/cups";
import { tune } from "../src/game/simulation/roster";

const start = () => newStory({ driver: 2, kart: 2 }, 528);
const win = "01234567";
const lose = "12345670";
const home = "http://localhost:5190/?cup=rip&trial=1#standings=43210567";
const advance = (s: StoryState) => storyAction(s, { type: "advance" }, 18);
const reload = (s: StoryState): StoryState => {
  const data = JSON.parse(JSON.stringify(s));
  expect(isStory(data)).toBe(true);
  return data;
};
function finish(s: StoryState, line = win, mastery = false) {
  const active = reload(startStoryRace(s));
  return reload(settleStory(active, { id: active.active!.id, time: 148.823, line, mastery }));
}
function cup(s: StoryState, order = win) {
  return advance(finish(advance(finish(advance(finish(s, order)), order)), order));
}

describe("Last Seat on the Night Run", () => {
  it("guarantees a fitted motor after eighth in Tokyo, retained in Roof with the same field", () => {
    const s = start();
    const result = finish(s, lose);
    expect(result.last).toMatchObject({ rank: 8, place: 8, mica: 1, earned: 30, parcel: "tokyo" });
    const bought = reload(storyAction(result, { type: "buy", id: "motor" }));
    const roof = reload(startStoryRace(advance(bought)));
    expect(roof.workshop.rivets).toBe(0);
    expect(roof.active!.loadout.motor).toBe(1);
    expect(cupGrid(roof.run)).toEqual(cupGrid(s.run));
    expect(storyProgress(roof)).toBe(2);
    const link = storyURL(home, roof);
    expect(link.searchParams.get("track")).toBe("roof");
    expect(currentStory(link, roof, "roof")).toBe(roof);
    const stock = tune(s.run);
    expect(applyTune(stock, roof.active!.loadout).acceleration).toBeCloseTo(stock.acceleration * 1.03);
    expect(storyAction(roof, { type: "remove", id: "motor" })).toBe(roof);
    expect(storyAction(roof, { type: "build", kart: 1, driver: 0 })).toBe(roof);
  });

  it("rejects malformed, stale, trial and mixed-mode launches", () => {
    const armed = startStoryRace(start());
    const valid = storyURL(home, armed);
    for (const [key, value] of Object.entries({
      story: "1", trial: "1", cup: "pirate", garage: "", field: "529", start: "0",
      course: "pro", kart: "3", driver: "a", track: "ice", round: "2",
    })) {
      const url = new URL(valid);
      url.searchParams.set(key, value);
      expect(currentStory(url, armed, "tokyo")).toBeUndefined();
    }
    expect(currentStory(valid, armed, "press")).toBeUndefined();
    expect(currentStory(valid, finish(armed), "tokyo")).toBeUndefined();
    const replay = startStoryRace(storyAction(armed, { type: "abandon" }));
    expect(currentStory(valid, replay, "tokyo")).toBeUndefined();
    valid.searchParams.append("driver", "2");
    expect(currentStory(valid, armed, "tokyo")).toBeUndefined();
  });

  it("issues no receipts for retirement, a repeated flag, impossible times or bad orders", () => {
    const s = startStoryRace(start());
    const f = { id: s.active!.id, time: 155, line: win, mastery: true };
    for (const bad of [{ id: "old" }, { line: "01234566" }, { time: null }, { time: -1 }, { time: 999 }])
      expect(settleStory(s, { ...f, ...bad })).toBe(s);
    const paid = settleStory(s, f);
    expect(settleStory(paid, f)).toBe(paid);
    expect(paid.stamps).toEqual(["tokyo"]);
    expect(paid.scratches).toBe(1);
    expect(storyAction(paid, { type: "replay", id: "rip", mode: "elite" })).toBe(paid);
  });

  it("ranks a points tie by the most recent result for both stories and cups", () => {
    const s = finish(advance(finish(start())), "10234567");
    expect(s.last!.rank).toBe(2);
    expect(s.last!.rows).toEqual(cupStandings(s.run));
    expect(s.last!.rows.slice(0, 2).map(r => [r.name, r.points])).toEqual([["Mica", 21], ["You", 21]]);
  });

  it("finishes a stock nine-race run with sealed boxes and pays each fresh practice leg once", () => {
    const act1 = cup(start(), lose);
    expect(act1.workshop.bench).toBe(true);
    expect(act1.workshop.rivets).toBe(110);
    expect(act1.run.id).toBe("fold");
    const act2 = cup(act1, "12034567");
    expect(act2.run.id).toBe("rip");
    const champion = cup(act2);
    expect(reload(champion).champion).toBe(true);
    expect(storyProgress(champion)).toBe(10);
    expect(champion.cleared).toEqual(["pirate", "fold", "rip"]);
    expect(champion.workshop.rivets).toBe(90 + 105 + 120 + 60);
    expect(champion.workshop.parcels).toHaveLength(9);
    expect(champion.workshop.parts.motor).toBe(0);
    expect(champion.scratches).toBe(3);
    const pro = storyAction(champion, { type: "replay", id: "fold", mode: "pro" });
    expect(pro.run.mode).toBe("pro");
    const paid = cup(pro);
    const again = cup(storyAction(paid, { type: "replay", id: "fold", mode: "pro" }));
    expect(again.workshop.rivets).toBe(champion.workshop.rivets + 30);
    expect(again.workshop.parcels).toHaveLength(9);
    const retry = storyAction(again, { type: "replay", id: "rip", mode: "elite" });
    const lost = finish(advance(finish(advance(finish(retry, lose)), lose)), lose);
    const rewound = finish(storyAction(lost, { type: "rewind" }));
    expect(rewound.last!.earned).toBe(0);
    expect(rewound.workshop.rivets).toBe(again.workshop.rivets + 15);
  });

  it("holds a failed cut, rewinds with the original kit and awards the licence once", () => {
    let s = cup(start());
    s = storyAction(s, { type: "buy", id: "bellows" });
    const previous = advance(finish(advance(finish(s, "12304567")), "12304567"));
    const failed = finish(previous, "23014567", true);
    expect(failed.last).toMatchObject({ qualified: false, rewind: true, place: 3, rank: 4 });
    expect(advance(failed)).toBe(failed);
    const newKit = storyAction(failed, { type: "buy", id: "motor" });
    const rewind = reload(storyAction(newKit, { type: "rewind" }));
    expect(rewind.scratches).toEqual(previous.scratches);
    expect(rewind.run).toEqual(previous.run);
    expect(rewind.workshop.fitted.motor).toBe(1);
    expect(rewind.active!.loadout).toMatchObject({ ability: "bellows", motor: 0 });
    const replaced = finish(rewind, "01234567", true);
    expect(replaced.workshop.parcels).toHaveLength(6);
    expect(replaced.last!.stamp).toBe(false);
    expect(replaced.stamps).toEqual(["press"]);
    expect(replaced.last!.earned).toBe(20);
    expect(replaced.last!.qualified).toBe(true);
    expect(advance(replaced).run.id).toBe("rip");
  });

  it("requires first overall at Tilt and provides a free rematch without paying twice", () => {
    const act3 = cup(cup(start()));
    const failed = cup(act3, "10234567");
    expect(failed.champion).toBe(false);
    expect(failed.last).toMatchObject({ rank: 2, gap: 9, qualified: false });
    const again = storyAction(failed, { type: "rematch" }, 579);
    expect(cupTrack(again.run)).toBe("ice");
    expect(again.run.seed).toBe(579);
    expect(again.workshop).toEqual(failed.workshop);
    const champ = cup(again);
    expect(champ.champion).toBe(true);
    expect(champ.workshop.rivets - failed.workshop.rivets).toBe(20);
  });
});

describe("save isolation", () => {
  afterEach(() => vi.unstubAllGlobals());
  function storage(initial?: string) {
    const map = new Map([["antcarts:cups1", "old"], ["antcarts:inventory", "owned"]]);
    if (initial) map.set(storyKey, initial);
    const setItem = vi.fn((k, v) => map.set(k, v));
    vi.stubGlobal("localStorage", { getItem: (k: string) => map.get(k) ?? null, setItem });
    return { map, setItem };
  }

  it("checks the revision under lock before drawing, then replays the committed receipt", async () => {
    const { map, setItem } = storage();
    const request = vi.fn((_id, fn) => fn());
    vi.stubGlobal("navigator", { locks: { request } });
    const s = await commitStory(start(), startStoryRace);
    const one = await commitStory(s, v => finish(v));
    const draw = vi.fn((v: StoryState) => storyAction(v, { type: "open", id: "tokyo", roll: 99 }));
    const results = await Promise.allSettled([commitStory(one, draw), commitStory(one, draw)]);
    expect(results.map(r => r.status)).toEqual(["fulfilled", "rejected"]);
    expect(request).toHaveBeenCalledTimes(4);
    expect(draw).toHaveBeenCalledOnce();
    expect(setItem).toHaveBeenCalledTimes(3);
    expect(readStory()?.workshop.receipts[0].paint).toBe("hive-roar");
    expect(map.get("antcarts:cups1")).toBe("old");
    expect(map.get("antcarts:inventory")).toBe("owned");
  });

  it("does not accept or overwrite a damaged tape, unowned gear, forged ranks or invalid permutations", async () => {
    const s = finish(start());
    const active = startStoryRace(start());
    for (const bad of [
      "{", "null", JSON.stringify({ ...s, version: 2 }),
      JSON.stringify({ ...s, last: { ...s.last, rank: 7 } }),
      JSON.stringify({ ...s, run: { ...s.run, finishes: ["00000000"] } }),
      JSON.stringify({ ...s, workshop: { ...s.workshop, parcels: ["unknown"] } }),
      JSON.stringify({ ...active, active: { ...active.active, loadout: { ...active.active!.loadout, motor: 2 } } }),
    ]) {
      const { setItem } = storage(bad);
      expect(peekStory()).toBeUndefined();
      expect(() => readStory()).toThrow(/intact/);
      await expect(commitStory(start(), startStoryRace)).rejects.toThrow();
      expect(setItem).not.toHaveBeenCalled();
    }
  });

  it("preserves the in-flight snapshot if storage fills and can retry the same finish", async () => {
    const { setItem } = storage();
    const s = await commitStory(start(), startStoryRace);
    setItem.mockImplementationOnce(() => { throw new Error("Quota"); });
    await expect(commitStory(s, v => finish(v))).rejects.toThrow(/Not saved/);
    expect(readStory()).toEqual(s);
    await commitStory(s, v => finish(v));
    expect(readStory()?.workshop.rivets).toBe(40);
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("Blocked"); } });
    expect(() => readStory()).toThrow(/Allow site storage/);
  });
});
