import * as THREE from "three";
import { inkPaint } from "./toon";
import { mergeItem } from "./racerBatch";

const itemNames = ["Prism", "Nitro", "Shock", "Slick", "Pulse", "Aegis", "Magnet"] as const;

// Share geometry and immutable paints while preserving independent transforms.
const prototypes = new WeakMap<THREE.Object3D, THREE.Group>();

// Models live in the same packed kit as the vehicles. The game owns lifetime,
// movement and simulation. Keep quantized child scales intact under a unit root.
export function createItem(kit: THREE.Group, index: number): THREE.Object3D {
  const key = itemNames[index + 1];
  const model = key && kit.getObjectByName(key);
  if (!model) throw new RangeError("Unknown armory model " + index);
  const existing = prototypes.get(model);
  if (existing) return existing.clone();
  const root = new THREE.Group();
  root.name = key + "Effect";
  const source = model.clone();
  const core = source.getObjectByName("Core");
  core?.removeFromParent();
  const glass = (part: THREE.Mesh) => (part.material as THREE.Material).name === "Glass";
  function part(name: string, geometry: THREE.BufferGeometry, shield = false) {
    const paint = inkPaint(0xffffff, false, undefined, true);
    paint.vertexColors = true;
    if (shield) {
      paint.transparent = true;
      paint.opacity = 0.18;
      paint.depthWrite = false;
      paint.flatShading = true;
    }
    const mesh = new THREE.Mesh(geometry, paint);
    mesh.name = name;
    root.add(mesh);
  }
  part(key, mergeItem(source, (p) => !glass(p)));
  if (core) part("Core", mergeItem(core));
  if (key === "Aegis") part("Glass", mergeItem(source, glass), true);
  prototypes.set(model, root);
  return root.clone();
}
