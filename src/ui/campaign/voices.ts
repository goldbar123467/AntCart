import type { StoryResult } from "../../game/campaign/state";
import type { cups } from "../../game/simulation/cups";

type Route = (typeof cups)[number]["tracks"][number];

// Each side of a tape carries the recorded line, the delivery note and
// a memory from the driver's own optional request. Never imply a missed stunt.
const tracks = {
  tokyo: {
    voice: "Tick", line: "You brought me a vacant seat, @. Sit in it.",
    scene: "Tokyo, 2091. You’re a kid on night freight. Racer eight quit. Tick takes the slip and punches your courier badge.",
    stunt: "Two boosts. Even the dispatch bell rattled.",
  },
  roof: {
    voice: "Mica", line: "Keep up, @. Up here you can hear every kid they turned away.",
    scene: "The champion owns the only frequency that can call a racer to the grid. Mica tunes a stolen hearing aid to the roof antennas.",
    stunt: "Clean landing. The top deck shook.",
  },
  metro: {
    voice: "Tick", line: "That train runs on applause, @. Get close. I’m recording.",
    scene: "Tick shields a birthday candle with a paper umbrella. Two free hands weld a mic onto your kart. The last train dives under the city.",
    stunt: "Underwater drift. Heard it through the rails.",
  },
  yuzu: {
    voice: "Mica", line: "My brother’s on that list, @. Find the printing press.",
    scene: "Your new licence smells of citrus. On the back, a hundred names crossed out in yellow ink. A soda boat slips its moorings.",
    stunt: "A clean trick. The whole pier whistled.",
  },
  onsen: {
    voice: "Tick", line: "Hot water brings the names back, @. Try the gold gates.",
    scene: "Steam curls your licence. Names appear under the varnish. You recognise the quiet kid who sorts the dawn freight.",
    stunt: "All three gold gates in a single dive.",
  },
  press: {
    voice: "Mica", line: "Make the podium, @. I’ll feed your licence to the press.",
    scene: "One hundred spare names. Three spots under the cameras. Mica pries open the press with the tip of an antenna.",
    stunt: "Three inks on one lap. A perfect print.",
  },
  ice: {
    voice: "Tick", line: "Don’t drop that receiver, @. We’ve got the whole night shift on the line.",
    scene: "The champion cuts the feed. The ice mill hums on the same pitch. Beneath the syrup, a chorus of tiny voices counts you in.",
    stunt: "Two slides. We heard the ice split.",
  },
  loom: {
    voice: "Mica", line: "Look up, @. Those kites are carrying our signal.",
    scene: "The dawn crew ties a copper thread to every kite. One sails back with a note from the sorting room. ‘Can you hear me yet?’",
    stunt: "Both ribbons. Never touched the ground.",
  },
  tilt: {
    voice: "Tick", line: "Take the frequency, @. Then tell me who gets the next seat.",
    scene: "Under the scoreboard, one sealed microphone. The winner can call anyone to the grid. Seven other racers want a turn.",
    stunt: "Two grazes. The scoreboard rang twice.",
  },
} as const;

export function broadcast(route: Route, name: string) {
  const t = tracks[route];
  return { ...t, line: t.line.replace("@", name) };
}

// One recording for each actual outcome of the rivalry on this district.
const calls: Record<Route, [string, string]> = {
  tokyo: ["My radio’s got a scratch, @. Your name fits.", "Next time, @, make me look in the mirror."],
  roof: ["That’s one for you, @. The antennas saw it.", "I beat you up here, @. Clear as a bell."],
  metro: ["Had to turn you down, @. You’re louder than the train.", "I got there first, @. You got the licence."],
  yuzu: ["You beat me, @. My brother saw it from the pier.", "One for me, @. You owe me a soda."],
  onsen: ["I heard you pass, @. Even through the steam.", "Dry that badge, @. I’ll wait at the press."],
  press: ["Passing me on live TV, @? My brother loved it.", "I got the photo, @. You got the names."],
  ice: ["One more notch for you, @. The wheel’s freezing up.", "I beat you, @. Now help me thaw this thing."],
  loom: ["I chased your kite all the way, @.", "First of us to the wire, @. One race left."],
  tilt: ["You beat me, @. Take my channel. Make it count.", "I got here before you, @. What’s the total?"],
};

export function callBack(route: Route, name: string, r: StoryResult) {
  return {
    voice: "Mica",
    line: calls[route][r.place < r.mica ? 0 : 1].replace("@", name),
    scene: r.stamp ? tracks[route].stunt : "",
  };
}

// Hand-cut radio portraits. Tick welds with a striped birthday candle under
// a paper cocktail umbrella. The notched gain dial sits over Mica's jaw.
const tick = `
  <path fill="#401837" d="M29 53 11 28 2 28 18 22 39 49 53 45 60 20 77 12 68 23 62 51 82 53 74 69 77 89 60 106 31 105 16 93 8 76 14 61 2 48Z"/>
  <path fill="#ff552c" d="M25 53 48 41 71 52 69 83 65 95 35 101 16 85 16 61Z"/>
  <path fill="#ffbf25" d="m22 55 20-11 21 6-18 1-16 9Z"/>
  <path fill="#140823" d="M8 54 45 63 75 52 73 75 53 82 45 77 38 83 15 77ZM27 85 46 91 64 82 51 94 40 95Z"/>
  <path fill="#ffcf44" d="m14 59 28 8-4 11-18-4ZM48 67 70 57 68 72 53 77Z"/>
  <path fill="#feffed" d="m20 63 15 4-13 1ZM55 67 67 61 64 66ZM33 87 48 90 56 86 48 92Z"/>
  <path fill="#1af5fb" d="M3 87 23 100 16 93 40 103 64 98 44 112 23 109 27 116Z"/>
  <g stroke="#160d30" stroke-width="3">
    <path fill="#fff9d9" d="M85 81H99V113H85Z"/>
    <path fill="#ff7c03" d="M91 81Q76 74 92 52Q90 61 97 66Q103 75 91 81Z"/>
    <path d="M65 15 118 69M60 9 74 24" fill="none"/>
    <path fill="#f63078" d="M18 32 66 16 106 10 96 17 93 24 78 25 72 32 52 31 47 39 36 34Z"/>
  </g>
  <path fill="#ff3278" d="M87 94 97 84V91L87 101ZM87 110 97 100V107L92 111H87Z"/>
  <path fill="#ffecbb" d="M60 20 49 34 37 31ZM75 18 90 15 87 21 78 22ZM91 78Q85 74 92 67L96 74Z"/>`;

const mica = `
  <path fill="#101432" d="M60 34 73 12 103 4 84 17 76 34 118 18 97 46 111 53 92 88 53 109 20 89 15 70 2 48 25 51 17 32 38 37 35 24 13 11 43 18 49 36Z"/>
  <path fill="#6356ff" d="M23 37 48 43 99 27 81 48 99 45 87 77 64 93 49 101 30 88 20 68Z"/>
  <path fill="#18eef1" d="M29 42 50 49 92 31 73 49 103 36 76 60 25 57ZM30 87 46 95 64 91 50 101Z"/>
  <path fill="#0f0924" d="M6 50 46 64 91 42 65 76 46 83 27 78Z"/>
  <path fill="#ff357a" d="M18 58 44 69 42 76 31 73ZM50 69 81 52 61 74 51 76Z"/>
  <path fill="#fffdf3" d="M48 48 81 37 64 48 56 54ZM35 69 42 71 41 74ZM54 71 64 66 56 73ZM35 82 46 86 58 80 51 88 41 89Z"/>
  <g stroke="#160c2e" stroke-width="4">
    <path fill="#ffbf25" d="M79 67Q87 43 106 51L115 56 111 87 87 98 77 85Z"/>
    <circle cx="95" cy="72" r="15" fill="#fff9df"/>
    <circle cx="95" cy="72" r="9" fill="#ff4063"/>
    <path d="M88 77 102 68M91 91Q82 108 55 102" stroke-width="5" fill="none"/>
  </g>
  <path fill="#ffca25" d="M25 73 34 80 24 78ZM51 98 64 100 64 106 49 105Z"/>`;

export function portrait(voice: string, scratches = 0) {
  // Nine spaces around the receiver. Keep the full count in the tape log.
  const cuts = voice === "Mica" ? Array.from({ length: Math.min(9, scratches) }, (_, i) =>
    `<path transform="rotate(${i * 40 - 60} 95 72)" stroke="#150924" stroke-width="4" d="M95 51v11"/>`
  ).join("") : "";
  return `<svg viewBox="0 0 120 120" aria-hidden="true">${voice === "Mica" ? mica + cuts : tick}</svg>`;
}
