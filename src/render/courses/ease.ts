/** Interpolation shared by the game, the Blender exporter and the layout
 * checks. Keys are sorted by distance and never cover the same metre twice. */
export type Keys = readonly (readonly [at: number, ...values: number[]])[];

export const mod = (v: number, n: number) => v - n * Math.floor(v / n);
export const smooth = (u: number) => {
  u = u <= 0 ? 0 : u >= 1 ? 1 : u;
  return u * u * (3 - 2 * u);
};

/** Index of the key at or before `d`, or -1 ahead of the first one. */
function before(keys: Keys, d: number) {
  let low = 0,
    high = keys.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (keys[mid][0] <= d) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}

/** Holds each key's value for an instant and eases to the next. Widths, banks. */
export function eased(keys: Keys, d: number, lap: number, column = 1): number {
  if (!keys.length) return 0;
  d = mod(d, lap);
  const n = keys.length,
    i = before(keys, d);
  const a = keys[mod(i, n)],
    b = keys[(i + 1) % n];
  const span = mod(b[0] - a[0], lap) || lap;
  return a[column] + (b[column] - a[column]) * smooth(mod(d - a[0], lap) / span);
}

/** Monotone cubic (Fritsch and Carlson, the "pchip" of SciPy). A climb runs
 * straight through its middle keys, the curve never overshoots a key and two
 * equal keys make a level stretch. `lap` closes the loop, 0 leaves it open. */
export function flowing(keys: Keys, lap = 0) {
  const n = keys.length;
  const gap = (i: number) => {
    const [a, b] = [keys[mod(i, n)], keys[mod(i + 1, n)]];
    return lap ? mod(b[0] - a[0], lap) || lap : b[0] - a[0];
  };
  const rise = (i: number) => (keys[mod(i + 1, n)][1] - keys[mod(i, n)][1]) / gap(i);
  const slopes = keys.map((_, i) => {
    if (n < 2 || (!lap && (i === 0 || i === n - 1))) return 0;
    const [h0, h1] = [gap(i - 1), gap(i)],
      [s0, s1] = [rise(i - 1), rise(i)];
    if (s0 * s1 <= 0) return 0;
    const [w0, w1] = [2 * h1 + h0, h1 + 2 * h0];
    return (w0 + w1) / (w0 / s0 + w1 / s1);
  });
  return (d: number) => {
    if (n === 1) return keys[0][1];
    if (lap) d = mod(d, lap);
    else d = Math.min(keys[n - 1][0], Math.max(keys[0][0], d));
    let i = before(keys, d);
    if (!lap) i = Math.min(i, n - 2);
    i = mod(i, n);
    const j = (i + 1) % n,
      h = gap(i),
      u = (lap ? mod(d - keys[i][0], lap) : d - keys[i][0]) / h;
    const [u2, u3] = [u * u, u * u * u];
    return (
      keys[i][1] * (2 * u3 - 3 * u2 + 1) +
      slopes[i] * h * (u3 - 2 * u2 + u) +
      keys[j][1] * (3 * u2 - 2 * u3) +
      slopes[j] * h * (u3 - u2)
    );
  };
}
