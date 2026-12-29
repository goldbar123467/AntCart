import { atDesk, noise, shutDesk, tone } from "../../game/soundDesk";

// The sounds of the lift: a ratchet, a clunk, a rattle can. Synthesised, a few
// milliseconds each, so nothing is downloaded.
const LOUD = 0.32;

/** Five quick clicks, then the kart lands. `after` is the length of the hop. */
export function playFit(after: number, rare: boolean) {
  atDesk(LOUD, (d, now) => {
    for (let i = 0; i < 5; i++) noise(d, now + (i * after) / 5.6, 0.028, 2600 + i * 260, 6, 1.3);
    const land = now + after;
    tone(d, land, 0.17, 165, 46, 1.1, "sine");
    noise(d, land, 0.09, 700, 1.2, 1.1);
    tone(d, land + 0.012, 0.32, 1240, 1190, 0.12, "triangle");
    // Something special rings after itself.
    if (rare) [1568, 2093, 2637].forEach((f, i) => tone(d, land + 0.09 + i * 0.07, 0.4, f, f, 0.13, "triangle"));
  });
}
/** Shake, shake, psst. */
export function playSpray() {
  atDesk(LOUD, (d, now) => {
    noise(d, now, 0.03, 3400, 9, 1);
    noise(d, now + 0.075, 0.03, 3000, 9, 1);
    noise(d, now + 0.17, 0.26, 5200, 0.8, 0.4);
  });
}
/** A shuffle runs the ratchet down before it lands. */
export function playShuffle(after: number) {
  atDesk(LOUD, (d, now) => {
    for (let i = 0; i < 12; i++) noise(d, now + after * (i / 12) ** 1.5, 0.024, 3600 - i * 120, 7, 1.1);
    tone(d, now + after, 0.22, 190, 42, 1.2, "sine");
    noise(d, now + after, 0.12, 620, 1, 1.2);
  });
}
export const hushRack = shutDesk;
