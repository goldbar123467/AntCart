import {
  cups, cupStandings, cupTrack, validOrder, type CupId, type CupRun, type CupResult,
} from "../simulation/cups";
import { courses, longestRace } from "../simulation/grandPrix";
import { kartsOut } from "../kartParts";
import { chassis, drivers, type Build } from "../simulation/roster";
import {
  grant, ownsLoadout, isWorkshop, loadout, newWorkshop, transact,
  type Loadout, type Workshop, type WorkshopAction,
} from "./workshop";

export interface StoryResult {
  track: string;
  place: number;
  mica: number;
  rank: number;
  rows: CupResult["rows"];
  earned: number;
  parcel?: string;
  stamp: boolean;
  time: number;
  qualified: boolean;
  gap: number;
  rewind: boolean;
  loadout: Loadout;
}

export interface StoryState {
  version: 1;
  revision: number;
  run: CupRun;
  workshop: Workshop;
  active?: { id: string; loadout: Loadout };
  last?: StoryResult;
  cleared: CupId[];
  stamps: string[];
  scratches: number;
  champion: boolean;
  // Permanent receipts for rookie prizes. Pro / Elite practice grants use
  // the highest round paid on the current tour, even after a rewind.
  paid: string[];
  practicePaid: number;
}

export type StoryAction =
  | WorkshopAction
  | { type: "advance" | "rewind" | "rematch" | "abandon" }
  | { type: "replay"; id: CupId; mode: string }
  | ({ type: "build" } & Build);

export type StoryRequest = Exclude<StoryAction, { type: "open" }> | { type: "open"; id: string };

const cut = { pirate: 8, fold: 3, rip: 1 };
const indexOf = (id: CupId) => cups.findIndex(c => c.id === id);
const validBuild = ({ driver, kart }: Build) =>
  Number.isInteger(driver) && !!drivers[driver] && Number.isInteger(kart) && !!chassis[kart];
const validMode = (mode: string) => courses.some(c => c.id === mode);
const seedField = () => Math.floor(Math.random() * 2 ** 32);

function newRun({ driver, kart }: Build, id: CupId, mode: string, seed: number): CupRun {
  return { id, driver, kart, seed, mode, finishes: [], karts: kartsOut() };
}

export function newStory(build: Build, seed = seedField()): StoryState {
  return {
    version: 1, revision: 0, run: newRun(build, "pirate", "rookie", seed),
    workshop: newWorkshop(), cleared: [], stamps: [], scratches: 0, champion: false, paid: [], practicePaid: 0,
  };
}

export function storyProgress(s: StoryState) {
  if (s.champion) return 10;
  return Math.min(9, indexOf(s.run.id) * 3 + Math.min(3, s.run.finishes.length + 1));
}

function next(s: StoryState, changes: Partial<StoryState>): StoryState {
  return { ...s, ...changes, revision: s.revision + 1 };
}

function event(s: StoryState, kit: Loadout) {
  return { id: [s.run.seed, s.revision + 1, cupTrack(s.run)].join("."), loadout: kit };
}

export function startStoryRace(s: StoryState) {
  if (s.last || s.active || !cupTrack(s.run)) return s;
  return next(s, { active: event(s, loadout(s.workshop)) });
}

export function storyAction(s: StoryState, a: StoryAction, seed?: number): StoryState {
  const { run, last } = s;
  if (s.active) return a.type === "abandon" ? next(s, { active: undefined }) : s;
  switch (a.type) {
    case "advance":
      if (!last) return s;
      if (run.finishes.length < 3 || s.champion) return next(s, { last: undefined });
      if (!last.qualified) return s;
      return next(s, { run: newRun(run, cups[indexOf(run.id) + 1].id, run.mode, seed ?? seedField()), last: undefined });
    case "build":
      if (run.finishes.length || !validBuild(a)) return s;
      return next(s, { run: newRun(a, run.id, run.mode, run.seed) });
    case "rewind": {
      if (!last?.rewind) return s;
      // The field, random item stream and build are reproduced from the original seed and round.
      // Keep the independent ledger, so reopening a box or refitting cannot duplicate its award.
      const previous = { ...run, finishes: run.finishes.slice(0, -1) };
      return next(s, {
        run: previous, last: undefined, active: event({ ...s, run: previous }, last.loadout),
        scratches: s.scratches - Number(last.place < last.mica),
      });
    }
    case "rematch":
      if (!last || run.finishes.length !== 3 || (last.qualified && !s.champion)) return s;
      return next(s, { run: newRun(run, run.id, run.mode, seed ?? seedField()), last: undefined, practicePaid: 0 });
    case "replay":
      if (!s.champion || indexOf(a.id) < 0 || !validMode(a.mode)) return s;
      return next(s, { run: newRun(run, a.id, a.mode, seed ?? seedField()), last: undefined, practicePaid: 0 });
    case "abandon":
      return s;
    default: {
      const workshop = transact(s.workshop, a);
      return workshop === s.workshop ? s : next(s, { workshop });
    }
  }
}

function ranking(run: CupRun) {
  const rows = cupStandings(run);
  const rank = rows.findIndex(r => r.player) + 1;
  const line = run.finishes.at(-1)!;
  const place = line.indexOf("0") + 1;
  const mica = line.indexOf("1") + 1;
  const qualified = run.finishes.length === 3 && rank <= cut[run.id];
  const gap = Math.max(0, rows[cut[run.id] - 1].points - rows[rank - 1].points);
  return { rows, rank, place, mica, qualified, gap, rewind: run.finishes.length === 3 && !qualified };
}

export interface StoryFinish {
  id: string;
  line: string;
  time: number | null;
  mastery: boolean;
}

function validTime(t: number | null): t is number {
  return t !== null && Number.isFinite(t) && t > 0 && t <= longestRace;
}

export function settleStory(s: StoryState, finish: StoryFinish): StoryState {
  const track = cupTrack(s.run);
  if (!s.active || finish.id !== s.active.id || !validOrder(finish.line) || !validTime(finish.time) || !track)
    return s;
  const run = { ...s.run, finishes: [...s.run.finishes, finish.line] };
  const result = ranking(run);
  const receipt = run.mode + "." + track;
  const rookie = run.mode === "rookie";
  const first = rookie ? !s.paid.includes(receipt) : run.finishes.length > s.practicePaid;
  const clears = result.qualified && !s.cleared.includes(run.id);
  const prize = 30 + 5 * Number(result.place <= 3) + 5 * Number(result.place === 1);
  const earned = (first ? rookie ? prize : 5 : 0) + (clears ? 20 : 0);
  const parcel = first && rookie ? track : undefined;
  const stamp = finish.mastery && !s.stamps.includes(track);
  const cleared = clears ? [...s.cleared, run.id] : s.cleared;
  return next(s, {
    run, cleared, champion: cleared.length === cups.length,
    active: undefined, last: { ...result, track, time: finish.time, earned, parcel, stamp, loadout: s.active.loadout },
    scratches: s.scratches + Number(result.place < result.mica),
    stamps: stamp ? [...s.stamps, track] : s.stamps,
    paid: parcel ? [...s.paid, receipt] : s.paid,
    practicePaid: rookie ? 0 : run.finishes.length,
    workshop: grant(s.workshop, earned, parcel, clears && run.id === "pirate"),
  });
}

// Never use a fragment, query-only standings, or a cup URL to manufacture a campaign entry.
export function storyURL(href: string, s: StoryState) {
  const url = new URL(href);
  const { run, active } = s;
  url.hash = "";
  url.search = active ? new URLSearchParams({
    story: active.id, field: String(run.seed), round: String(run.finishes.length + 1),
    track: cupTrack(run), course: run.mode, driver: String(run.driver), kart: String(run.kart), start: "1",
  }).toString() : "story=deck";
  return url;
}

export function currentStory(url: URL, s: StoryState | undefined, track: string) {
  if (!s?.active || track !== cupTrack(s.run) || url.hash) return;
  const expected = storyURL(url.href, s).searchParams;
  const actual = url.searchParams;
  if (actual.size !== expected.size) return;
  for (const [key, value] of expected) if (actual.get(key) !== value) return;
  return s as StoryState & { active: NonNullable<StoryState["active"]> };
}

const tracks: string[] = cups.flatMap(c => [...c.tracks]);
const receipts = tracks.map(t => "rookie." + t);
const subset = (items: string[], pool: string[]) =>
  Array.isArray(items) && items.length <= pool.length &&
  items.every(i => pool.includes(i)) && new Set(items).size === items.length;

export function isStory(value: unknown): value is StoryState {
  const s = value as StoryState;
  if (s?.version !== 1 || !Number.isSafeInteger(s.revision) || s.revision < 0 ||
      !Number.isSafeInteger(s.scratches) || s.scratches < 0 || s.scratches > s.revision ||
      !isWorkshop(s.workshop) || !subset(s.stamps, tracks) || !subset(s.paid, receipts) ||
      !Array.isArray(s.cleared) || !s.cleared.every((id, i) => cups[i]?.id === id) ||
      s.champion !== (s.cleared.length === cups.length) || s.workshop.bench !== (s.cleared.length > 0)) return false;
  const { run, active, last } = s;
  const boxes = [...s.workshop.parcels, ...s.workshop.receipts.map(r => r.id)];
  if (!subset(boxes, tracks) || tracks.some(t => boxes.includes(t) !== s.paid.includes("rookie." + t))) return false;
  if (s.stamps.some(t => !boxes.includes(t)) ||
      s.cleared.some(id => !cups[indexOf(id)].tracks.every(t => boxes.includes(t)))) return false;
  if (!run || indexOf(run.id) < 0 || !validBuild(run) || !validMode(run.mode) ||
      !Number.isInteger(run.seed) || run.seed < 0 || run.seed >= 2 ** 32 ||
      !Array.isArray(run.finishes) || run.finishes.length > 3 || !run.finishes.every(validOrder)) return false;
  const tour = cups[indexOf(run.id)];
  const leg = run.finishes.length;
  if (!s.champion && (run.mode !== "rookie" ||
      s.cleared.length !== indexOf(run.id) + Number(leg === 3 && ranking(run).qualified))) return false;
  if (!tour.tracks.slice(0, leg).every(t => s.paid.includes("rookie." + t))) return false;
  if (s.practicePaid !== (run.mode === "rookie" ? 0 : leg) &&
      !(run.mode !== "rookie" && leg === 2 && s.practicePaid === 3)) return false;
  if (active !== undefined && (!active || last !== undefined || leg === 3 || !ownsLoadout(s.workshop, active.loadout) ||
      active.id !== [run.seed, s.revision, cupTrack(run)].join("."))) return false;
  if (last === undefined) return leg !== 3 || s.champion;
  if (!last || !leg || !ownsLoadout(s.workshop, last.loadout) || !validTime(last.time) ||
      last.track !== tour.tracks[leg - 1] || (last.parcel !== undefined && last.parcel !== last.track) ||
      !Number.isInteger(last.earned) || last.earned < 0 || last.earned > 60 || typeof last.stamp !== "boolean") return false;
  const expected = ranking(run);
  return Object.entries(expected).every(([key, val]) =>
    JSON.stringify(last[key as keyof StoryResult]) === JSON.stringify(val));
}
