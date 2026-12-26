import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { BufferAttribute, Group, Mesh, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { createFlightState } from "../src/game/simulation/flight";
import { trails } from "../src/game/economy/trails";
import { animateFlightRig, attachFlightRig, disposeFlightRig, setFlightTrail } from "../src/render/flightRig";

let kit: Group;

beforeAll(async () => {
  const file = readFileSync("public/assets/karts/wings.glb");
  kit = (
    await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(file).buffer, "")
  ).scene;
});

function enabledMeshes(racer: Group) {
  const visible: Mesh[] = [];
  racer.traverseVisible((obj) => {
    if (obj instanceof Mesh) visible.push(obj);
  });
  return visible;
}

describe("district trails", () => {
  it.each([0, 1, 2, 3, 4])("uses one in-bounds moving graphic on glider %i with each trail", (kart) => {
    const racer = new Group();
    const rig = attachFlightRig(racer, kit, kart);
    const state = createFlightState();
    const p = new Vector3();
    const air = new Set<number>(),
      wet = new Set<number>();
    let mesh: Mesh | undefined;
    for (const trail of trails) {
      setFlightTrail(racer, trail.track);
      for (const water of [false, true]) {
        state.wing = water ? 0 : 1;
        state.prop = water ? 1 : 0;
        state.bank = water ? -0.14 : 0.596;
        state.pitch = water ? -0.03 : -0.398;
        animateFlightRig(racer, state, 1 / 60, 42);
        const visible = enabledMeshes(racer);
        expect(visible).toHaveLength(1);
        const [current] = visible;
        expect(current.name).toBe("District trail");
        if (mesh) expect(current).toBe(mesh);
        mesh = current;
        const g = current.geometry;
        const { count } = g.drawRange;
        expect(g.groups).toHaveLength(0);
        expect(count).toBeGreaterThan(0);
        expect(count).toBeLessThanOrEqual(g.index!.count);
        (water ? wet : air).add(count);
        const position = g.getAttribute("position") as BufferAttribute;
        const rgb = g.getAttribute("color") as BufferAttribute;
        const inkVersion = rgb.version;
        const first = position.array.slice();
        const array = position.array;
        animateFlightRig(racer, state, 1 / 10, 42);
        expect(position.array).toBe(array);
        expect(array.some((a, i) => a !== first[i])).toBe(true);
        expect(rgb.version).toBe(inkVersion);
        let maxRadius = 0;
        for (let i = 0; i < count; ++i) {
          p.fromBufferAttribute(position, g.index!.getX(i));
          maxRadius = Math.max(maxRadius, p.distanceTo(g.boundingSphere!.center));
        }
        expect(maxRadius).toBeLessThan(g.boundingSphere!.radius);
        expect(rig.wind.mesh.visible && !water).toBe(false);
        expect(rig.spray.visible && water).toBe(false);
      }
    }
    // Distinct topology survives after removing all colour information.
    expect(air.size).toBe(trails.length);
    expect(wet.size).toBe(trails.length);
    state.prop = 0;
    animateFlightRig(racer, state, 1 / 60, 32);
    expect(enabledMeshes(racer)).toHaveLength(0);
    let freed = 0;
    mesh!.geometry.addEventListener("dispose", () => {
      freed++;
    });
    disposeFlightRig(racer);
    expect(freed).toBe(1);
  });

  it("defers ink changes while folding and refreshes the same mesh on redeploy", () => {
    const racer = new Group();
    attachFlightRig(racer, kit, 4);
    const state = createFlightState();
    setFlightTrail(racer, "roof");
    state.wing = 0.5;
    animateFlightRig(racer, state, 1 / 60, 31);
    expect(enabledMeshes(racer)).toHaveLength(0);
    state.wing = 1;
    animateFlightRig(racer, state, 1 / 60, 31);
    const [mesh] = enabledMeshes(racer);
    const ink = mesh.geometry.getAttribute("color") as BufferAttribute;
    const first = ink.version;
    setFlightTrail(racer, "roof");
    animateFlightRig(racer, state, 1 / 60, 31);
    expect(ink.version).toBe(first);
    setFlightTrail(racer, "metro");
    state.wing = 0.4;
    animateFlightRig(racer, state, 1 / 60, 31);
    expect(enabledMeshes(racer)).toHaveLength(0);
    expect(ink.version).toBe(first);
    state.wing = 1;
    animateFlightRig(racer, state, 1 / 60, 31);
    expect(enabledMeshes(racer)[0]).toBe(mesh);
    expect(ink.version).toBe(first + 1);
    setFlightTrail(racer, "tokyo");
    animateFlightRig(racer, state, 1 / 60, 31);
    expect(enabledMeshes(racer)[0]).toBe(mesh);
    expect(ink.version).toBe(first + 2);
    setFlightTrail(racer, null);
    expect(mesh.parent).toBeNull();
    disposeFlightRig(racer);
  });

  it("leaves rivals untouched and restores stock effects on removal or an unknown id", () => {
    const player = new Group(),
      rival = new Group();
    const p = attachFlightRig(player, kit, 2);
    const r = attachFlightRig(rival, kit, 2);
    const state = createFlightState();
    for (const removal of [null, "not-a-trail", "__proto__"]) {
      state.wing = 1;
      state.prop = 0;
      setFlightTrail(player, "yuzu");
      animateFlightRig(player, state, 1 / 60, 31);
      animateFlightRig(rival, state, 1 / 60, 31);
      expect(enabledMeshes(player)[0].name).toBe("District trail");
      expect(enabledMeshes(rival)[0]).toBe(r.wind.mesh);
      setFlightTrail(player, removal);
      animateFlightRig(player, state, 1 / 60, 31);
      expect(enabledMeshes(player)[0]).toBe(p.wind.mesh);
      state.wing = 0;
      state.prop = 1;
      animateFlightRig(player, state, 1 / 60, 31);
      expect(enabledMeshes(player)[0]).toBe(p.spray);
    }
    disposeFlightRig(player);
    disposeFlightRig(rival);
  });
});
