// Kart designs and the player's own pictures. Both live in IndexedDB on this
// device and nowhere else: there is no server, and nothing here ever sends them.
//
// Paint is kept for each part by itself, under "Hull/razor" or "Nose/fish". Bolt on
// another nose and its own paint comes back, or it is bare. No part ever shows the
// scrambled paint of another one that lies at the same place on the sheet.

export interface Piece {
  /** The square of the sheet that belongs to the slot, as a PNG. */
  picture: Blob;
  /** How the part was laid out when it was painted. When the models change, the
   * paint finds its new place with this: nine and six numbers a triangle. */
  layout: string;
  position: Float32Array;
  uv: Float32Array;
}
export interface Design {
  id: string;
  /** From chassisIds, so a new order of karts does no harm. */
  chassis: string;
  name: string;
  changed: number;
  /** Side of the whole sheet in pixels. */
  size: number;
  pieces: Record<string, Piece>;
  thumb: Blob | null;
  /** The start number or the decals step aside for a picture. */
  hides?: ("number" | "decal")[];
}
export interface Picture {
  id: string;
  name: string;
  added: number;
  width: number;
  height: number;
  /** Shrunk and made anew by the browser, so nothing hidden in the file is left. */
  picture: Blob;
}

export const DESIGNS_DATABASE = "antcarts-designs";
export const MOST_DESIGNS = 24;

/** What went wrong, for a sentence that a child can read. */
export class StoreTrouble extends Error {
  constructor(readonly kind: "blocked" | "full" | "broken") {
    super({
      blocked: "This browser will not let us keep anything. You can paint, but it is gone when you leave.",
      full: "This device is full. Throw out an old design or picture, then try again.",
      broken: "That did not go into the box. Please try again.",
    }[kind]);
  }
}
export function troubleOf(error: unknown): StoreTrouble {
  if (error instanceof StoreTrouble) return error;
  const name = (error as { name?: string } | null)?.name;
  if (name === "QuotaExceededError") return new StoreTrouble("full");
  if (name === "SecurityError" || name === "InvalidStateError" || name === "UnknownError") return new StoreTrouble("blocked");
  return new StoreTrouble("broken");
}

let opening: Promise<IDBDatabase> | undefined;
function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((done, fail) => {
    let request: IDBOpenDBRequest;
    try {
      if (!globalThis.indexedDB) throw new StoreTrouble("blocked");
      request = indexedDB.open(DESIGNS_DATABASE, 1);
    } catch (error) {
      return fail(troubleOf(error));
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("designs", { keyPath: "id" }).createIndex("chassis", "chassis");
      db.createObjectStore("pictures", { keyPath: "id" });
      // Chassis to design.
      db.createObjectStore("worn");
    };
    request.onsuccess = () => {
      const db = request.result;
      // Another tab may bring a newer version. Make way, and open again when asked.
      db.onversionchange = () => {
        db.close();
        opening = undefined;
      };
      db.onclose = () => (opening = undefined);
      done(db);
    };
    request.onerror = () => fail(troubleOf(request.error));
    request.onblocked = () => fail(new StoreTrouble("blocked"));
  }).catch((error) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

type Name = "designs" | "pictures" | "worn";
/** One transaction. It is over when the data is down, not when it was asked for. */
async function work<R = unknown>(names: Name[], mode: IDBTransactionMode, job: (stores: Record<Name, IDBObjectStore>) => unknown): Promise<R> {
  const db = await open();
  return new Promise<R>((done, fail) => {
    try {
      const deal = db.transaction(names, mode);
      const stores = Object.fromEntries(names.map((n) => [n, deal.objectStore(n)])) as Record<Name, IDBObjectStore>;
      const request = job(stores);
      deal.oncomplete = () => done((request instanceof IDBRequest ? request.result : undefined) as R);
      deal.onabort = deal.onerror = () => fail(troubleOf(deal.error));
    } catch (error) {
      fail(troubleOf(error));
    }
  });
}

const newest = <T extends { changed?: number; added?: number }>(list: T[]) =>
  list.sort((a, b) => (b.changed ?? b.added ?? 0) - (a.changed ?? a.added ?? 0));

export const listDesigns = async (chassis: string): Promise<Design[]> =>
  newest(((await work(["designs"], "readonly", (s) => s.designs.index("chassis").getAll(chassis))) as Design[]).filter(isDesign));
export async function loadDesign(id: string): Promise<Design | null> {
  const found = await work(["designs"], "readonly", (s) => s.designs.get(id));
  return isDesign(found) ? found : null;
}
/** Keep it and wear it in one go. */
export const saveDesign = (design: Design, wear = true) =>
  work(["designs", "worn"], "readwrite", (s) => {
    s.designs.put(design);
    if (wear) s.worn.put(design.id, design.chassis);
  });
export const deleteDesign = (design: Pick<Design, "id" | "chassis">) =>
  work(["designs", "worn"], "readwrite", (s) => {
    s.designs.delete(design.id);
    const worn = s.worn.get(design.chassis);
    worn.onsuccess = () => {
      if (worn.result === design.id) s.worn.delete(design.chassis);
    };
  });
export const wornDesign = async (chassis: string): Promise<string | null> => {
  const id = await work(["worn"], "readonly", (s) => s.worn.get(chassis));
  return typeof id === "string" ? id : null;
};
export const wearDesignId = (chassis: string, id: string | null) =>
  work(["worn"], "readwrite", (s) => void (id ? s.worn.put(id, chassis) : s.worn.delete(chassis)));

export const listPictures = async (): Promise<Picture[]> =>
  newest(((await work(["pictures"], "readonly", (s) => s.pictures.getAll())) as Picture[]).filter((p) => p?.picture instanceof Blob));
export const savePicture = (picture: Picture) => work(["pictures"], "readwrite", (s) => s.pictures.put(picture));
export const deletePicture = (id: string) => work(["pictures"], "readwrite", (s) => s.pictures.delete(id));

/** A save from a newer version, or a broken one, must never stop a race. */
export function isDesign(raw: unknown): raw is Design {
  if (!raw || typeof raw !== "object") return false;
  const d = raw as Design;
  return (
    typeof d.id === "string" && typeof d.chassis === "string" && typeof d.name === "string" &&
    [512, 1024, 2048].includes(d.size) && !!d.pieces && typeof d.pieces === "object" &&
    Object.values(d.pieces).every((p) => p?.picture instanceof Blob && typeof p.layout === "string" &&
      p.position instanceof Float32Array && p.uv instanceof Float32Array && p.position.length * 2 === p.uv.length * 3)
  );
}
export function newId(): string {
  // randomUUID needs a secure page. A game on the home network is not one.
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const cleanName = (raw: string, fallback: string) =>
  raw.replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24) || fallback;

const names = [
  ["Loud", "Salty", "Midnight", "Sticky", "Turbo", "Lucky", "Crispy", "Wet", "Neon", "Sleepy", "Rowdy", "Borrowed"],
  ["Gyoza", "Tanuki", "Umbrella", "Vending", "Pickle", "Pigeon", "Subway", "Comet", "Radio", "Sardine", "Karaoke", "Typhoon"],
] as const;
export const inventName = (roll = Math.random) => names.map((list) => list[Math.floor(roll() * list.length)]).join(" ");

// ------------------------------------------------------------ files from outside

export type Kind = "png" | "jpeg" | "webp" | "gif";
export const PICTURE_TYPES = "image/png,image/jpeg,image/webp,image/gif";
export const MOST_BYTES = 25 * 1024 * 1024;
/** Sixty million pixels unpack to a quarter of a gigabyte. A phone stops there. */
export const MOST_PIXELS = 60_000_000;
export const PICTURE_SIDE = 1024;

/** Look into the file itself. Its name and its type can say anything. */
export function sniff(bytes: Uint8Array): { kind: Kind; width: number; height: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (at: number, n: number) => String.fromCharCode(...bytes.subarray(at, at + n));
  const size = bytes.length;
  if (size >= 24 && view.getUint32(0) === 0x89504e47 && text(12, 4) === "IHDR")
    return { kind: "png", width: view.getUint32(16), height: view.getUint32(20) };
  if (size >= 10 && /^GIF8[79]a$/.test(text(0, 6))) return { kind: "gif", width: view.getUint16(6, true), height: view.getUint16(8, true) };
  if (size >= 30 && text(0, 4) === "RIFF" && text(8, 4) === "WEBP") {
    const form = text(12, 4);
    const three = (at: number) => view.getUint16(at, true) | (bytes[at + 2] << 16);
    if (form === "VP8X") return { kind: "webp", width: three(24) + 1, height: three(27) + 1 };
    if (form === "VP8 ") return { kind: "webp", width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    if (form === "VP8L") {
      const b = view.getUint32(21, true);
      return { kind: "webp", width: (b & 0x3fff) + 1, height: ((b >>> 14) & 0x3fff) + 1 };
    }
    return null;
  }
  if (size >= 4 && view.getUint16(0) === 0xffd8) {
    for (let at = 2; at + 9 < size; ) {
      if (bytes[at] !== 0xff) return null;
      const mark = bytes[at + 1];
      if (mark === 0xff) {
        at++;
        continue;
      }
      // Frame headers hold the size. C4, C8 and CC are other tables.
      if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark))
        return { kind: "jpeg", width: view.getUint16(at + 7), height: view.getUint16(at + 5) };
      if (mark === 0xda || mark === 0xd9) return null;
      at += 2 + view.getUint16(at + 2);
    }
  }
  return null;
}
/** Why a file cannot be used, or null when it is fine. */
export function refusal(bytes: Uint8Array, total = bytes.length): string | null {
  if (total > MOST_BYTES) return "That picture is very heavy. Please choose one below 25 MB.";
  const found = sniff(bytes);
  if (!found) {
    const head = new TextDecoder().decode(bytes.subarray(0, 600)).toLowerCase();
    if (head.includes("<svg") || head.includes("<?xml")) return "SVG drawings do not fit through the door. Please save it as a PNG first.";
    return "We could not read that file. PNG, JPEG, WebP and GIF pictures work.";
  }
  if (!found.width || !found.height) return "That picture seems to be broken. Please try another one.";
  if (found.width * found.height > MOST_PIXELS || Math.max(found.width, found.height) > 16384) return "That picture is enormous. Please make it smaller first.";
  return null;
}
/** The size to keep: at most 1024 on the longer side, never larger than it was. */
export function shrunk(width: number, height: number, most = PICTURE_SIDE): [number, number] {
  const k = Math.min(1, most / Math.max(width, height));
  return [Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k))];
}

/** Turn a picture into a sticker: a plain background goes, a handful of clean
 * colours stays, and a white edge runs round the shape. Straight alpha in and out;
 * the result is wider by `edge` on every side. */
export function stickerOf(data: Uint8ClampedArray, width: number, height: number, colors = 7): { data: Uint8ClampedArray; width: number; height: number } {
  const count = width * height;
  const solid = new Uint8Array(count);
  let clear = 0;
  for (let i = 0; i < count; i++) {
    solid[i] = data[i * 4 + 3] > 127 ? 1 : 0;
    clear += 1 - solid[i];
  }
  // A photo without holes may stand on one plain colour. Take it away from outside.
  if (clear < count * 0.01) {
    const rim: number[] = [];
    for (let x = 0; x < width; x++) rim.push(x, (height - 1) * width + x);
    for (let y = 1; y < height - 1; y++) rim.push(y * width, y * width + width - 1);
    const middle = [0, 1, 2].map((c) => rim.map((i) => data[i * 4 + c]).sort((a, b) => a - b)[rim.length >> 1]);
    const like = (i: number) => Math.abs(data[i * 4] - middle[0]) + Math.abs(data[i * 4 + 1] - middle[1]) + Math.abs(data[i * 4 + 2] - middle[2]) < 66;
    if (rim.filter(like).length > rim.length * 0.8) {
      const queue = rim.filter(like);
      for (const i of queue) solid[i] = 0;
      while (queue.length) {
        const i = queue.pop()!, x = i % width;
        for (const n of [x ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width])
          if (n >= 0 && n < count && solid[n] && like(n)) (solid[n] = 0), queue.push(n);
      }
      // A plain sheet of paper is a sticker too.
      if (!solid.some(Boolean)) solid.fill(1);
    }
  }
  // Choose the colours: a few rounds of k-means, begun with colours far apart.
  const sample: number[][] = [];
  const stride = Math.max(1, Math.floor(count / 4000));
  for (let i = 0; i < count; i += stride) if (solid[i]) sample.push([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
  const far = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 * 0.9 + (a[1] - b[1]) ** 2 * 1.5 + (a[2] - b[2]) ** 2 * 0.7;
  const pens = sample.length ? [sample[sample.length >> 1]] : [[255, 255, 255]];
  while (pens.length < colors && sample.length) {
    let next = sample[0], most = 0;
    for (const s of sample) {
      const d = Math.min(...pens.map((p) => far(p, s)));
      if (d > most) (most = d), (next = s);
    }
    if (most < 500) break;
    pens.push(next);
  }
  const nearest = (r: number, g: number, b: number) => {
    let best = 0, most = Infinity;
    for (let i = 0; i < pens.length; i++) {
      const d = far(pens[i], [r, g, b]);
      if (d < most) (most = d), (best = i);
    }
    return best;
  };
  for (let round = 0; round < 6; round++) {
    const sums = pens.map(() => [0, 0, 0, 0]);
    for (const [r, g, b] of sample) {
      const s = sums[nearest(r, g, b)];
      (s[0] += r), (s[1] += g), (s[2] += b), s[3]++;
    }
    sums.forEach((s, i) => s[3] && (pens[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]));
  }
  // Print colours are a little stronger than the photo.
  const inks = pens.map(([r, g, b]) => {
    const grey = (r + g + b) / 3;
    return [r, g, b].map((c) => Math.min(255, Math.max(0, grey + (c - grey) * 1.25)));
  });
  let kind = new Uint8Array(count);
  for (let i = 0; i < count; i++) kind[i] = solid[i] ? nearest(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) : 255;
  // Specks give way to what most of their neighbours are.
  for (let round = 0; round < 2; round++) {
    const next = kind.slice(), votes = new Uint8Array(pens.length);
    for (let y = 1; y < height - 1; y++)
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        if (kind[i] === 255) continue;
        votes.fill(0);
        for (const n of [i, i - 1, i + 1, i - width, i + width, i - width - 1, i - width + 1, i + width - 1, i + width + 1]) if (kind[n] !== 255) votes[kind[n]]++;
        next[i] = votes.indexOf(Math.max(...votes));
      }
    kind = next;
  }
  const edge = Math.max(5, Math.round(Math.max(width, height) * 0.055));
  const w = width + edge * 2, h = height + edge * 2;
  const out = new Uint8ClampedArray(w * h * 4);
  // How far each pixel is from the shape, in two sweeps (after Felzenszwalb and
  // Huttenlocher this would be exact, a chamfer of 3 and 4 is close enough here).
  const away = new Float32Array(w * h).fill(1e6);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (solid[y * width + x]) away[(y + edge) * w + x + edge] = 0;
  const relax = (i: number, n: number, d: number) => (away[i] = Math.min(away[i], away[n] + d));
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    relax(i, i - 1, 1), relax(i, i - w, 1), relax(i, i - w - 1, 1.36), relax(i, i - w + 1, 1.36);
  }
  for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) {
    const i = y * w + x;
    relax(i, i + 1, 1), relax(i, i + w, 1), relax(i, i + w + 1, 1.36), relax(i, i + w - 1, 1.36);
  }
  for (let i = 0; i < w * h; i++) {
    const x = (i % w) - edge, y = Math.floor(i / w) - edge;
    const inside = away[i] === 0;
    const ink = inside ? inks[kind[y * width + x]] : [255, 250, 238];
    out.set(ink, i * 4);
    out[i * 4 + 3] = inside ? 255 : 255 * Math.min(1, Math.max(0, edge - 1.5 - away[i]));
  }
  return { data: out, width: w, height: h };
}
