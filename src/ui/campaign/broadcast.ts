import { trails } from "../../game/economy/trails";
import { loadout, applyTune } from "../../game/campaign/workshop";
import { loadLoadout } from "../../game/kartParts";
import type { StoryState } from "../../game/campaign/state";
import { cups, cupStandings, type CupId } from "../../game/simulation/cups";
import { courses } from "../../game/simulation/grandPrix";
import { chassis, drivers, tune, type Build } from "../../game/simulation/roster";
import { patch, ticketMap, tickets } from "../screens/stamps";
import { gearArt } from "../screens/cupArt";
import { lapClock } from "../hud/tapeHud";
import { broadcast, callBack } from "./voices";
import { channel, cut, episode, go, key, ordinal, preview, signal, storyCircuits, type Frame } from "./deck";

function gap(s: StoryState) {
  if (!s.run.finishes.length) return cut(s.run.id);
  const rows = cupStandings(s.run);
  const pos = rows.findIndex((r) => r.player);
  const delta = rows[pos].points - rows[Number(pos === 0)].points;
  const amount = Math.abs(delta) + (Math.abs(delta) === 1 ? " pt" : " pts");
  return `${ordinal(pos + 1)} · ${!delta ? "tied on points" : amount + (delta > 0 ? " clear" : " back")}`;
}

const role = (name: string) => `<div class="fm-role">${name}</div>`;
const buildLabel = ({ driver, kart }: Build) => `${drivers[driver].name} · ${chassis[kart].name}`;

export interface FinishIssue {
  action: "race" | "save" | "reload";
  text: string;
}

export function briefing(s: StoryState, issue?: FinishIssue): Frame {
  const { run, active } = s;
  const { route, number, cup } = episode(run);
  const air = broadcast(route.id, drivers[run.driver].name);
  const goal = trails.find((t) => t.track === route.id)!;
  const editable = !run.finishes.length && !active;
  const kit = active?.loadout ?? loadout(s.workshop);
  const setting = kit.ability ? `${kit.ability} ${kit.rank}` : "No ability";
  const badge = s.stamps.includes(route.id) ? "Stamped" : "Optional stamp";
  const prefix = issue ? { race: "Time out", save: "Finish on hold", reload: "Tape changed" }[issue.action]
    : active ? "Race on hold" : !number ? "Cancellation slip · Seat 08" : `Grid call · ${run.mode}`;
  const next = issue ? { race: "Race again", save: "Retry save", reload: "Load latest" }[issue.action]
    : active ? "Restart race" : !number ? "Race Tokyo" : "Start race";
  const details = active
    ? "Your grid and fitted parts are saved. Restart this race or release the grid to change your setup."
    : air.scene;
  return {
    preview: { item: "cassette" },
    picture: channel(run.id, number) + preview + signal(air.voice, air.line, "", s.scratches),
    paper: `${role(prefix)}
      <h1>${route.name}</h1>
      <div class="fm-cut">${gap(s)}${run.finishes.length ? " · " + cut(cup.id) : ""}</div>
      ${issue ? '<p class="fm-hold" role="alert"></p>' : `<p>${details}</p>`}
      <div class="fm-goal">${ticketMap(route.id)}<div><small>${badge}</small>${goal.goal}</div></div>
      <div class="fm-loadout">${buildLabel(run)} · ${setting}</div>`,
    controls: `${key("tapes", "Tape log")}${run.finishes.length ? key("scores", "Standings") : ""}
      ${active ? (!issue || issue.action === "race" ? key("abandon", "Refit") : "") : editable ? key("build", "Change ride") : ""}
      ${go("race", next)}`,
  };
}

const cleared = {
  pirate: "Licence stamped. Tick hands you a spool of applause. Pick a free ability.",
  fold: "The press prints the missing names across the podium. Mica slips you the receiver. ‘Get them on air.’",
  rip: "Tick bends a spare antenna into a crown. Eight karts idle below the mic. The switchboard is yours.",
};

export function results(s: StoryState): Frame {
  const r = s.last!;
  const { run, workshop } = s;
  const { route, number, cup } = episode(run, true);
  const won = r.place < r.mica;
  const radio = callBack(route.id, drivers[run.driver].name, r);
  const final = run.finishes.length === 3;
  const prize = r.parcel && workshop.parcels.includes(r.parcel);
  const status = !final ? "Finish slip" : r.rewind ? "Off air" : s.champion && run.id === "rip" ? "Champion" : "Cup clear";
  const lead = r.gap ? `${r.gap} point${r.gap > 1 ? "s" : ""} short.` : "Lost on the last finish tiebreak.";
  const missed = `${lead} ${cut(cup.id)} to qualify. Rewind with the same gear or rerun for free.`;
  const pay = r.earned ? `+${r.earned} rivets` : "Prize already paid";
  const receipt = r.parcel ? (prize ? "Sealed matchbox" : "Matchbox opened") : "";
  const next = final ? s.champion ? "On air" : "Next cup" : "Next race";
  const points = r.rows[r.rank - 1].points;
  const quote = r.rewind ? `${drivers[run.driver].name}, when we get that signal back, I’ll…` : radio.line;
  return {
    picture: `${channel(run.id, number)}
      <div class="fm-place">${ordinal(r.place)}<small>${lapClock(r.time)} · ${route.name}</small></div>
      ${signal("Mica", quote, ` · ${ordinal(r.mica)}${won ? " · +1 scratch" : ""}`, s.scratches)}`,
    paper: `${role(status)}
      <h1>${ordinal(r.rank)} in cup</h1>
      <div class="fm-cut">${points} ${points === 1 ? "pt" : "pts"} · +${r.rows[r.rank - 1].gained} this race</div>
      <p>${r.rewind ? missed : final ? cleared[run.id] : won
        ? "Mica scores a line on the volume wheel. The stolen hearing aid now carries " + s.scratches + (s.scratches === 1 ? " notch." : " notches.")
        : "Mica beats you to the line. The volume wheel escapes without a scratch."}</p>
      ${r.stamp ? `<div class="fm-stamp">Stamped · ${radio.scene}</div>` : ""}
      <div class="fm-pay">${pay}${receipt ? " · " + receipt : ""}</div>`,
    controls: `${key("scores", "Standings")}
      ${s.champion && r.rewind ? key("advance", "End replay") : run.id === "pirate" && final ? key("abilities", "Abilities") : prize ? key("parcels", "Matchbox") : key("parts", "Fit parts")}
      ${r.rewind ? key("rematch", "Rerun cup") + go("rewind", "Rewind final") : go("advance", next)}`,
  };
}

export function standings(s: StoryState): Frame {
  const { run } = s;
  const { number, cup } = episode(run, !!s.last);
  const rows = cupStandings(run);
  return {
    picture: channel(run.id, number) + preview + signal("Tick", "A tie goes to whoever finished ahead in the latest race."),
    preview: { item: "cassette" },
    paper: `${role(cup.name)}
      <h2>Standings</h2>
      <div class="fm-cut">${cut(cup.id)} · Round ${run.finishes.length} / 3</div>
      <table class="fm-rows"><thead><tr><th>Rank</th><th>Driver</th><th>Race</th><th>Cup</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr class="${r.player ? "fm-me" : ""}"><td>${i + 1}</td>
        <td>${r.player ? drivers[run.driver].name + " (you)" : r.name}</td><td>+${r.gained}</td><td>${r.points}</td></tr>`).join("")}
      </tbody></table>`,
    controls: go("home", "Back to tape"),
  };
}

export function buildPicker(s: StoryState, choice: Build): Frame {
  const { driver, kart } = choice;
  const spec = applyTune(tune({ ...choice, gear: loadLoadout(choice.kart) }), loadout(s.workshop));
  return {
    picture: channel(s.run.id, episode(s.run).number) + preview + signal("Tick", "Your gear travels with you. Swap rides between cups."),
    preview: { item: "kart", paint: s.workshop.paint ?? undefined },
    paper: `${role("Tab 13 · Crew call")}
      <h2>Choose a ride</h2>
      <div class="fm-ride">${key("driver-prev", "‹", "", 'aria-label="Previous driver"')}
        ${patch("driver", driver)}<div><small>${drivers[driver].role}</small>${drivers[driver].name}</div>
        ${key("driver-next", "›", "", 'aria-label="Next driver"')}</div>
      <div class="fm-ride">${key("kart-prev", "‹", "", 'aria-label="Previous kart"')}
        ${patch("kart", kart)}<div><small>Chassis</small>${chassis[kart].name}</div>
        ${key("kart-next", "›", "", 'aria-label="Next kart"')}</div>
      <div class="fm-spec">${spec.acceleration.toFixed(2)} m/s² · ${spec.turnRate.toFixed(2)} rad/s · ${spec.maxSpeed.toFixed(1)} m/s top</div>`,
    controls: key("home", "Cancel") + go("set-build", "Sign on"),
  };
}

export function tapeLog(s: StoryState, track: number): Frame {
  const here = episode(s.run, !!s.last);
  const route = storyCircuits[track];
  const cup = cups[Math.floor(track / 3)];
  const air = broadcast(route.id, drivers[s.run.driver].name);
  const trackList = storyCircuits.map((c, i) => {
    const unlocked = s.champion || i <= here.number || s.paid.includes("rookie." + c.id);
    const stamped = s.stamps.includes(c.id);
    return key("play-" + i, `${ticketMap(c.id)} <span>${i + 1}. ${unlocked ? c.name : "Off air"}</span>${stamped ? "<b>Stamped</b>" : ""}`,
      "", unlocked ? `aria-pressed="${track === i}"` : "disabled");
  }).join("");
  return {
    picture: channel(cup.id, track) + `<p class="fm-story">${air.scene}</p>` + signal(air.voice, air.line, "", s.scratches),
    paper: `${role(s.stamps.length + " / 9 stamps · " + s.scratches + " scratches")}
      <h2>Tape log</h2><div class="fm-list">${trackList}</div>`,
    controls: key("home", "Back to tape") + (s.champion && !s.active ? key("replays", "Rematch") : "") + go("air", "Replay scene"),
  };
}

export function recording(s: StoryState, track: number): Frame {
  const route = storyCircuits[track];
  const air = broadcast(route.id, drivers[s.run.driver].name);
  const goal = trails.find((t) => t.track === route.id)!;
  const stamped = s.stamps.includes(route.id);
  return {
    preview: { item: "cassette" },
    picture: channel(cups[Math.floor(track / 3)].id, track) + preview + signal(air.voice, air.line, "", s.scratches),
    paper: `${role("Tape log · Playback")}
      <h1>${route.name}</h1>
      <p>${air.scene}</p>
      <div class="fm-goal">${ticketMap(route.id)}<div><small>${stamped ? "Stamped" : "Optional stamp"}</small>${goal.goal}</div></div>
      <p class="fm-fine">${tickets[route.id].tip}</p>`,
    controls: key("tapes", "Tape log") + go("home", "Back to race"),
  };
}

export function credits(s: StoryState): Frame {
  return {
    picture: channel("rip", 8) + preview + signal("Tick", `Look who's got a delivery for us, ${drivers[s.run.driver].name}.`),
    preview: { item: "badge", color: 0xffd12e },
    paper: `${role("Last seat on the night run")}
      <h1>Eight channels</h1>
      <p>You snap the seal. ‘Channel one, you’re on.’ Then two. Then all eight. The kid in the sorting room says hello.</p>
      <div class="fm-cut">Pit crew · Tick &nbsp; / &nbsp; Radio · Mica &nbsp; / &nbsp; Champion · ${drivers[s.run.driver].name}</div>
      <p class="fm-stamp">Cancellation slip · Seat 08<br>Courier · Pip &nbsp; / &nbsp; Report to Tab 13</p>`,
    controls: key("tapes", "Tape log") + key("scores", "Standings") + go("replays", "Rematch"),
  };
}

export function rematches(id: CupId, mode: string): Frame {
  const cup = cups.find((c) => c.id === id)!;
  return {
    picture: `<div class="fm-emblem">${gearArt(id, true)}</div>` + signal("Mica", "Pro and Elite pay five rivets per race on a fresh run. A rewind pays once."),
    paper: `${role("Champion’s frequency")}
      <h2>Rematch</h2>
      <div class="fm-modes">${courses.map((c) => key("mode-" + c.id, c.name, "", `aria-pressed="${mode === c.id}"`)).join("")}</div>
      <div class="fm-list">${cups.map((c) => key("cup-" + c.id, gearArt(c.id) + c.name, "", `aria-pressed="${c.id === id}"`)).join("")}</div>
      <div class="fm-cut">${cut(cup.id)}</div>`,
    controls: go("replay", "Load cup"),
  };
}
