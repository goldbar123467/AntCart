import { mulberry32 } from "../random";
import { courses, order, rivals, type Competitor } from "./grandPrix";
import { kartsOut } from "../kartParts";
import { chassis, drivers, grid, rosterOf, tune, type Build } from "./roster";

export const cups = [
  { id: "pirate", name: "Midnight Pirate", tracks: ["tokyo", "roof", "metro"], trophy: "Reel Reaper" },
  { id: "fold", name: "Paper Sun", tracks: ["yuzu", "onsen", "press"], trophy: "Dawn Ray" },
  { id: "rip", name: "Ripjaw Relay", tracks: ["ice", "loom", "tilt"], trophy: "Tidebreaker" },
] as const;
export type CupId = (typeof cups)[number]["id"];
export interface CupResult {
  id: CupId;
  round: number;
  rows: { name: string; player: boolean; points: number; gained: number }[];
  trophy?: string;
  gold?: boolean;
  saved: boolean;
}

// The driver and seven rival identities are fixed for the entire tour.
// Each compact finish order is a permutation of 0 (you) and 1–7 (grid).
// Recompute points from those orders. Never trust a stored total or ranking.
export interface CupRun extends Build {
  id: CupId;
  mode: string;
  seed: number;
  finishes: string[];
  // Karts in the game when it began. The seed draws the rivals from these.
  karts?: number;
  // The exact occupied slot the player chose to replace on the garage poster.
  replaces?: string;
}
type Cabinet = {
  owned: CupId[];
  gold: CupId[];
  foil: boolean;
  equipped: CupId | null;
  active: Partial<Record<CupId, CupRun>>;
};
const points = [12, 9, 7, 5, 4, 3, 2, 1] as const;
const key = "antcarts:cups1";
const names = ["You", ...rivals];
export const validOrder = (s: unknown): s is string =>
  typeof s === "string" && s.length === points.length && s.split("").sort().join("") === "01234567";
const index = (i: number, n: number) => Number.isInteger(i) && i >= 0 && i < n;
const definition = (id: CupId) => cups.find((c) => c.id === id)!;

function valid(run: CupRun | undefined, id: CupId) {
  return (
    run?.id === id &&
    index(run.kart, chassis.length) &&
    index(run.driver, drivers.length) &&
    courses.some((c) => c.id === run.mode) &&
    index(run.seed, 2 ** 32) &&
    Array.isArray(run.finishes) &&
    run.finishes.length > 0 &&
    run.finishes.length < definition(id).tracks.length &&
    run.finishes.every(validOrder)
  );
}

function read(): Cabinet {
  const cabinet: Cabinet = { owned: [], gold: [], foil: true, equipped: null, active: {} };
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    for (const { id } of cups) {
      if (Array.isArray(data?.owned) && data.owned.includes(id)) {
        cabinet.owned.push(id);
        // Older saves record podiums but no winning position.
        if (Array.isArray(data.gold) && data.gold.includes(id)) cabinet.gold.push(id);
      }
      if (valid(data?.active?.[id], id)) cabinet.active[id] = data.active[id];
    }
    if (cabinet.owned.includes(data?.equipped)) cabinet.equipped = data.equipped;
    if (data?.foil === false) cabinet.foil = false;
  } catch {
    // Corrupt and blocked saves can't prevent a new race.
  }
  return cabinet;
}

function write(cabinet: Cabinet) {
  try {
    localStorage.setItem(key, JSON.stringify(cabinet));
    return true;
  } catch {
    return false;
  }
}

export function loadTrophies() {
  const { owned, gold, equipped, foil } = read();
  return { owned, gold, equipped, foil };
}

export function wearsGold({ equipped, gold, foil }: ReturnType<typeof loadTrophies>) {
  return equipped !== null && foil && gold.includes(equipped);
}

export function toggleFoil(on: boolean) {
  const cabinet = read();
  if (!cabinet.equipped || !cabinet.gold.includes(cabinet.equipped)) return false;
  cabinet.foil = on;
  return write(cabinet);
}

export function equipTrophy(id: CupId | null) {
  const cabinet = read();
  if (id !== null && !cabinet.owned.includes(id)) return false;
  cabinet.equipped = id;
  return write(cabinet);
}

export function resumeCup(id: CupId) {
  const run = read().active[id];
  return run ? { ...run, round: run.finishes.length + 1 } : null;
}

export function enterCup(id: CupId, build: Build, mode: string, resume = false): CupRun {
  const active = read().active[id];
  if (active && resume) return active;
  return {
    id,
    mode,
    driver: build.driver,
    kart: build.kart,
    seed: Math.floor(Math.random() * 2 ** 32),
    finishes: [],
    karts: kartsOut(),
    replaces: active && slot(active),
  };
}

function slot(run: CupRun) {
  return [run.seed, run.driver, run.kart, run.mode, ...run.finishes].join(".");
}

export const cupGrid = (run: CupRun) => grid(run, mulberry32(run.seed), rosterOf(run.karts));

// The old fixed grid handicap made the front-left starter fastest in every
// leg. Keep the pack near its previous mean but vary the advantage by district.
// These bonuses depend only on the route and rig, never on the human's pace.
export function cupCruise(run: CupRun, rival: Build) {
  const spec = tune(rival);
  const top = (spec.maxSpeed - 29) / 2;
  const launch = (spec.acceleration - 14.3) / 3;
  const turn = (spec.turnRate - 1.7) / 0.2;
  const mass = (spec.mass - 105) / 32;
  let advantage = 0;
  switch (cupTrack(run)) {
    case "tokyo":
      advantage = 0.74 * turn + 0.51 * launch;
      break;
    case "roof":
      advantage = 0.92 * top - 0.34 * mass;
      break;
    case "metro":
      advantage = 0.75 * mass + 0.43 * launch;
      break;
    case "yuzu":
      advantage = 0.68 * launch + 0.52 * mass;
      break;
    case "onsen":
      advantage = 0.95 * turn - 0.24 * mass;
      break;
    case "press":
      advantage = 0.84 * top + 0.46 * launch;
      break;
    case "ice":
      // Nimble and light builds reverse the slide through the syrup fins.
      advantage = 0.85 * turn - 0.36 * mass;
      break;
    case "loom":
      // The long gap rewards launch speed and a light glider.
      advantage = 0.86 * top - 0.28 * mass;
      break;
    case "tilt":
      // The moving ball lanes favour a fast recovery after contact.
      advantage = 0.95 * launch + 0.22 * mass;
      break;
  }
  return 23.55 + Math.max(-1.35, Math.min(1.35, advantage));
}
export const cupTrack = (run: CupRun) => definition(run.id).tracks[run.finishes.length];

// The game loads each district in a fresh document. Carry a fallback finish
// order in the fragment only when a storage write failed. An unsaved tour
// can continue racing but cannot manufacture a saved podium by editing a URL.
export function cupURL(href: string, run: CupRun, saved = true) {
  const url = new URL(href);
  url.hash = saved ? "" : "standings=" + run.finishes.join(".");
  url.search = new URLSearchParams({
    cup: run.id,
    field: String(run.seed),
    round: String(run.finishes.length + 1),
    track: cupTrack(run),
    course: run.mode,
    driver: String(run.driver),
    kart: String(run.kart),
    start: "1",
  }).toString();
  if (run.karts) url.searchParams.set("karts", String(run.karts));
  if (run.replaces) url.searchParams.set("replaces", run.replaces);
  return url;
}

export function currentCup(url: URL, build: Build, track: string, mode: string) {
  const q = url.searchParams;
  const cup = cups.find((c) => c.id === q.get("cup"));
  if (!cup || q.get("trial") === "1" || q.get("start") !== "1" || !q.has("field")) return;
  const seed = Number(q.get("field")),
    round = Number(q.get("round"));
  if (!index(seed, 2 ** 32) || !index(round - 1, cup.tracks.length) || track !== cup.tracks[round - 1])
    return;
  const run: CupRun = { ...build, id: cup.id, mode, seed, finishes: [] };
  if (q.has("karts")) run.karts = rosterOf(Number(q.get("karts")));
  if (round === 1) {
    run.replaces = q.get("replaces") ?? undefined;
    return { run, saved: true };
  }
  const progress = new URLSearchParams(url.hash.slice(1)).get("standings");
  if (progress) {
    run.finishes = progress.split(".");
    if (run.finishes.length === round - 1 && valid(run, cup.id)) return { run, saved: false };
    return;
  }
  const prior = read().active[cup.id];
  if (
    prior &&
    prior.seed === seed &&
    prior.driver === build.driver &&
    prior.kart === build.kart &&
    prior.mode === mode &&
    prior.finishes.length === round - 1
  )
    return { run: prior, saved: true };
}

function total(run: CupRun, i: number) {
  return run.finishes.reduce((sum, line) => sum + points[line.indexOf(String(i))], 0);
}

// The starting grid is never used to break a tie in points already earned.
// Show the strongest rival over the completed rounds, including on resume.
export function cupBrief(run: CupRun, goal?: string) {
  const cup = definition(run.id);
  const leg = run.finishes.length;
  let leader = 1;
  const last = run.finishes[leg - 1];
  if (last) {
    for (let i = 2; i < names.length; i++) {
      const delta = total(run, i) - total(run, leader);
      if (delta > 0 || (delta === 0 && last.indexOf(String(i)) < last.indexOf(String(leader)))) leader = i;
    }
  }
  return {
    series: cup.name,
    goal,
    round: leg + 1,
    rounds: cup.tracks.length,
    district: cupTrack(run),
    bank: total(run, 0),
    rival: last ? { name: names[leader], points: total(run, leader) } : null,
  };
}

// Running order at the instant the player takes the flag. If two racers
// share the same finish tick, the existing race HUD gives the player priority.
export function cupOrder(player: Competitor, bots: Competitor[]) {
  return [player, ...bots]
    .map((racer, i) => ({ racer, i }))
    .sort((a, b) => order(a.racer, b.racer))
    .map(({ i }) => i)
    .join("");
}

// Project a podium cut live from the actual order, with zero per-frame arrays.
// A tie goes to the better finisher in this race, as on the printed results.
export function liveCupRank(run: CupRun) {
  const bank = names.map((_, i) => total(run, i));
  return (player: Competitor, bots: Competitor[], rank: number) => {
    const mine = bank[0] + points[rank - 1];
    let place = 1;
    for (let i = 0; i < bots.length; i++) {
      let ahead = Number(order(player, bots[i]) <= 0);
      for (let j = 0; j < bots.length; j++) {
        const delta = order(bots[j], bots[i]);
        if (delta < 0 || (delta === 0 && j < i)) ahead++;
      }
      const other = bank[i + 1] + points[ahead];
      if (other > mine || (other === mine && ahead < rank - 1)) place++;
    }
    return place;
  };
}

export function cupStandings(run: CupRun): CupResult["rows"] {
  const line = run.finishes.at(-1);
  return names
    .map((name, i) => {
      const gained = line ? points[line.indexOf(String(i))] : 0;
      return { name, player: i === 0, points: total(run, i), gained };
    })
    .sort((a, b) => b.points - a.points || b.gained - a.gained);
}

export function settleCup(active: { run: CupRun; saved: boolean }, player: Competitor, bots: Competitor[]) {
  const { run } = active;
  if (player.finish === null || bots.length !== rivals.length || !cupTrack(run)) return;
  const finishes = [...run.finishes, cupOrder(player, bots)];
  const round = finishes.length;
  const rows = cupStandings({ ...run, finishes });
  const result: CupResult = { id: run.id, round, rows, saved: false };
  const spec = definition(run.id);
  const next = round < spec.tracks.length ? { ...run, finishes } : undefined;
  if (next) delete next.replaces;
  const cabinet = read();
  const prior = cabinet.active[run.id];
  // An old round left open in another tab mustn't replace newer progress.
  const expected = run.finishes.length ? slot(run) : run.replaces;
  const current = (prior && slot(prior)) === expected;
  if (active.saved && current) {
    const prize = !next && rows.slice(0, 3).some((row) => row.player) && !cabinet.owned.includes(run.id);
    const gold = !next && rows[0].player && !cabinet.gold.includes(run.id);
    if (prize) cabinet.owned.push(run.id);
    if (gold) cabinet.gold.push(run.id);
    if (next) cabinet.active[run.id] = next;
    else delete cabinet.active[run.id];
    result.saved = write(cabinet);
    if (prize && result.saved) result.trophy = spec.trophy;
    if (gold && result.saved) result.gold = true;
  }
  return { result, next };
}
