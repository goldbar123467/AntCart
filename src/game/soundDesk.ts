import { loadSettings } from "./settings";

// One small mixing desk for sounds that are made of numbers and not of files.
// main.ts keeps the desk for the engine, the music and the samples. This one only
// opens when the first of these sounds is wanted, and obeys the same switch.

export interface Desk {
  context: BaseAudioContext;
  out: AudioNode;
  hiss: AudioBuffer;
}
/** Half a second of noise is enough for everything here. */
export function hissOn(context: BaseAudioContext): AudioBuffer {
  const hiss = context.createBuffer(1, Math.ceil(context.sampleRate * 0.5), context.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return hiss;
}

let live: { context: AudioContext; hiss: AudioBuffer } | undefined;
/** Runs `play` if sound is on. A browser that has not been touched yet keeps the
 * desk shut, and a sound that would come too late is left out. */
export function atDesk(volume: number, play: (desk: Desk, now: number) => void): void {
  if (typeof AudioContext === "undefined" || !loadSettings().engineAudio) return;
  live ??= (() => {
    const context = new AudioContext();
    return { context, hiss: hissOn(context) };
  })();
  const { context, hiss } = live;
  const asked = performance.now();
  void context.resume().then(() => {
    if (performance.now() - asked > 200) return;
    const out = context.createGain();
    out.gain.value = volume;
    out.connect(context.destination);
    play({ context, out, hiss }, context.currentTime + 0.01);
    // Nothing here lasts longer. The nodes go with it.
    setTimeout(() => out.disconnect(), 2500);
  }).catch(() => {});
}
export function shutDesk(): void {
  void live?.context.suspend().catch(() => {});
}

export function noise({ context, out, hiss }: Desk, at: number, length: number, pitch: number, sharp: number, loud: number, to = pitch) {
  const source = context.createBufferSource(),
    band = context.createBiquadFilter(),
    gain = context.createGain();
  source.buffer = hiss;
  source.loop = true;
  band.type = "bandpass";
  band.frequency.setValueAtTime(pitch, at);
  band.frequency.exponentialRampToValueAtTime(to, at + length);
  band.Q.value = sharp;
  gain.gain.setValueAtTime(loud, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  source.connect(band).connect(gain).connect(out);
  source.start(at, Math.random() * 0.2);
  source.stop(at + length + 0.02);
}
export function tone({ context, out }: Desk, at: number, length: number, from: number, to: number, loud: number, type: OscillatorType) {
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
