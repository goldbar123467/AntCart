import { atDesk, noise, tone, type Desk } from "../game/soundDesk";

// What a part has to say when its kart boosts. Short, quiet and under the music.
// The boost itself has its own sound, so these come a breath later, and only from
// the player's kart. `tilt` is a small random detune: nobody laughs twice at
// exactly the same raspberry.

type Voice = (desk: Desk, now: number, tilt: number) => void;

/** A reed that is switched on and off by a slower one, through a dull pipe. */
function flutter(
  { context, out }: Desk, now: number,
  { from, to, beat, length, loud, dull }: { from: number; to: number; beat: [number, number]; length: number; loud: number; dull: number },
) {
  const reed = context.createOscillator(),
    lips = context.createOscillator(),
    depth = context.createGain(),
    chop = context.createGain(),
    pipe = context.createBiquadFilter(),
    gain = context.createGain();
  reed.type = "sawtooth";
  reed.frequency.setValueAtTime(from, now);
  reed.frequency.exponentialRampToValueAtTime(to, now + length);
  lips.type = "triangle";
  lips.frequency.setValueAtTime(beat[0], now);
  lips.frequency.linearRampToValueAtTime(beat[1], now + length);
  chop.gain.value = 0.5;
  depth.gain.value = 0.5;
  lips.connect(depth).connect(chop.gain);
  pipe.type = "lowpass";
  pipe.frequency.value = dull;
  pipe.Q.value = 3;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(loud, now + 0.03);
  gain.gain.setValueAtTime(loud, now + length * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.001, now + length);
  reed.connect(chop).connect(pipe).connect(gain).connect(out);
  for (const o of [reed, lips]) {
    o.start(now);
    o.stop(now + length + 0.02);
  }
}

export const partVoices: Record<string, Voice> = {
  // A polite raspberry. It tries to hold back, and does not manage to.
  whoopee: (d, now, k) => {
    flutter(d, now, { from: 118 * k, to: 74 * k, beat: [31, 17], length: 0.5, loud: 0.8, dull: 620 });
    noise(d, now, 0.4, 420, 1.2, 0.25, 260);
    flutter(d, now + 0.56, { from: 96 * k, to: 132 * k, beat: [24, 30], length: 0.1, loud: 0.6, dull: 700 });
  },
  // Two words nobody asked for, out of a tin horn.
  megaphone: (d, now, k) => {
    for (const [at, from, to, length] of [[0, 330, 250, 0.13], [0.17, 390, 210, 0.24]] as const) {
      flutter(d, now + at, { from: from * k, to: to * k, beat: [70, 62], length, loud: 0.75, dull: 1700 });
      noise(d, now + at, length, 1500, 3, 0.35);
    }
    tone(d, now + 0.44, 0.12, 2300, 2350, 0.07, "sine");
  },
  // The blower rolls out, holds its one note, and gives up.
  horn: (d, now, k) => {
    flutter(d, now, { from: 392 * k, to: 466 * k, beat: [46, 52], length: 0.42, loud: 0.6, dull: 2100 });
    noise(d, now, 0.42, 3000, 0.8, 0.12);
    tone(d, now + 0.42, 0.16, 440 * k, 190 * k, 0.22, "sawtooth");
  },
  // Steam first, and the whistle only when it has nearly gone.
  espresso: (d, now, k) => {
    noise(d, now, 0.7, 3200, 0.7, 0.42, 6400);
    tone(d, now + 0.16, 0.5, 1750 * k, 2240 * k, 0.12, "sine");
    tone(d, now + 0.18, 0.48, 1765 * k, 2270 * k, 0.09, "sine");
    for (let i = 0; i < 4; i++) tone(d, now + i * 0.09, 0.06, 240 + i * 45, 420 + i * 60, 0.16, "sine");
  },
  foam: (d, now, k) => {
    noise(d, now, 0.38, 2600 * k, 0.6, 0.5, 900);
    noise(d, now + 0.04, 0.3, 5200, 1, 0.18, 2600);
    tone(d, now + 0.33, 0.1, 150 * k, 320 * k, 0.4, "sine");
  },
  // Five notes of its own. It is always in the middle of the tune.
  musicbox: (d, now, k) => {
    [1175, 1480, 1319, 1760, 1480].forEach((f, i) => {
      tone(d, now + i * 0.105, 0.5, f, f, 0.16, "sine");
      tone(d, now + i * 0.105, 0.09, f * 4.1 * k, f * 4.1 * k, 0.05, "sine");
    });
  },
  // The speakers rewind the good part.
  speaker: (d, now, k) => {
    tone(d, now, 0.2, 420 * k, 1900 * k, 0.16, "triangle");
    tone(d, now + 0.21, 0.22, 150, 52, 0.9, "sine");
    noise(d, now, 0.2, 1400, 2, 0.18, 4200);
  },
  plug: (d, now, k) => {
    for (const at of [0, 0.05, 0.13, 0.16, 0.27]) noise(d, now + at, 0.022, 4300 * k, 2, 0.7);
    flutter(d, now, { from: 100, to: 100, beat: [50, 50], length: 0.32, loud: 0.45, dull: 1300 });
  },
};

/** Once a part has spoken it holds its tongue for a while, in milliseconds. */
const MANNERS = 1400;
let last = -MANNERS;
/** The exhaust speaks first, and the engine only if the exhaust has nothing to say. */
export function speakUp(exhaust: string | null, engine: string | null): void {
  const voice = partVoices[exhaust ?? ""] ?? partVoices[engine ?? ""];
  // The stock foam is modest. A coffee pot behind it gets the word.
  const loudest = exhaust === "foam" && engine && partVoices[engine] ? partVoices[engine] : voice;
  if (!loudest || typeof performance === "undefined") return;
  const now = performance.now();
  if (now - last < MANNERS) return;
  last = now;
  const tilt = 0.94 + Math.random() * 0.12;
  atDesk(0.13, (desk, at) => loudest(desk, at + 0.09, tilt));
}
