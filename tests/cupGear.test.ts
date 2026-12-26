import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { beforeAll, describe, expect, it } from "vitest";
import { animateRacer, createRacer, disposeRacer, equipRacer, setCupGear } from "../src/render/karts";
import { cups } from "../src/game/simulation/cups";

let kit: T.Group;
beforeAll(async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const load = async (name: string) =>
    (
      await loader.parseAsync(
        Uint8Array.from(readFileSync("public/assets/karts/" + name + ".glb")).buffer,
        "",
      )
    ).scene;
  kit = await load("foundry");
  kit.add(await load("wings"));
  kit.userData.racerAtlas = new T.Texture();
});

// Read the same current transform palette uploaded to the sun depth pass.
function joints(mesh: T.Mesh) {
  const material = mesh.customDepthMaterial!;
  const shader = { uniforms: {}, vertexShader: "" } as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader, {} as T.WebGLRenderer);
  return shader.uniforms.joints.value as T.Matrix4[];
}

function activeMesh(group: T.Group) {
  const result: T.Mesh[] = [];
  group.traverseVisible((m) => {
    if (m instanceof T.Mesh) result.push(m);
  });
  return result;
}

const trophies = cups.map(({ id, trophy }) => [id, trophy] as const);
describe("cup gear", () => {
  it.each(trophies)("refreshes %s on foil toggles without losing ink or changing the shape", (id, name) => {
    const racer = createRacer(kit);
    setCupGear(racer, id);
    const base = racer.getObjectByName(name) as T.Mesh;
    let disposed = false;
    base.geometry.addEventListener("dispose", () => {
      disposed = true;
    });
    setCupGear(racer, id, true);
    const foil = racer.getObjectByName(name) as T.Mesh;
    expect(disposed).toBe(true);
    expect(foil).not.toBe(base);
    expect(activeMesh(racer)).toHaveLength(2);
    const a = base.geometry.attributes,
      b = foil.geometry.attributes;
    expect(b.position.array).toEqual(a.position.array);
    const ink = new T.Color();
    let gold = 0,
      matchingInk = 0;
    for (let i = 0; i < b.color.count; ++i) {
      if (ink.fromBufferAttribute(b.color as T.BufferAttribute, i).getHex() === 0x100a28) {
        expect(ink.fromBufferAttribute(a.color as T.BufferAttribute, i).getHex()).toBe(0x100a28);
        matchingInk++;
      }
      if (b.color.getX(i) > 0.9 && b.color.getY(i) > 0.2 && b.color.getZ(i) < 0.05) ++gold;
    }
    expect(gold).toBeGreaterThan(10);
    expect(matchingInk).toBeGreaterThan(10);
    expect(b.color.array).not.toEqual(a.color.array);
    setCupGear(racer, id, true);
    expect(racer.getObjectByName(name)).toBe(foil);
    setCupGear(racer, id, false);
    expect((racer.getObjectByName(name) as T.Mesh).geometry.attributes.color.array).toEqual(a.color.array);
    disposeRacer(racer);
  });

  it.each(["boost", "trick"])("opens Tidebreaker's jaw and fins on %s and springs closed", (action) => {
    const pilot = createRacer(kit);
    setCupGear(pilot, "rip");
    const mesh = pilot.getObjectByName("Tidebreaker") as T.Mesh;
    const p = mesh.geometry.attributes.position;
    let tip = 0,
      chin = -1;
    for (let i = 0; i < p.count; i++) {
      if (p.getX(i) > p.getX(tip)) tip = i;
      if (Math.abs(p.getX(i)) < 0.001 && Math.abs(p.getY(i) - 0.73) < 0.001) chin = i;
    }
    expect(chin).toBeGreaterThan(0);
    const closedTip = p.getY(tip),
      closedChin = p.getY(chin);
    for (let i = 0; i < 8; ++i)
      animateRacer(pilot, 1 / 60, 0, 0, action === "boost" ? 1 : 0, 0, false, action === "trick");
    expect(p.getY(tip) - closedTip).toBeGreaterThan(0.16);
    expect(closedChin - p.getY(chin)).toBeGreaterThan(0.06);
    for (let i = 0; i < 25; ++i) animateRacer(pilot, 1 / 60, 0, 0, 0, 0, false);
    expect(Math.abs(p.getY(tip) - closedTip)).toBeLessThan(0.035);
    expect(Math.abs(p.getY(chin) - closedChin)).toBeLessThan(0.004);
    disposeRacer(pilot);
  });
  it.each([0, 1, 2, 3])(
    "stays on driver %i through cornering, boost, hit and finish on all five frames",
    (driver) => {
      for (let frame = 0; frame < 5; ++frame) {
        const racer = createRacer(kit, undefined, driver, frame);
        const [body] = activeMesh(racer);
        const matrices = joints(body);
        // Body joint 0, 3 or 4 wheels, steering, torso, head, L/R feelers.
        const head = frame === 2 ? 6 : 7;
        for (const [id, name] of trophies) {
          setCupGear(racer, id);
          expect(activeMesh(racer)).toHaveLength(2);
          const mesh = racer.getObjectByName(name) as T.Mesh;
          const g = mesh.geometry;
          expect(g.groups).toHaveLength(0);
          expect(g.index!.count / 3).toBeLessThan(220);
          const position = g.attributes.position;
          const initial = position.array.slice();
          const array = position.array;
          const p = new T.Vector3();
          const radius = g.boundingSphere!;
          let maxRadius = 0;
          for (let i = 0; i < 8; ++i) {
            animateRacer(racer, 1 / 12, 36, i % 2 ? 1 : -1, i < 5 ? 1 : 0, i === 5 ? 1 : 0, i === 7);
            expect(mesh.matrix.equals(matrices[head])).toBe(true);
            expect(position.array).toBe(array);
            for (let j = 0; j < position.count; ++j) {
              p.fromBufferAttribute(position, j);
              maxRadius = Math.max(maxRadius, p.distanceTo(radius.center));
            }
          }
          expect(maxRadius).toBeLessThan(radius.radius);
          expect(array.some((v, i) => v !== initial[i])).toBe(true);
        }
        disposeRacer(racer);
      }
    },
  );
  it("survives repainting, avoids duplicate meshes on re-equip and releases draw data", () => {
    const racer = createRacer(kit);
    const body = activeMesh(racer)[0];
    for (const [id, name] of trophies) {
      setCupGear(racer, id);
      const mesh = racer.getObjectByName(name) as T.Mesh<T.BufferGeometry, T.Material>;
      let freed = 0;
      mesh.geometry.addEventListener("dispose", () => {
        freed++;
      });
      mesh.material.addEventListener("dispose", () => {
        freed++;
      });
      equipRacer(racer, "trophy-sushi");
      setCupGear(racer, id);
      expect(racer.getObjectByName(name)).toBe(mesh);
      expect(activeMesh(racer)).toEqual([body, mesh]);
      expect(freed).toBe(0);
      for (const invalid of [null, "unknown", "__proto__"]) {
        setCupGear(racer, invalid);
        expect(activeMesh(racer)).toEqual([body]);
      }
      expect(mesh.parent).toBeNull();
      expect(freed).toBe(2);
    }
    disposeRacer(racer);
    setCupGear(racer, "pirate");
    expect(activeMesh(racer)).toHaveLength(0);
  });
});
// Test the real quantized feeler vertices against each animated trophy, including
// the inverted ink shells. A disjoint separating plane in head space proves
// clearance for the full triangle, even when a feeler sweeps through its arc.
function clearance(body: T.Mesh, index: number, transforms: T.Matrix4[], trophy: T.Mesh) {
  const inv = transforms[index].clone().invert();
  const local = [inv.clone().multiply(transforms[index + 1]), inv.clone().multiply(transforms[index + 2])];
  const attrs = body.geometry.attributes,
    ids = body.geometry.index!;
  const tm = trophy.geometry.index!,
    vertices = trophy.geometry.attributes.position;
  const plate: T.Triangle[] = [];
  for (let i = 0; i < tm.count; i += 3) {
    const t = new T.Triangle();
    t.a.fromBufferAttribute(vertices, tm.getX(i));
    t.b.fromBufferAttribute(vertices, tm.getX(i + 1));
    t.c.fromBufferAttribute(vertices, tm.getX(i + 2));
    plate.push(t);
  }
  const bounds = plate.map((t) => new T.Box3().setFromPoints([t.a, t.b, t.c]));
  const feeler = new T.Triangle(),
    box = new T.Box3();
  const points = [feeler.a, feeler.b, feeler.c];
  let seen = 0;
  for (let i = 0; i < ids.count; i += 3) {
    const bone = attrs.jointPaint.getX(ids.getX(i)) - index - 1;
    if (bone < 0 || bone > 1) continue;
    seen |= 1 << bone;
    for (let p = 0; p < 3; p++)
      points[p].fromBufferAttribute(attrs.position, ids.getX(i + p)).applyMatrix4(local[bone]);
    box.setFromPoints(points);
    for (let k = 0; k < bounds.length; k++) {
      if (!box.intersectsBox(bounds[k])) continue;
      if (!box.intersectsTriangle(plate[k]) || !bounds[k].intersectsTriangle(feeler)) continue;
      return [k, feeler, plate[k]];
    }
  }
  expect(seen).toBe(3);
  return null;
}
it.each([0, 1, 2, 3])("clears both moving feelers on driver %i", (driver) => {
  const racer = createRacer(kit, undefined, driver);
  const [body] = activeMesh(racer);
  const palette = joints(body);
  for (const [id, name] of trophies) {
    setCupGear(racer, id);
    const gear = racer.getObjectByName(name) as T.Mesh;
    for (let i = 0; i < 16; i++) {
      animateRacer(racer, 1 / 10, 40, i % 2 ? 1 : -1, i < 10 ? 1 : 0, i % 3 ? 0 : 1, false);
      expect(clearance(body, 7, palette, gear), name + " frame " + i).toBeNull();
    }
  }
  disposeRacer(racer);
});
