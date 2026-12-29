import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { beforeAll, describe, expect, it } from "vitest";
import { createBattleFx } from "../src/render/battleFx";
import { Battle } from "../src/game/simulation/battle";
import { createFlightState } from "../src/game/simulation/flight";
import { createItem } from "../src/render/armory";
import { animateFlightRig } from "../src/render/flightRig";
import { animateRacer, createRacer, disposeRacer, equipRacer, setRacerTier } from "../src/render/karts";
import { MAX_JOINTS, MAX_PAINTS } from "../src/render/toon";

let kit: T.Group;
beforeAll(async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  async function asset(file: string) {
    const bytes = await readFile("public/assets/karts/" + file + ".glb");
    return (await loader.parseAsync(Uint8Array.from(bytes).buffer, "")).scene;
  }
  kit = await asset("foundry");
  kit.add(await asset("wings"));
  kit.userData.racerAtlas = new T.Texture();
});

function inspect(mesh: T.Mesh) {
  const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
  const material = mesh.material as T.Material;
  material.onBeforeCompile(shader as never, {} as T.WebGLRenderer);
  return shader.uniforms as {
    joints: { value: T.Matrix4[] };
    inks: { value: T.Vector4[] };
  };
}

describe("racer and effect draw budgets", () => {
  it("fits all 20 articulated pairings into one material and a WebGL2 joint budget", () => {
    for (let i = 0; i < 20; i++) {
      const kart = createRacer(kit, undefined, Math.floor(i / 5), i % 5);
      expect(kart.children).toHaveLength(1);
      const mesh = kart.children[0] as T.Mesh;
      expect(mesh.isMesh && mesh.castShadow && mesh.receiveShadow).toBe(true);
      expect(mesh.customDepthMaterial).toBeInstanceOf(T.MeshDepthMaterial);
      const { geometry } = mesh;
      expect(geometry.groups).toHaveLength(0);
      const data = geometry.attributes.jointPaint;
      let joint = 0, paint = 0;
      for (let v = 0; v < data.count; v++) {
        joint = Math.max(joint, data.getX(v));
        paint = Math.max(paint, data.getY(v));
      }
      expect(joint).toBeLessThan(MAX_JOINTS);
      expect(paint).toBeLessThan(MAX_PAINTS);
      const pose = inspect(mesh);
      const front = pose.joints.value[1].clone();
      animateRacer(kart, 1 / 60, 25, 0.7, 1, 0, false);
      expect(front.equals(pose.joints.value[1])).toBe(false);
      // Verify the tighter folded bound against rendered vertices after a
      // boost/steer pose, including the tipped antennae and both exhausts.
      const { start, count } = geometry.drawRange;
      const point = new T.Vector3();
      const bounds = geometry.boundingSphere!;
      let extent = 0;
      for (let j = start; j < start + count; ++j) {
        const i = geometry.index!.getX(j);
        point.fromBufferAttribute(geometry.attributes.position, i).applyMatrix4(pose.joints.value[data.getX(i)]);
        extent = Math.max(extent, point.distanceTo(bounds.center));
      }
      expect(extent).toBeLessThan(bounds.radius);
      disposeRacer(kart);
    }
  });

  it("uses camera hysteresis, keeps joint time across passes and preserves all player detail", () => {
    const player = createRacer(kit);
    const rival = createRacer(kit, 0x00bbff);
    const lod = rival.children[0] as T.LOD;
    const camera = new T.PerspectiveCamera();
    const mesh = lod.levels[0].object as T.Mesh;
    const joints = inspect(mesh).joints.value;
    const initial = joints[1].clone();
    function at(distance: number) {
      camera.position.z = distance;
      camera.updateMatrixWorld();
      lod.update(camera);
      return lod.getCurrentLevel();
    }
    const count = (player.children[0] as T.Mesh).geometry.drawRange.count;
    setRacerTier(player, "low");
    setRacerTier(rival, "low");
    expect(at(11)).toBe(1);
    expect(at(8.6)).toBe(1);
    const motion = createFlightState();
    motion.prop = 1;
    for (const car of [rival, player]) {
      animateFlightRig(car, motion, 1 / 60, 27);
      animateRacer(car, 1 / 60, 27, 0.4, 0, 0, false);
    }
    expect((rival.getObjectByName("HydroBubbles") as T.InstancedMesh).count).toBe(6);
    expect((player.getObjectByName("HydroBubbles") as T.InstancedMesh).count).toBe(18);
    expect(joints[1].equals(initial)).toBe(true);
    expect(at(8)).toBe(0);
    mesh.onBeforeRender({} as T.WebGLRenderer, new T.Scene(), camera, mesh.geometry, mesh.material as T.Material, new T.Group());
    expect(joints[1].equals(inspect(player.children[0] as T.Mesh).joints.value[1])).toBe(true);
    expect(at(8.6)).toBe(0);
    expect(at(11)).toBe(1);
    setRacerTier(rival, "high");
    expect(at(11)).toBe(0);
    motion.prop = 0;
    animateFlightRig(player, motion, 1 / 60, 27);
    expect((player.children[0] as T.Mesh).geometry.drawRange.count).toBe(count);
    disposeRacer(rival);
    disposeRacer(player);
  });

  it("distinguishes every district wrap on all chassis and restores original inks", () => {
    for (let i = 0; i < 5; ++i) {
      const racer = createRacer(kit, undefined, i % 4, i);
      const inks = inspect(racer.children[0] as T.Mesh).inks.value;
      const initial = inks.map(v => v.clone());
      const colors = new Set<string>();
      for (const patch of ["sushi", "stereo", "transfer"]) {
        equipRacer(racer, "trophy-" + patch);
        const changed = inks.filter((v, n) => !v.equals(initial[n]));
        expect(changed.length).toBeGreaterThan(5);
        expect(new Set(changed.map(v => v.toArray().slice(0, 3).join(","))).size).toBe(3);
        colors.add(JSON.stringify(inks));
      }
      expect(colors.size).toBe(3);
      equipRacer(racer, null);
      expect(inks).toEqual(initial);
      disposeRacer(racer);
    }
  });

  it("isolates preview resources, paint, props, hinge states and draw ranges", () => {
    const a = createRacer(kit), b = createRacer(kit);
    const left = a.children[0] as T.Mesh, right = b.children[0] as T.Mesh;
    expect(left.geometry.index).not.toBe(right.geometry.index);
    const original = { ...right.geometry.drawRange };
    const paints = inspect(left).inks.value;
    const other = inspect(right).inks.value;
    expect(paints).toEqual(other);
    equipRacer(a, "wrap-crimson-mandible");
    expect(paints).not.toEqual(other);
    equipRacer(a, null);
    expect(paints).toEqual(other);
    const motion = createFlightState();
    motion.wing = 1;
    animateFlightRig(a, motion, 1 / 60, 32);
    expect(a.getObjectByName("Slipstreams")?.visible).toBe(true);
    expect(left.geometry.drawRange.count).toBeGreaterThan(original.count);
    expect(left.geometry.drawRange.start).toBe(original.start);
    motion.wing = 0;
    motion.prop = 1;
    animateFlightRig(a, motion, 1 / 60, 25);
    expect(left.geometry.drawRange.start).toBe(0);
    expect(a.getObjectByName("HydroBubbles")).toBeInstanceOf(T.InstancedMesh);
    expect(right.geometry.drawRange).toEqual(original);
    motion.prop = 0;
    animateFlightRig(a, motion, 1 / 60, 30);
    expect(left.geometry.drawRange).toEqual(original);
    expect(a.children).toHaveLength(1);
    let releases = 0;
    left.geometry.addEventListener("dispose", () => releases++);
    disposeRacer(a);
    disposeRacer(a);
    expect(releases).toBe(1);
    expect(a.children).toHaveLength(0);
    expect(b.children).toHaveLength(1);
  });

  it("uses one pooled draw per active effect and clears inactive draws", () => {
    const scene = new T.Scene();
    const cars = Array.from({ length: 8 }, () => new T.Group());
    const b = new Battle(cars.map(() => 80), 1000, () => {}, [{ start: 200, end: 400, length: 120, side: -1 }]);
    const run = createBattleFx(scene, kit, cars, () => ({ position: new T.Vector3(), heading: 0 }));
    for (const r of b.riders) r.nitro = r.shield = r.phase = 1;
    for (let i = 0; i < 17; i++) {
      b.shots.push({ kind: 1, owner: 0, target: 1, distance: 1, lane: 0, service: false, life: 4 });
    }
    run(b, 1);
    expect(scene.children.filter(n => n.visible)).toHaveLength(6);
    expect((scene.getObjectByName("Nitro") as T.InstancedMesh).count).toBe(16);
    expect((scene.getObjectByName("Shock") as T.InstancedMesh).count).toBe(17);
    expect((scene.getObjectByName("Arcs") as T.LineSegments).geometry.drawRange.count).toBe(17 * 3 * 13 * 2);
    b.reset();
    run(b, 2);
    expect(scene.children.some(n => n.visible)).toBe(false);
  });

  it("keeps only the question core and shield glass as separate batches", () => {
    for (let kind = -1; kind <= 5; kind++) {
      const item = createItem(kit, kind);
      expect(item.children).toHaveLength(kind === -1 || kind === 4 ? 2 : 1);
      for (const part of item.children as T.Mesh[]) {
        expect(part.geometry.index!.count).toBeGreaterThan(0);
        expect(part.geometry.attributes.color.count).toBe(part.geometry.attributes.position.count);
      }
      if (kind === -1) {
        expect(item.getObjectByName("Prism")?.parent).toBe(item);
        expect(item.getObjectByName("Core")?.parent).toBe(item);
      }
    }
  });
});
