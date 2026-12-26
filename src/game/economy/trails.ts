import { laps } from "../simulation/grandPrix";

// A trail is tied to the district that issues it. After winning it the player
// can fit it to any kart, including one wearing a different district's paint.
export const trails = [
  {
    track: "tokyo",
    name: "Bone Rush",
    goal: "Release two drift boosts",
    inks: ["#ff2866", "#fff5cc", "#ff94da"],
  },
  {
    track: "roof",
    name: "Beat Skip",
    goal: "Land clean on the high deck",
    inks: ["#9558ff", "#c4ff0d", "#ecfcff"],
  },
  {
    track: "metro",
    name: "Rail Punch",
    goal: "Release a drift boost underwater",
    inks: ["#0fe7d5", "#ff881f", "#fff3c4"],
  },
  {
    track: "yuzu",
    name: "Peel Out",
    goal: "Do a glider trick and land clean",
    inks: ["#ff7616", "#ffe43d", "#f4fff2"],
  },
  {
    track: "onsen",
    name: "Koi Thread",
    goal: "Hit all three gold gates in one dive",
    inks: ["#fa3e1d", "#ffbe27", "#f9fbff"],
  },
  {
    track: "press",
    name: "Panel Riot",
    goal: "Ink all three strips on one lap",
    inks: ["#ff2494", "#12f7fa", "#ffe12b"],
  },
  {
    track: "ice",
    name: "Razor Flake",
    goal: "Release two drifts on the ice",
    inks: ["#72f7ff", "#ff276e", "#fff2b9"],
  },
  {
    track: "loom",
    name: "Kite Bite",
    goal: "Snag both sail ribbons on one glide.",
    inks: ["#ff4328", "#ffd024", "#71e9ff"],
  },
  {
    track: "tilt",
    name: "Extra Ball",
    goal: "Graze two pinballs in one lap.",
    inks: ["#ff5118", "#ffda3b", "#c6efff"],
  },
  {
    track: "maki",
    name: "Salmon Tail",
    goal: "Ride both express lanes in one lap",
    inks: ["#ff5a43", "#bdfb42", "#fff6d8"],
  },
] as const;

interface TrailLocker {
  owned: string[];
  equipped: string | null;
}

const key = "antcarts:trails";

export function loadTrails(): TrailLocker {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "null");
    if (Array.isArray(raw?.owned)) {
      // Preserve the order earned for the Pit Shop. Sorting by district here
      // put fresh unlocks out of sight when the rack was taller than a phone.
      const owned = [...new Set<unknown>(raw.owned)].filter(
        (key): key is string => typeof key === "string" && trails.some((t) => t.track === key),
      );
      return { owned, equipped: owned.includes(raw.equipped) ? raw.equipped : null };
    }
  } catch {
    // The game remains playable if browser storage is disabled or corrupt.
  }
  return { owned: [], equipped: null };
}

function save(locker: TrailLocker) {
  try {
    localStorage.setItem(key, JSON.stringify(locker));
    return true;
  } catch {
    return false;
  }
}

export function equipTrail(track: string | null): boolean {
  const locker = loadTrails();
  if (track !== null && !locker.owned.includes(track)) return false;
  locker.equipped = track;
  return save(locker);
}

// Called at the finish line in both Grand Prix and Time Trial. Never award
// for a partial run or claim an unlock if the browser refused the write.
export function settleTrail(track: string, completed: number, met: boolean) {
  const trail = trails.find((item) => item.track === track);
  if (!trail) return {};
  const locker = loadTrails();
  if (locker.owned.includes(track)) return {};
  if (met && completed >= laps) {
    locker.owned.push(track);
    return save(locker) ? { trailPrize: trail.name } : { trailGoal: "Storage full or blocked" };
  }
  return { trailGoal: met ? "Finish three laps before time runs out" : trail.goal };
}
