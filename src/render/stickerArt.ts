import { artOf, blobOf, type Art, type Rgb } from "./sprayPaint";
import { newId, refusal, shrunk, stickerOf, type Picture } from "../game/economy/designs";
import { decals } from "./kartPrint";

// Pictures that can be stuck on a kart: our own prints, and whatever the player
// brings along.

function board(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, pen: canvas.getContext("2d", { willReadFrequently: true })! };
}

/** Prints of the house: eight decals, eight emblems and the figures. */
export const houseStickers = [
  ...decals.map((d, i) => ({ id: "side-" + d.id, name: d.name, cell: [(i % 2) * 512, 160 + Math.floor(i / 2) * 160, 512, 160, 160] })),
  ...decals.map((d, i) => ({ id: "mark-" + d.id, name: d.name + ", small", cell: [i * 128, 800, 128, 128, 128] })),
  ...Array.from({ length: 10 }, (_, i) => ({ id: "figure-" + i, name: "Number " + i, cell: [i * 102, 0, 102, 160, 160] })),
];

/** Flames and the like point to the front. Letters and signs do not. */
export const hasFront = (id: string) => (id.startsWith("side-") && id !== "side-kanji") || id === "mark-stripes";

let sheet: Promise<ImageData> | undefined;
/** The sheet of distances that the racers use, see kartPrint.ts. */
function printSheet() {
  sheet ??= (async () => {
    const image = new Image();
    image.src = "/assets/karts/prints.png";
    await image.decode();
    const { pen } = board(1024, 1024);
    pen.drawImage(image, 0, 0);
    return pen.getImageData(0, 0, 1024, 1024);
  })();
  sheet.catch(() => (sheet = undefined));
  return sheet;
}
/** Cut one print, `scale` times as large as on the sheet, in the wanted colours. */
export async function houseArt(id: string, second: Rgb, scale = 2): Promise<Art | null> {
  const found = houseStickers.find((s) => s.id === id);
  if (!found) return null;
  const [left, top, w, h, high] = found.cell;
  const { data } = await printSheet();
  const wide = w * scale, tall = h * scale;
  const out = new Uint8ClampedArray(wide * tall * 4);
  const fill: Rgb = [255, 248, 230], night: Rgb = [22, 15, 48];
  const d = [0, 0, 0];
  for (let y = 0; y < tall; y++)
    for (let x = 0; x < wide; x++) {
      const sx = Math.min(w - 1.001, Math.max(0, (x + 0.5) / scale - 0.5)), sy = Math.min(h - 1.001, Math.max(0, (y + 0.5) / scale - 0.5));
      const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
      for (let c = 0; c < 3; c++) {
        const at = (i: number, j: number) => data[((top + y0 + j) * 1024 + left + x0 + i) * 4 + c];
        const v = (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
        // Half a cell height is 1; the edge lies at 128.
        d[c] = ((v - 128) / 127) * 0.12 * high * scale;
      }
      const cut = (v: number) => Math.min(1, Math.max(0, v + 0.5));
      const shape = Math.max(d[0], d[1]);
      const a = cut(shape + 0.04 * high * scale);
      const o = (y * wide + x) * 4;
      const inks: [Rgb, number][] = [[fill, cut(d[0])], [second, cut(d[1])], [night, cut(d[2])]];
      let color: number[] = [...night];
      for (const [ink, k] of inks) color = color.map((v, c) => v + (ink[c] - v) * k);
      out.set(color, o);
      out[o + 3] = a * 255;
    }
  return artOf(out, wide, tall);
}

/** Take a file from outside. It is opened, drawn small and written anew, so nothing
 * but the picture itself is kept: no place, no date, no name of a camera. Throws a
 * sentence for the player. */
export async function takePicture(file: Blob & { name?: string }): Promise<Picture> {
  // A JPEG may carry a long preview before its size.
  const head = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer());
  const no = refusal(head, file.size);
  if (no) throw new Error(no);
  let image: ImageBitmap;
  try {
    // Turned the way the camera was held, which browsers do by themselves. The first
    // picture of an animation is taken.
    image = await createImageBitmap(file);
  } catch {
    throw new Error("That picture seems to be broken. Please try another one.");
  }
  const [w, h] = shrunk(image.width, image.height);
  const { canvas, pen } = board(w, h);
  pen.imageSmoothingQuality = "high";
  pen.drawImage(image, 0, 0, w, h);
  image.close();
  // Browsers that cannot write WebP write a PNG instead.
  const picture = await blobOf(canvas, "image/webp", 0.92);
  return { id: newId(), name: (file.name ?? "").replace(/\.[^.]*$/, "").slice(0, 40) || "Picture", added: Date.now(), width: w, height: h, picture };
}

/** Cut the empty rim off, so that the picture itself fills its frame. */
function trimmed(data: Uint8ClampedArray, w: number, h: number): Art {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > 8) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = y);
  if (x1 < 0 || (x1 - x0 + 1 === w && y1 - y0 + 1 === h)) return artOf(data, w, h);
  const wide = x1 - x0 + 1, high = y1 - y0 + 1;
  const out = new Uint8ClampedArray(wide * high * 4);
  for (let y = 0; y < high; y++) out.set(data.subarray(((y + y0) * w + x0) * 4, ((y + y0) * w + x1 + 1) * 4), y * wide * 4);
  return artOf(out, wide, high);
}

/** Make a kept picture ready to be stuck on, plain or as a sticker. */
export async function pictureArt(picture: Picture, sticker: boolean): Promise<Art> {
  const image = await createImageBitmap(picture.picture);
  // A sticker has few colours and a thick edge, so it needs no fine grain.
  const [w, h] = sticker ? shrunk(image.width, image.height, 512) : [image.width, image.height];
  const { pen } = board(w, h);
  pen.imageSmoothingQuality = "high";
  pen.drawImage(image, 0, 0, w, h);
  image.close();
  const { data } = pen.getImageData(0, 0, w, h);
  if (!sticker) return trimmed(data, w, h);
  const made = stickerOf(data, w, h);
  return trimmed(made.data, made.width, made.height);
}

/** A small canvas with the picture on it, for a button. */
export function artCanvas(art: Art, side = 128): HTMLCanvasElement {
  const level = [...art.levels].reverse().find((l) => Math.max(l.width, l.height) >= side) ?? art.levels[0];
  const { canvas, pen } = board(level.width, level.height);
  pen.putImageData(new ImageData(level.data.slice(), level.width, level.height), 0, 0);
  return canvas;
}
