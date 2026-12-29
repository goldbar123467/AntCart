import { loadSettings } from "../../game/settings";

// A spray can: the little ball that rattles when you take it, and the hiss. Made
// from noise, so nothing is downloaded. The sound switch silences it.

let desk: { context: AudioContext; out: GainNode; noise: AudioBuffer } | undefined;
function open() {
  if (typeof AudioContext === "undefined" || !loadSettings().engineAudio) return;
  if (!desk) {
    const context = new AudioContext();
    const out = context.createGain();
    out.gain.value = 0.3;
    out.connect(context.destination);
    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    desk = { context, out, noise };
  }
  void desk.context.resume().catch(() => {});
  return desk;
}
function burst(at: number, length: number, pitch: number, sharp: number, loud: number) {
  const { context, out, noise } = desk!;
  const source = context.createBufferSource(), band = context.createBiquadFilter(), gain = context.createGain();
  source.buffer = noise;
  band.type = "bandpass";
  band.frequency.value = pitch;
  band.Q.value = sharp;
  gain.gain.setValueAtTime(loud, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  source.connect(band).connect(gain).connect(out);
  source.start(at, Math.random() * 0.5, length + 0.02);
}
/** Shake it. The ball hits both ends of the can. */
export function rattle(times = 5) {
  if (!open()) return;
  const now = desk!.context.currentTime + 0.01;
  for (let i = 0; i < times; i++) {
    const at = now + i * 0.082 + Math.random() * 0.014;
    burst(at, 0.03, i % 2 ? 2700 : 3500, 14, 2.2);
    burst(at + 0.004, 0.06, i % 2 ? 1150 : 1450, 9, 0.8);
  }
}
/** A sticker goes on: slap, and the paper comes off. */
export function slap() {
  if (!open()) return;
  const now = desk!.context.currentTime + 0.01;
  burst(now, 0.07, 420, 1, 2.4);
  burst(now + 0.09, 0.16, 4200, 1.2, 0.35);
}
let flow: { source: AudioBufferSourceNode; band: BiquadFilterNode; gain: GainNode } | undefined;
/** Hiss while the cap is down. A thin cap whistles higher than a fat one. */
export function hiss(radius: number) {
  if (!open()) return;
  hush();
  const { context, out, noise } = desk!;
  const source = context.createBufferSource(), band = context.createBiquadFilter(), gain = context.createGain();
  source.buffer = noise;
  source.loop = true;
  band.type = "bandpass";
  band.frequency.value = 7600 - Math.min(0.12, radius) * 32000;
  band.Q.value = 0.7;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.5, context.currentTime + 0.035);
  source.connect(band).connect(gain).connect(out);
  source.start(0, Math.random() * 0.5);
  flow = { source, band, gain };
}
export function hush() {
  if (!flow || !desk) return;
  const { source, gain } = flow;
  const now = desk.context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(0, now, 0.025);
  source.stop(now + 0.2);
  flow = undefined;
}
export function closeSound() {
  hush();
  void desk?.context.suspend().catch(() => {});
}
