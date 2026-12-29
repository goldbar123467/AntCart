import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/** The shipped racer models, put together as loadKit does in the browser. */
export async function shippedKit() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [kit, ...more] = await Promise.all(
    ["foundry", "wings", "razor", "tape", "rugpull", "flint", "jaw", "clip", "toaster", "clamp", "parts"].map(async (file) => {
      const bytes = await readFile("public/assets/karts/" + file + ".glb");
      return (await loader.parseAsync(Uint8Array.from(bytes).buffer, "")).scene;
    }),
  );
  for (const scene of more) kit.add(scene);
  kit.userData.racerAtlas = new T.Texture();
  return kit as T.Group;
}
