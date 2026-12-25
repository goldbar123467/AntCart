/** Periodic race profile. t is horizontal arc distance divided by lap length. */
function crest(t: number, start: number, end: number): number {
  if (t <= start || t >= end) return 0;
  return Math.sin(((t - start) * Math.PI) / (end - start)) ** 2;
}

export function elevation(t: number): number {
  t = t - Math.floor(t);
  return 6.4 * crest(t, 0.09, 0.307) + 9.2 * crest(t, 0.39, 0.668) + 4.1 * crest(t, 0.744, 0.905);
}

/** In radians. Positive angle raises the right edge of the road. */
export function bank(t: number): number {
  t = t - Math.floor(t);
  return (
    -0.095 * crest(t, 0.12, 0.274) +
    0.077 * crest(t, 0.415, 0.509) -
    0.092 * crest(t, 0.52, 0.653) -
    0.073 * crest(t, 0.757, 0.88)
  );
}

export function padDistances(length: number): number[] {
  return [0.084, 0.353, 0.706, 0.935].map((t) => t * length);
}

export function hazards(length: number): { distance: number; lane: number }[] {
  return [
    [0.245, -2.8],
    [0.252, -1.5],
    [0.465, 2.7],
    [0.612, -2.7],
    [0.835, 1.8],
    [0.842, 3.1],
  ].map(([t, lane]) => ({ distance: t * length, lane }));
}
