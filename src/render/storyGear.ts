import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mergeItem } from "./racerBatch";
import { inkPaint } from "./toon";

export interface StoryGear {
  motor?: number;
  spring?: number;
  patch?: number;
  color?: number;
  champion?: boolean;
  kart?: number;
}

export async function loadStoryModels() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return (await loader.loadAsync("/assets/story/broadcast.glb")).scene;
}

export type Model = "Deck" | "Spool" | "Punch" | "Tray" | "Lid" | "Badge13" |
  "BentCrown" | "Bracket" | "Motor" | "Patch" | "Spring";

// Source meshes only supply CPU data to mergeItem. Keep quantized offsets on
// the child and rotate the parent at the original metre-space Blender socket.
export function storyPart(source: T.Group, name: Model, color?: number) {
  const model = source.getObjectByName(name)?.clone();
  if (!model) throw new Error("Missing Tab 13 part " + name);
  const joint = new T.Group();
  joint.name = name + "Socket";
  joint.position.fromArray(model.userData.socket);
  model.position.sub(joint.position);
  if (color !== undefined) model.traverse(n => {
    if (n instanceof T.Mesh && n.material.name === (name === "Badge13" ? "Tint" : "Lamp")) {
      n.material = n.material.clone();
      n.material.color.setHex(color);
    }
  });
  joint.add(model);
  return joint;
}

export function storyInk() {
  const material = inkPaint(0xffffff, true, undefined, true);
  material.vertexColors = true;
  return material;
}

export function buildStoryGear(source: T.Group, kit: StoryGear) {
  const assembly = new T.Group();
  // The pod sits between the steering sweep and the rear tire. All mounts
  // stay under the folding wing roots and outboard of the hydro rotor.
  const axle = [0.857, 0.874, 0.633, 0.803, 0.852][kit.kart ?? 0] ?? 0.857;
  for (const side of [-1, 1]) {
    function mount(name: Model, x: number, height: number, rear: number, yaw = 0, tint?: number) {
      const part = storyPart(source, name, tint);
      part.position.set(side * (axle + x), height, rear);
      part.rotation.y = yaw * side;
      assembly.add(part);
      return part;
    }
    const accent = (rank: number) => rank > 1 ? 0xc8ff2d : undefined;
    mount("Bracket", 0, 0.331, 0.007);
    if (kit.motor) {
      // Staple Jaw's outer wing doubles back over the side pipes halfway open.
      const inset = kit.kart === 4 ? -0.083 : 0;
      mount("Motor", inset, 0.51, 0.006 + inset * 0.68, 0, accent(kit.motor));
    }
    if (kit.patch) mount("Patch", 0, 0.17, 0.007, Math.PI / 2, accent(kit.patch));
    if (kit.spring) mount("Spring", 0.142, 0.337, 0.01, Math.PI / 2, accent(kit.spring));
    if (kit.champion) {
      mount("Badge13", 0, 0.284, 0.203, 0.27, kit.color ?? 0xffc425).scale.setScalar(0.22);
      mount("BentCrown", 0, 0.284, 0.203, 0.27).scale.setScalar(0.22);
    }
  }
  const mesh = new T.Mesh(mergeItem(assembly), storyInk());
  mesh.name = "Tab13Mounts";
  return mesh;
}

/** One independent opaque draw for the player. Never alter chassis collision,
 * paint uniforms, pilot joints, glider transforms or the item RNG. */
export async function attachStoryGear(racer: T.Group, kit: StoryGear) {
  const mesh = buildStoryGear(await loadStoryModels(), kit);
  racer.add(mesh);
  return () => {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
  };
}
