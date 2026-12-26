import { readFileSync } from "node:fs";
import { describe, expect, it, vi, afterEach } from "vitest";
import { Group, Mesh, MeshBasicMaterial, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { bakeRoad } from "../src/render/alleyBatches";

describe("Flying through a ring", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  it.each(["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt", "maki"])(
    "preserves the road and clears the camera on %s",
    async (id) => {
      vi.resetModules();
      vi.stubEnv("ANTCARTS_TRACK", id);
      const { rings, trackId } = await import("../src/render/course");
      const { flightHoops } = await import("../src/render/flightHoops");
      expect(trackId).toBe(id);
      const bytes = readFileSync("public/assets/maps/" + id + ".glb");
      const { scene } = await new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .parseAsync(Uint8Array.from(bytes).buffer, "");
      const triggers = JSON.parse(readFileSync("public/assets/maps/" + id + "/track_data.json", "utf8"));
      scene.traverse((o) => {
        if (!(o as Mesh).isMesh) return;
        const mesh = o as Mesh;
        mesh.material = new MeshBasicMaterial();
        mesh.castShadow = mesh.userData.channel === "Girders";
        mesh.visible = mesh.userData.channel !== "Collision";
      });
      bakeRoad(scene, new Group());
      const count = () => {
        let total = 0;
        scene.traverseVisible((o) => {
          if ((o as Mesh).isMesh) {
            const geo = (o as Mesh).geometry;
            total += geo.index?.count ?? geo.attributes.position.count;
          }
        });
        return total;
      };
      const total = count();
      const show = flightHoops(scene);
      expect(count()).toBe(total);
      for (const [i, r] of rings.entries()) {
        const ring = scene.getObjectByName("Updraft " + i) as Mesh;
        const center = new Vector3().fromArray(triggers.UPDRAFT_RING[i].transform.position);
        const p = new Vector3(),
          positions = ring.geometry.attributes.position;
        expect(positions.count).toBeGreaterThan(900);
        let min = 100,
          max = 0;
        for (let j = 0; j < positions.count; j++) {
          const radius = p.fromBufferAttribute(positions, j).distanceTo(center);
          min = Math.min(min, radius);
          max = Math.max(max, radius);
        }
        expect(min).toBeGreaterThan(4.3);
        expect(max).toBeLessThan(9);
        show(r.distance - 0.2);
        expect(ring.visible).toBe(true);
        show(r.distance + 3.5);
        expect(ring.visible).toBe(false);
        expect(count()).toBe(total - positions.count);
        show(r.distance + 25);
        expect(count()).toBe(total);
      }
    },
  );
});
