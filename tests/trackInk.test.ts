import * as T from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mulberry32 } from "../src/game/random";
import { Batch } from "../src/render/alleyGeometry";
import { nightArt } from "../src/render/roads/night";

describe("static track ink", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("captures transforms, signed normals and linear color before the source is reused", () => {
    const batch = new Batch();
    const face = new T.PlaneGeometry(2, 2);
    const mat = new T.Matrix4().makeRotationY(-Math.PI / 3).setPosition(10, 0, 0);
    const tint = new T.Color(0.05, 0.5, 1.2);
    batch.append(face, mat, tint);
    mat.identity();
    tint.setRGB(0.6, 0.8, 1);
    const light = face.toNonIndexed().deleteAttribute("normal");
    batch.append(light, mat.makeScale(0, 3, 1), tint, true);
    const g = batch.finish();
    const { position, normal, color } = g.attributes;
    expect(position.getX(0)).toBe(9.5);
    expect(Array.from(normal.array.slice(0, 3))).toEqual([-110, 0, 64]);
    expect(Array.from(color.array.slice(0, 3))).toEqual([3277, 32768, 65535]);
    expect(Array.from(color.array.slice(12, 15))).toEqual([39321, 52428, 65535]);
    expect(normal.array.slice(12).every((v) => v === 0)).toBe(true);
    expect(Array.from(g.index!.array.slice(6))).toEqual([4, 5, 6, 7, 8, 9]);
    expect(normal.normalized && color.normalized).toBe(true);
  });

  it("keeps index 65535 addressable when appending the last facade", () => {
    const block = new Batch();
    const source = new T.BufferGeometry();
    source.setAttribute("position", new T.BufferAttribute(new Float32Array(65532 * 3), 3));
    source.setIndex([0, 1, 2]);
    block.append(source, new T.Matrix4(), new T.Color(), true);
    block.window(0x7fe6ee, 0, 0, 0, 0, 2, 3);
    const g = block.finish();
    expect(g.index!.array).toBeInstanceOf(Uint32Array);
    expect(Math.max(...g.index!.array)).toBe(65535);
  });

  for (const id of ["tokyo", "roof", "metro"] as const) {
    it("paints " + id + " gutter artwork within the per-road draw budget", () => {
      let rectangles = 0;
      const pattern = vi.fn(() => ({}));
      const brush = {
        fillRect: () => ++rectangles,
        createPattern: pattern,
        beginPath() {}, lineTo() {}, moveTo() {}, closePath() {}, stroke() {}, fill() {},
        save() {}, restore() {}, translate() {}, scale() {},
      } as unknown as CanvasRenderingContext2D;
      vi.stubGlobal("document", { createElement: () => ({ getContext: () => brush }) });
      for (const service of [true, false]) {
        rectangles = 0;
        pattern.mockClear();
        nightArt(id).pave(brush, service, mulberry32(507), false);
        expect(pattern).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ width: 384, height: 768 }), "repeat",
        );
        expect(rectangles).toBeLessThan(18000);
      }
    });
  }
});
