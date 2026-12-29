import { loadSettings } from "../../game/settings";

// The sounds of the lift: a ratchet, a clunk, a rattle can. Synthesised, a few
// milliseconds each, so nothing is downloaded. The sound switch in the settings
// silences them together with everything else.

let desk: { context: AudioContext; out: GainNode; hiss: AudioBuffer } | undefined;
function open() {
  if (typeof AudioContext === "undefined" || !loadSettings().engineAudio) return;
  if (!desk) {
    const context = new AudioContext();
    const out = context.createGain();
    out.gain.value = 0.32;
    out.connect(context.destination);
    const hiss = context.createBuffer(1, context.sampleRate * 0.5, context.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    desk = { context, out, hiss };
  }
  void desk.context.resume().catch(() => {});
  return desk;
}

type Desk = NonNullable<typeof desk>;
function noise({ context, out, hiss }: Desk, at: number, length: number, pitch: number, sharp: number, loud: number) {
  const source = context.createBufferSource(),
    band = context.createBiquadFilter(),
    gain = context.createGain();
  source.buffer = hiss;
  band.type = "bandpass";
  band.frequency.value = pitch;
  band.Q.value = sharp;
  gain.gain.setValueAtTime(loud, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  source.connect(band).connect(gain).connect(out);
  source.start(at, Math.random() * 0.2, length + 0.02);
}
function tone({ context, out }: Desk, at: number, length: number, from: number, to: number, loud: number, type: OscillatorType) {
  const source = context.createOscillator(),
    gain = context.createGain();
  source.type = type;
  source.frequency.setValueAtTime(from, at);
  source.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(loud, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  source.connect(gain).connect(out);
  source.start(at);
  source.stop(at + length + 0.02);
}

/** Five quick clicks, then the kart lands. `after` is the length of the hop. */
export function playFit(after: number, rare: boolean) {
  const d = open();
  if (!d) return;
  const now = d.context.currentTime + 0.01;
  for (let i = 0; i < 5; i++) noise(d, now + (i * after) / 5.6, 0.028, 2600 + i * 260, 6, 1.3);
  const land = now + after;
  tone(d, land, 0.17, 165, 46, 1.1, "sine");
  noise(d, land, 0.09, 700, 1.2, 1.1);
  tone(d, land + 0.012, 0.32, 1240, 1190, 0.12, "triangle");
  // Something special rings after itself.
  if (rare) [1568, 2093, 2637].forEach((f, i) => tone(d, land + 0.09 + i * 0.07, 0.4, f, f, 0.13, "triangle"));
}
/** Shake, shake, psst. */
export function playSpray() {
  const d = open();
  if (!d) return;
  const now = d.context.currentTime + 0.01;
  noise(d, now, 0.03, 3400, 9, 1);
  noise(d, now + 0.075, 0.03, 3000, 9, 1);
  noise(d, now + 0.17, 0.26, 5200, 0.8, 0.4);
}
/** A shuffle runs the ratchet down before it lands. */
export function playShuffle(after: number) {
  const d = open();
  if (!d) return;
  const now = d.context.currentTime + 0.01;
  for (let i = 0; i < 12; i++) noise(d, now + after * (i / 12) ** 1.5, 0.024, 3600 - i * 120, 7, 1.1);
  tone(d, now + after, 0.22, 190, 42, 1.2, "sine");
  noise(d, now + after, 0.12, 620, 1, 1.2);
}
export function hushRack() {
  void desk?.context.suspend().catch(() => {});
}
