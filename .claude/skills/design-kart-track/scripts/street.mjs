// Draws a street the way a driver feels it: which way, how far, how tight, and
// how many metres until the next bend. The lap is closed by stretching the
// straights as little as possible.
//
//   lay(28, [["door", 60, 12, 16], ["stove", -120, 15, 12], ...], { end: -160 })
//
// Each move is [name, degrees (right is positive), radius, straight after it,
// how willingly that straight may stretch (1 if left out, 0 for never)]. The
// first bend sits at x = 28 on the start straight, the last one brings the road
// back on to it at x = `end`. Bends over 125 degrees become two that touch, and
// [name, 360, 14, 10] a full circle.
import { existsSync, readFileSync } from "node:fs";
import { loop } from "./author.mjs";
const degree = Math.PI / 180;

export function lay(first, moves, { end = -160 } = {}) {
  const list = [];
  for (const [name, turn, radius, after, give = 1] of moves) {
    if (Math.abs(turn) >= 300) list.push({ name, turn, radius, after, give, circle: true });
    else {
      const parts = Math.abs(turn) > 125 ? 2 : 1;
      for (let i = 0; i < parts; i++)
        list.push({ name: parts > 1 ? name + (i + 1) : name, turn: turn / parts, radius, after: i < parts - 1 ? 0 : after, give: i < parts - 1 ? 0 : give });
    }
  }
  const total = list.reduce((s, m) => s + m.turn, 0);
  if (Math.abs(total % 360) > 0.01) throw new Error(`the turns add up to ${total}, not to a multiple of 360`);
  const cut = (m) => (m.circle ? 0 : m.radius * Math.tan((Math.abs(m.turn) / 2) * degree));
  let heading = 0;
  const legs = list.slice(0, -1).map((m, i) => {
    heading += m.turn;
    return { dir: [Math.cos(heading * degree), Math.sin(heading * degree)], fixed: cut(m) + cut(list[i + 1]), want: m.after, give: m.give };
  });
  const lengths = legs.map((l) => l.want),
    free = legs.map((l) => l.give > 0);
  for (let round = 0; round < 30; round++) {
    let gap = [end - first, 0];
    legs.forEach((l, i) => (gap = [gap[0] - l.dir[0] * (l.fixed + lengths[i]), gap[1] - l.dir[1] * (l.fixed + lengths[i])]));
    if (Math.hypot(...gap) < 0.01) break;
    let [a, b, c] = [1e-9, 0, 1e-9];
    legs.forEach((l, i) => {
      if (!free[i]) return;
      a += l.give * l.dir[0] ** 2;
      b += l.give * l.dir[0] * l.dir[1];
      c += l.give * l.dir[1] ** 2;
    });
    const det = a * c - b * b,
      k = [(c * gap[0] - b * gap[1]) / det, (a * gap[1] - b * gap[0]) / det];
    legs.forEach((l, i) => {
      if (!free[i]) return;
      lengths[i] += l.give * (l.dir[0] * k[0] + l.dir[1] * k[1]);
      if (lengths[i] < 2) [lengths[i], free[i]] = [2, false];
    });
  }
  const path = [];
  let [x, z] = [first, 0];
  heading = 0;
  list.forEach((m, i) => {
    if (m.circle) {
      const s = Math.sign(m.turn),
        h = heading * degree,
        cx = x - Math.sin(h) * m.radius * s,
        cz = z + Math.cos(h) * m.radius * s,
        from = heading - 90 * s;
      path.push(...loop(m.name, cx, cz, m.radius, m.radius, from, from + m.turn));
    } else path.push([m.name, x, z, m.radius]);
    heading += m.turn;
    if (i < legs.length) {
      const l = legs[i].fixed + lengths[i];
      x += legs[i].dir[0] * l;
      z += legs[i].dir[1] * l;
    }
  });
  const changed = legs.map((l, i) => [list[i].name, l.want, lengths[i]]).filter(([, a, b]) => Math.abs(a - b) > 6);
  if (changed.length) console.log("  stretched: " + changed.map(([n, a, b]) => `${n} ${a} to ${b.toFixed(0)}`).join(", "));
  return path;
}

/** Side ways with the entry, exit and corners `fit.mjs` found for them, kept in
 * tracks/<id>.fit.json. */
export function fitted(id, forks) {
  const store = new URL(`./tracks/${id}.fit.json`, import.meta.url);
  if (process.env.NOFIT || !existsSync(store)) return forks;
  const found = JSON.parse(readFileSync(store, "utf8"));
  return forks.map((f) => ({ ...f, ...found[f.name] }));
}
