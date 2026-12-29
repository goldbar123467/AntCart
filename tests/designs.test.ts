import { beforeAll, describe, expect, it } from "vitest";
import * as T from "three";
import { shippedKit } from "./helpers/kit";
import { cleanName, inventName, isDesign, refusal, shrunk, sniff, stickerOf, troubleOf } from "../src/game/economy/designs";
import { stockLoadout } from "../src/game/kartParts";
import { createRacer, disposeRacer } from "../src/render/karts";
import { skinOf } from "../src/render/racerBatch";
import { artOf, boxOf, cast, covered, drip, healEdges, layoutOf, piecesOn, regions, Sight, SprayPaint, type Region, type Vec } from "../src/render/sprayPaint";

const bytes = (hex: string, more = 0) => new Uint8Array([...(hex.match(/../g) ?? []).map((h) => parseInt(h, 16)), ...new Array(more).fill(0)]);

describe("pictures from outside", () => {
  it("reads the real kind and size out of the file", () => {
    expect(sniff(bytes("89504e470d0a1a0a0000000d49484452000004000000030008060000"))).toEqual({ kind: "png", width: 1024, height: 768 });
    expect(sniff(bytes("474946383961400120000000"))).toEqual({ kind: "gif", width: 320, height: 32 });
    // A comment block comes before the frame header.
    expect(sniff(bytes("ffd8fffe00044142ffc00011080120016003", 12))).toEqual({ kind: "jpeg", width: 352, height: 288 });
    expect(sniff(bytes("524946460000000057454250565038580a00000000000000ff0300ff0200", 4))).toEqual({ kind: "webp", width: 1024, height: 768 });
  });
  it("turns away what does not belong here, in words", () => {
    const text = (s: string) => new TextEncoder().encode(s);
    expect(refusal(text('<?xml version="1.0"?><svg xmlns="x"><script/></svg>'))).toMatch(/SVG/);
    expect(refusal(text("just a note"))).toMatch(/could not read/);
    expect(refusal(bytes("89504e470d0a1a0a0000000d49484452000000000000030008060000"))).toMatch(/broken/);
    expect(refusal(bytes("89504e470d0a1a0a0000000d49484452000100000001000008060000"))).toMatch(/enormous/);
    expect(refusal(bytes("89504e470d0a1a0a0000000d49484452000004000000030008060000"), 26 * 1024 * 1024)).toMatch(/25 MB/);
    expect(refusal(bytes("89504e470d0a1a0a0000000d49484452000004000000030008060000"))).toBeNull();
  });
  it("shrinks to 1024 and never blows up", () => {
    expect(shrunk(4000, 3000)).toEqual([1024, 768]);
    expect(shrunk(20, 9000)).toEqual([2, 1024]);
    expect(shrunk(300, 200)).toEqual([300, 200]);
  });
  it("makes a sticker: plain background away, few colours, white edge", () => {
    const w = 80, h = 60;
    const data = new Uint8ClampedArray(w * h * 4).fill(255);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.hypot(x - 40, y - 30) < 18) data.set([200 + (x % 9), 30 + (y % 7), 40, 255], (y * w + x) * 4);
    const made = stickerOf(data, w, h);
    const at = (x: number, y: number) => [...made.data.subarray((y * made.width + x) * 4, (y * made.width + x) * 4 + 4)];
    const mx = made.width / 2, my = made.height / 2;
    expect(at(0, 0)[3]).toBe(0);
    expect(at(mx, my)[0]).toBeGreaterThan(180);
    expect(at(mx + 19, my)).toEqual([255, 250, 238, 255]);
    const colors = new Set<string>();
    for (let i = 0; i < made.data.length; i += 4) if (made.data[i + 3] === 255) colors.add(made.data.slice(i, i + 3).join());
    expect(colors.size).toBeLessThanOrEqual(8);
  });
});

describe("keeping designs", () => {
  it("knows a good one from a broken one and names both kinds of trouble", () => {
    const good = { id: "a", chassis: "razor", name: "x", changed: 1, size: 2048, thumb: null, pieces: { "Hull/razor": { picture: new Blob(), layout: "1", position: new Float32Array(9), uv: new Float32Array(6) } } };
    expect(isDesign(good)).toBe(true);
    for (const bad of [null, 3, {}, { ...good, size: 77 }, { ...good, pieces: { a: {} } }]) expect(isDesign(bad)).toBe(false);
    expect(troubleOf({ name: "QuotaExceededError" }).kind).toBe("full");
    expect(troubleOf({ name: "SecurityError" }).kind).toBe("blocked");
  });
  it("cleans names", () => {
    expect(cleanName("  Rolling \u202e\n Thunder  ", "x")).toBe("Rolling Thunder");
    expect(cleanName("   ", "Pickle")).toBe("Pickle");
    expect(inventName(() => 0)).toBe("Loud Gyoza");
  });
});

describe("paint on the Razor GT", () => {
  let racer: T.Group, paint: SprayPaint;
  const size = 1024;
  beforeAll(async () => {
    racer = createRacer(await shippedKit(), undefined, 0, 0, undefined, stockLoadout());
    paint = new SprayPaint(skinOf(racer)!, size);
    return () => disposeRacer(racer);
  });
  const spots = () => {
    let n = 0;
    for (let i = 3; i < paint.pixels.length; i += 4) if (paint.pixels[i] > 127) n++;
    return n;
  };
  const red = { color: [255, 0, 0] as const, dots: false };
  // From the right, onto the side pod.
  const side = () => cast(paint.skin, [3, 0.35, 0.1], [-1, 0, 0])!;

  it("gives every piece its own square", () => {
    const boxes = Object.keys(regions).map((r) => boxOf(r as Region, 2048));
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false)));
    expect(piecesOn(0, stockLoadout())).toMatchObject({ Hull: "Hull/razor", Nose: "Nose/guard" });
    expect(layoutOf(paint.skin, "Hull").layout).toBe(layoutOf(paint.skin, "Hull").layout);
  });
  it("sprays a dot as large on the kart as the cap says", () => {
    const hit = side();
    expect(hit.sprayable).toBe(true);
    paint.begin();
    paint.puff(hit, { ...red, radius: 0.05 }, null);
    paint.end();
    const area = spots() / paint.density ** 2;
    expect(area).toBeGreaterThan(Math.PI * 0.05 ** 2 * 0.8);
    expect(area).toBeLessThan(Math.PI * 0.05 ** 2 * 1.3);
    expect(paint.colorAt(hit)).toEqual([255, 0, 0]);
  });
  it("goes back and forth without losing a pixel", () => {
    const painted = paint.pixels.slice();
    expect(paint.undo()).toBe(true);
    expect(spots()).toBe(0);
    expect(paint.redo()).toBe(true);
    expect(Buffer.compare(Buffer.from(paint.pixels.buffer), Buffer.from(painted.buffer))).toBe(0);
    paint.undo();
  });
  it("paints both sides alike and leaves the far one alone otherwise", () => {
    const hit = side();
    const other = cast(paint.skin, [-3, hit.at[1], hit.at[2]], [1, 0, 0])!;
    paint.begin();
    paint.puff(hit, { ...red, radius: 0.05 }, null);
    expect(paint.colorAt(other)).toBeNull();
    paint.puff(hit, { ...red, radius: 0.05 }, null, true);
    expect(paint.colorAt(other)).toEqual([255, 0, 0]);
    paint.cancel();
    expect(spots()).toBe(0);
  });
  it("never goes through to what the can does not see", () => {
    const lens = new T.PerspectiveCamera(30, 1, 0.1, 40);
    lens.position.set(5, 0.4, 0);
    lens.lookAt(0, 0.4, 0);
    lens.updateMatrixWorld();
    lens.matrixWorldInverse.copy(lens.matrixWorld).invert();
    const eye = lens.position.toArray() as unknown as Vec;
    const view = new Sight(paint.skin, new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse).elements, 512);
    const hit = side();
    expect(view.sees(...hit.at)).toBe(true);
    paint.begin();
    paint.puff(hit, { ...red, radius: 0.6 }, view);
    // Whatever took paint can be reached by a straight line from the can.
    let through = 0, all = 0;
    for (let i = 0; i < paint.skin.count; i++) {
      if (!paint.skin.sprayable[i]) continue;
      const at = [0, 1, 2].map((k) => (paint.skin.position[i * 9 + k] + paint.skin.position[i * 9 + 3 + k] + paint.skin.position[i * 9 + 6 + k]) / 3) as unknown as Vec;
      if (!paint.colorAt({ face: i, at, normal: [0, 0, 0], distance: 0, sprayable: true })) continue;
      all++;
      const way = new T.Vector3(...at).sub(lens.position), far = way.length();
      const first = cast(paint.skin, eye, way.normalize().toArray() as unknown as Vec);
      if (first && first.distance < far - 0.06) through++;
    }
    paint.cancel();
    expect(all).toBeGreaterThan(20);
    expect(through / all).toBeLessThan(0.03);
  });
  it("fills one panel and not the kart", () => {
    const hit = side();
    paint.begin();
    paint.fill(hit.face, [0, 200, 255]);
    paint.end();
    const one = spots();
    paint.begin();
    paint.flood([0, 200, 255]);
    paint.end();
    expect(one).toBeGreaterThan(300);
    expect(one).toBeLessThan(spots() * 0.4);
    paint.undo();
    paint.undo();
  });
  it("sticks a picture on, the right way up", () => {
    // Green above, blue below.
    const data = new Uint8ClampedArray(64 * 64 * 4).fill(255);
    for (let i = 0; i < 64 * 64; i++) data.set(i < 64 * 32 ? [0, 255, 0, 255] : [0, 0, 255, 255], i * 4);
    const hit = side();
    paint.begin();
    paint.press({ art: artOf(data, 64, 64), at: hit.at, normal: hit.normal, up: [0, 1, 0], width: 0.14, turn: 0 });
    const above = cast(paint.skin, [3, hit.at[1] + 0.035, hit.at[2]], [-1, 0, 0])!, below = cast(paint.skin, [3, hit.at[1] - 0.035, hit.at[2]], [-1, 0, 0])!;
    expect(paint.colorAt(above)).toEqual([0, 255, 0]);
    expect(paint.colorAt(below)).toEqual([0, 0, 255]);
    paint.cancel();
  });
  it("lays a new picture over two thirds of the bonnet and sees the number under it", () => {
    const hit = cast(paint.skin, [0, 3, -0.6], [0, -1, 0], true)!;
    const art = artOf(new Uint8ClampedArray(64 * 64 * 4).fill(255), 64, 64);
    const lay = paint.centre(hit, art, [0, 0, 1]);
    expect(lay.width).toBeGreaterThan(0.28);
    expect(lay.width).toBeLessThan(0.55);
    expect(covered(paint.skin, lay, "number")).toBe(true);
    expect(covered(paint.skin, { ...lay, at: side().at, normal: side().normal, up: [0, 1, 0] }, "number")).toBe(false);
  });
  it("lets a drop run down and dry", () => {
    const hit = side();
    const drop = drip(paint.skin, hit, 0.05, 0.006);
    let last = hit.at[1], steps = 0;
    for (let spot = drop.step(0.003); spot && steps < 99; spot = drop.step(0.003), steps++) {
      expect(spot.at[1]).toBeLessThan(last + 1e-6);
      last = spot.at[1];
    }
    expect(steps).toBeGreaterThan(5);
    expect(steps).toBeLessThan(40);
  });
  it("carries old paint over to a model with another layout", () => {
    const hit = side();
    paint.begin();
    paint.puff(hit, { ...red, radius: 0.06 }, null);
    paint.end();
    // The same kart with its hull turned over on the sheet.
    const { skin } = paint;
    const uv = skin.uv.slice();
    for (let i = 0; i < uv.length; i += 2) if (uv[i] < 0.625 && uv[i + 1] < 0.625) (uv[i] = 0.625 - uv[i]), (uv[i + 1] = 0.625 - uv[i + 1]);
    const next = new SprayPaint({ ...skin, uv }, size);
    const old = layoutOf(skin, "Hull");
    expect(layoutOf(next.skin, "Hull").layout).not.toBe(old.layout);
    next.carry({ position: old.position, uv: old.uv, pixels: paint.pixels, size }, boxOf("Hull", size));
    expect(next.colorAt(hit)).toEqual([255, 0, 0]);
    expect(next.colorAt(cast(skin, [3, hit.at[1], hit.at[2] + 0.12], [-1, 0, 0])!)).toBeNull();
    paint.undo();
  });
  it("gives empty pixels beside paint its colour", () => {
    const pixels = new Uint8ClampedArray(16 * 16 * 4);
    pixels.set([9, 8, 7, 255], (5 * 16 + 5) * 4);
    healEdges(pixels, 16, { x: 0, y: 0, w: 16, h: 16 });
    expect([...pixels.subarray((5 * 16 + 6) * 4, (5 * 16 + 7) * 4)]).toEqual([9, 8, 7, 0]);
  });
});
