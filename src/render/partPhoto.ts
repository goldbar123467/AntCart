import * as T from "three";
import type { Slot } from "../game/kartParts";
import { createPart } from "./karts";

// Pictures for the rack in the garage. Each is a real photograph of the real
// part, taken once with the renderer that is already there and then kept as a
// plain canvas, so a rack of a hundred parts costs nothing to scroll through.

const WIDTH = 224,
  HEIGHT = 152;
const album = new Map<string, HTMLCanvasElement>();
/** Where the camera stands, seen from the part. The kart drives towards -Z. */
const views: Record<Slot, readonly [number, number, number]> = {
  nose: [0.62, 0.52, -1],
  wheels: [1, 0.26, -0.55],
  engine: [0.75, 0.62, 1],
  exhaust: [0.72, 0.42, 1],
  tail: [0.6, 0.4, 1],
  topper: [0.55, 0.22, -1],
};

export const photoKey = (slot: Slot, id: string, kart: number) => [slot, id, kart].join("/");
export const developed = (key: string) => album.get(key);

export function photograph(renderer: T.WebGLRenderer, kit: T.Group, slot: Slot, id: string, kart: number) {
  const key = photoKey(slot, id, kart);
  const known = album.get(key);
  if (known) return known;
  const part = createPart(kit, slot, id, kart);
  if (!part) return null;
  const scene = new T.Scene();
  const away = new T.Vector3(...views[slot]).normalize();
  const sun = new T.DirectionalLight(0xffeedb, 2.2);
  sun.position.copy(away).applyAxisAngle(T.Object3D.DEFAULT_UP, 0.7).setY(1.1);
  scene.add(sun, new T.HemisphereLight(0xfff2fa, 0x954dda, 0.9), part.group);

  // Fit all corners of the part, not a sphere round it. Tails are very wide.
  const box = new T.Box3().setFromBufferAttribute(part.group.children[0] instanceof T.Mesh
    ? (part.group.children[0].geometry.attributes.position as T.BufferAttribute)
    : new T.BufferAttribute(new Float32Array(3), 3));
  const middle = box.getCenter(new T.Vector3());
  const lens = new T.PerspectiveCamera(20, WIDTH / HEIGHT, 0.05, 60);
  lens.position.copy(middle).add(away);
  lens.lookAt(middle);
  lens.updateMatrixWorld();
  const tall = Math.tan(T.MathUtils.degToRad(10)) * 0.88;
  let reach = 0;
  const corner = new T.Vector3();
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    lens.worldToLocal(corner);
    reach = Math.max(reach, corner.z + 1 + Math.max(Math.abs(corner.y) / tall, Math.abs(corner.x) / (tall * lens.aspect)));
  }
  lens.position.copy(middle).addScaledVector(away, reach);
  lens.updateMatrixWorld();

  const target = new T.WebGLRenderTarget(WIDTH, HEIGHT, { colorSpace: T.SRGBColorSpace, samples: 4 });
  const before = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), color: renderer.getClearColor(new T.Color()) };
  const pixels = new Uint8Array(WIDTH * HEIGHT * 4);
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, lens);
  renderer.readRenderTargetPixels(target, 0, 0, WIDTH, HEIGHT, pixels);
  renderer.setRenderTarget(before.target);
  renderer.setClearColor(before.color, before.alpha);
  target.dispose();
  part.dispose();

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ink = canvas.getContext("2d")!;
  const sheet = ink.createImageData(WIDTH, HEIGHT);
  const row = WIDTH * 4;
  for (let y = 0; y < HEIGHT; y++) sheet.data.set(pixels.subarray((HEIGHT - 1 - y) * row, (HEIGHT - y) * row), y * row);
  ink.putImageData(sheet, 0, 0);
  album.set(key, canvas);
  return canvas;
}
