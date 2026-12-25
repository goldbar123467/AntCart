import * as THREE from "three";
import { toonify } from "./toon";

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
  root.add(model.clone());
  toonify(root);
  root.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const paint = part.material as THREE.MeshBasicMaterial | THREE.MeshLambertMaterial;
    if (paint.name === "Glass") {
      paint.transparent = true;
      paint.opacity = 0.18;
      paint.depthWrite = false;
      if (paint instanceof THREE.MeshLambertMaterial) paint.flatShading = true;
    }
  });
  prototypes.set(model, root);
  return root.clone();
}
