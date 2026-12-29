import * as T from "three";
import { flight, forks, highLanding, upperOffset, type Branch } from "../course";
import { mulberry32 } from "../../game/random";
import { ahead, bare, corners, lap, mod, mouthNear, onBranch, onRoad, paint, rail, spot, snug } from "./ground";
import type { Mold } from "./mold";
import { INK } from "./props";
import { roomy, stand, type Run } from "./rails";
import type { KitStyle } from "./style";

type Brush = CanvasRenderingContext2D;
export const css = (hex: number) => "#" + hex.toString(16).padStart(6, "0");
export const CREAM = 0xfff6dc;
export function print(width: number, height: number, draw: (c: Brush) => void) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  draw(el.getContext("2d")!);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
/** Hangs a picture in the world. Only on some laps if `laps` says so. */
export type Pin = (map: T.Texture, at: T.Matrix4, w: number, h: number, laps?: string, twoFaced?: boolean) => void;
export type Molds = (laps: string) => Mold;
const write = (c: Brush, text: string, size: number, x: number, y: number, room: number) => {
  c.font = `italic 900 ${size}px "Barlow Condensed",sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, x, y, room);
};
/** Looks back along the road at whoever is coming, `turn` radians aside. */
const facing = (ahead: T.Vector3, at: T.Vector3, turn = 0) =>
  new T.Matrix4().makeRotationY(Math.atan2(-ahead.x, -ahead.z) + turn).setPosition(at);

/** Hand-cut board with an ink edge. */
function board(c: Brush, w: number, h: number, face: string, rim: string, seed: number) {
  const random = mulberry32(seed),
    j = () => random() * h * 0.05;
  const cut = (inset: number, dye: string) => {
    c.fillStyle = dye;
    c.beginPath();
    c.moveTo(inset + j(), inset + j());
    c.lineTo(w * 0.5, inset * 0.7 + j());
    c.lineTo(w - inset - j(), inset + j());
    c.lineTo(w - inset - j(), h - inset - j());
    c.lineTo(w * 0.45, h - inset * 0.7 - j());
    c.lineTo(inset + j(), h - inset - j());
    c.fill();
  };
  c.fillStyle = css(INK);
  c.fillRect(0, 0, w, h);
  cut(h * 0.05, rim);
  cut(h * 0.11, face);
}
const lapText = (laps: number[]) => (laps.length === 3 ? "" : laps.join(","));

/** A board on two short legs behind the rail, turned a little to the road. */
export function roadside(mold: Mold, pin: Pin, map: T.Texture, d: number, side: number, w: number, h: number, laps: string, legs: (j: number) => number) {
  const s = onRoad(d),
    y = 1.15 + h / 2,
    turn = -side * 0.35,
    // Its whole width stays outside the rail.
    lane = rail(d, side) + side * (0.4 + (w / 2) * Math.cos(turn));
  pin(map, facing(s.ahead, s.at(lane, y), turn), w, h, laps, true);
  const m = facing(s.ahead, s.at(lane), turn);
  for (const x of [-w * 0.32, w * 0.32]) mold.stick(new T.Vector3(x, -0.7, -0.12).applyMatrix4(m), new T.Vector3(x, y, -0.12).applyMatrix4(m), 0.13, 0.11, 6, legs);
}

/** Everything that tells a driver about a branch: a board well ahead, arrows
 * on the road that drift towards it, and a gate over its own first metres. All
 * of it comes and goes with the branch. While it is gone a small sign says when
 * it opens. */
export function forkSigns(style: KitStyle, runs: Run[], molds: Molds, pin: Pin) {
  forks.forEach((f: Branch, index) => {
    const mouth = f.cutIn * lap,
      dye = style.accent[index % 2],
      open = f.laps ?? [1, 2, 3],
      laps = lapText(open),
      mold = molds(laps),
      name = f.name.toUpperCase();
    // As early as the road allows without the board pointing somewhere else.
    const way = onRoad(mouth).ahead;
    const free = (d: number) => (highLanding.raised && d > flight.end + 12 && d < highLanding.end) || !bare(d);
    const early = [66, 58, 50, 42, 34, 26].find((x) => onRoad(mouth - x).ahead.dot(way) > 0.93 && free(mouth - x) && !mouthNear(mouth - x, 4)) ?? 34;
    const barber = (j: number) => (j % 2 ? dye : CREAM);
    const paintArrows = () => {
      // Arrows start on the main line and slide over to the mouth.
      for (let i = 0; i < 6; i++) {
        const u = i / 5,
          d = mouth - 36 + 34 * u;
        if (bare(d)) continue;
        const lane = T.MathUtils.lerp(Math.min(3.4, Math.abs(paint(d, f.side)) * 0.35), f.mouth ?? 7.6, u * u * (3 - 2 * u)) * f.side;
        const swing = f.side * (0.12 + 1.2 * u * (1 - u));
        for (const [grow, y, tint] of [
          [0.16, 0.112, INK],
          [0, 0.12, dye],
        ]) {
          const at = (a: number, r: number) => spot(d + a * Math.cos(swing), lane + r + a * Math.sin(swing), y);
          const w = 1.15 + grow;
          for (const side of [-1, 1]) {
            const p = [at(1.5 + grow, 0), at(0.2 - grow, 0), at(-1.4 - grow, side * w), at(-0.1 + grow, side * w)];
            if (side < 0) p.reverse();
            mold.quad(p[0], p[1], p[2], p[3], tint, "lit");
          }
        }
      }
    };
    if (style.openView?.forks.includes(f.name)) {
      // Her name in lights, beside the very first metres. It goes straight on
      // there, so the arrow points up and none is painted on the road.
      const lead = print(640, 224, (c) => {
        board(c, 640, 224, css(INK), css(dye), index * 7 + 3);
        for (let i = 0; i < 26; i++) {
          const [x, y] = i < 20 ? [44 + (i % 10) * 61, i < 10 ? 34 : 190] : [i < 23 ? 36 : 604, 73 + ((i - 20) % 3) * 39];
          c.fillStyle = i % 2 ? css(CREAM) : "#ffd23f";
          c.beginPath();
          c.arc(x, y, 9, 0, 7);
          c.fill();
        }
        c.fillStyle = css(CREAM);
        write(c, name, 92, 264, 114, 400);
        c.fillStyle = css(dye);
        c.translate(536, 112);
        c.fill(new Path2D("M0-58L50-4H20V56H-20V-4H-50Z"));
      });
      roadside(mold, pin, lead, mouth - 8, f.side, 4.6, 1.61, laps, barber);
      return;
    }
    const s = onRoad(mouth - early),
      edge = rail(s.d, f.side),
      // Hang it over the raised landing deck too, where there is one.
      deck = s.d > flight.end && s.d < highLanding.end ? upperOffset(s.d) : 0,
      base = Math.max(s.at(edge).y, s.at(edge - f.side * 8).y) + deck;
    const foot = s.at(edge + f.side * 1.35, -0.8);
    mold.stick(foot, foot.clone().setY(base + 8.6), 0.36, 0.26, 7, barber);
    mold.stick(foot.clone().setY(base + 8.2), s.at(edge - f.side * 7.8).setY(base + 8.2), 0.2, 0.14, 6, INK);
    const lead = print(768, 192, (c) => {
      board(c, 768, 192, css(dye), css(CREAM), index * 7 + 3);
      c.fillStyle = css(INK);
      write(c, name, 128, 768 * (f.side < 0 ? 0.6 : 0.4), 103, 530);
      // A fat bent arrow, up and off to the side of the branch.
      c.translate(f.side < 0 ? 100 : 668, 96);
      c.scale(f.side, 1);
      c.fill(new Path2D("M-44 62V8Q-44-30-6-30H8V-62L62-14L8 34V4H-2Q-10 4-10 14V62Z"));
    });
    pin(lead, facing(s.ahead, s.at(edge - f.side * 3.7).setY(base + 7).addScaledVector(s.ahead, -0.3)), 8, 2, laps);

    paintArrows();

    // The gate stands where the branch has a fence on both sides.
    const first = Math.max(...[-1, 1].map((side) => Math.min(...runs.filter((r) => r[5] === index + 1 && r[1] === side).map((r) => r[2])))) + 2;
    if (first < 60) {
      const g = onBranch(f, (f.length * first) / 96);
      for (const side of [-1, 1]) {
        const post = side * (f.half + 0.7);
        mold.stick(g.at(post, -0.6), g.at(post, 6.9), 0.42, 0.3, 8, barber);
        mold.lathe(stand(g, post, 6.9, side), [[0.3, 0, INK], [0.55, 0.1, style.accent[(index + 1) % 2]], [0.5, 0.7, INK], [0, 0.95]], 8);
      }
      const plate = print(768, 192, (c) => {
        board(c, 768, 192, css(INK), css(dye), index * 7 + 5);
        c.fillStyle = css(CREAM);
        write(c, name, 140, 384, 104, 660);
      });
      pin(plate, facing(g.ahead, g.at(0, 6.1).addScaledVector(g.ahead, -0.35)), 9.4, 2.35, laps);
    }

    if (open.length === 3) return;
    const shut = [1, 2, 3].filter((n) => !open.includes(n)),
      next = open.find((n) => n > shut[0]);
    const note = print(448, 288, (c) => {
      board(c, 448, 288, css(CREAM), css(dye), index + 40);
      c.fillStyle = css(INK);
      write(c, name, 92, 224, 104, 370);
      write(c, next ? "OPENS LAP " + next : "SHUT", 74, 224, 196, 340);
    });
    const at = onRoad(mouth + 6),
      lane = rail(at.d, f.side, shut[0]) + f.side * 1.5;
    const small = molds(lapText(shut));
    for (const x of [-0.9, 0.9]) {
      const m = facing(at.ahead, at.at(lane), -f.side * 0.45);
      small.stick(new T.Vector3(x, -0.6, -0.1).applyMatrix4(m), new T.Vector3(x, 2.6, -0.1).applyMatrix4(m), 0.13, 0.11, 6, barber);
    }
    pin(note, facing(at.ahead, at.at(lane, 2.75), -f.side * 0.45), 3.2, 2.05, lapText(shut));
  });
}

/** Arrow boards round the outside of real corners. The tighter the corner, the
 * bigger and closer they stand. Very tight ones get a 3-2-1 on the way in. */
export function cornerSigns(style: KitStyle, mold: Mold, pin: Pin) {
  const [bright, second] = style.accent.map(css);
  const arrow = [-1, 1].map((way) =>
    print(320, 192, (c) => {
      board(c, 320, 192, css(INK), bright, 5);
      c.fillStyle = bright;
      c.translate(160, 96);
      c.scale(way, 1);
      c.fill(new Path2D("M-116-62H-52L4 0L-52 62H-116L-60 0Z M0-62H64L120 0L64 62H0L56 0Z"));
    }),
  );
  const count = [3, 2, 1].map((n) =>
    print(192, 192, (c) => {
      for (const [r, dye] of [
        [95, css(INK)],
        [80, n === 1 ? second : bright],
      ] as const) {
        c.fillStyle = dye;
        c.beginPath();
        c.arc(96, 96, r, 0, 7);
        c.fill();
      }
      c.fillStyle = css(INK);
      write(c, String(n), 150, 90, 104, 150);
    }),
  );
  const plant = (map: T.Texture, d: number, side: number, out: number, y: number, turn: number, w: number, h: number, room = 0.9) => {
    const s = onRoad(d),
      lane = rail(d, side) + side * out;
    if (!roomy(stand(s, lane, 0, side), room, 5)) return;
    pin(map, facing(s.ahead, s.at(lane, y), turn), w, h, "", true);
    const m = facing(s.ahead, s.at(lane), turn);
    for (const x of w > 2.6 ? [-w * 0.36, w * 0.36] : [0])
      mold.stick(new T.Vector3(x, -0.9, -0.12).applyMatrix4(m), new T.Vector3(x, y, -0.12).applyMatrix4(m), 0.14, 0.12, 6, (j) => (j % 2 ? CREAM : style.accent[1]));
  };
  // In a town the best house of the corner shows the way, see street/night.ts.
  if (style.town) return;
  for (const c of corners) {
    const side = -c.way;
    if (c.radius < 58) {
      const size = T.MathUtils.clamp(5.4 - c.radius * 0.05, 3, 4.6),
        gap = T.MathUtils.clamp(c.radius * 0.38, 7.5, 14);
      // Between houses: smaller, closer to the rail, and just over the cups.
      const tight = snug(c.apex);
      // Turn the faces a little towards whoever is still coming.
      for (let d = c.start + 1; d < c.end + gap * 0.6; d += gap)
        if (!bare(d) && !mouthNear(d, 6, side)) plant(arrow[c.way > 0 ? 1 : 0], d, side, 2.8 - 1.5 * tight, (3.4 + size * 0.1) * (1 - 0.42 * tight), c.way * 0.85, size * (1 - 0.42 * tight), size * 0.6 * (1 - 0.42 * tight), 0.9 - 0.4 * tight);
    }
    if (c.radius < 27)
      [46, 31, 16].forEach((x, i) => {
        const d = mod(c.start - x);
        const busy = corners.some((o) => o !== c && o.radius < 40 && ahead(o.start, d) > 0 && ahead(d, o.end) > 0);
        if (!busy && snug(d) < 0.5 && !bare(d) && !mouthNear(d, 8, side)) plant(count[i], d, side, 1.8, 3, c.way * 0.25, 2.2, 2.2);
      });
  }
}
