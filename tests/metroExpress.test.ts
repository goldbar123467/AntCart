import * as T from "three";
import { describe, it, expect } from "vitest";
import { expressCoach, lastBell } from "../src/render/metroExpress";

describe("Metro express", () => {
  it("keeps every solid surface inside the original train envelope even during portal clipping", () => {
    const scene = new T.Scene(),
      coach = expressCoach();
    const tick = lastBell(scene, new T.MeshBasicMaterial(), new T.Texture());
    // Bounds measured in local metres from the old Blender Express mesh.
    const limit = new T.Box3(new T.Vector3(-12.288, -0.001, -2.353), new T.Vector3(12.288, 6.253, 2.353));
    coach.computeBoundingBox();
    const swept = coach.boundingBox!.clone(),
      part = new T.Box3();
    const frame = new T.Matrix4(),
      local = new T.Matrix4(),
      adjust = new T.Matrix4();
    const pilot = scene.getObjectByName("Brakeman")!;
    let min = Infinity,
      max = -Infinity;
    for (let j = 0; j < 80; j++) {
      frame
        .makeRotationY(0.12 * j)
        .setPosition(j, 1.7, j - 6)
        .scale(new T.Vector3((j + 1) / 80, 1, 1));
      tick(frame, j / 15);
      scene.updateMatrixWorld();
      adjust.copy(frame).invert();
      min = Math.min(min, pilot.position.y);
      max = Math.max(max, pilot.position.y);
      scene.traverseVisible((obj) => {
        if (!(obj instanceof T.Mesh)) return;
        obj.geometry.computeBoundingBox();
        part.copy(obj.geometry.boundingBox).applyMatrix4(local.multiplyMatrices(adjust, obj.matrixWorld));
        swept.union(part);
      });
    }
    expect(limit.containsBox(swept)).toBe(true);
    expect(swept.min.x).toBeCloseTo(-12.27, 2);
    expect(max - min).toBeGreaterThan(0.15);
    tick(undefined, 6);
    expect(scene.getObjectByName("Last Bell")?.visible).toBe(false);
  });
});
