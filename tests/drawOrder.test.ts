import * as T from "three";
import { describe, expect, it } from "vitest";
import { layers, orderDraws } from "../src/render/drawOrder";
import { installSectors } from "../src/render/sectors";

function mesh(name: string, size: [number, number, number], options: T.MeshBasicMaterialParameters = {}) {
  const m = new T.Mesh(new T.BoxGeometry(...size), new T.MeshBasicMaterial(options));
  m.name = name;
  return m;
}

describe("draw order", () => {
  it("draws from the kart outwards and the sky last", () => {
    const scene = new T.Scene(),
      road = new T.Group(),
      racer = new T.Group();
    const sky = mesh("sky", [700, 700, 700], { depthWrite: false });
    sky.renderOrder = -10;
    const asphalt = mesh("asphalt", [500, 40, 300]),
      rail = mesh("rail", [500, 40, 300]),
      girder = mesh("girder", [500, 40, 300]),
      sea = mesh("sea", [1500, 0, 1500]),
      hills = mesh("hills", [1100, 90, 1000]),
      shops = mesh("shops", [450, 50, 250]),
      kart = mesh("kart", [2, 1, 3]);
    asphalt.receiveShadow = girder.castShadow = true;
    road.add(asphalt, rail, girder);
    racer.add(kart);
    // Load order, which is also material order.
    scene.add(sky, sea, hills, shops, road, racer);
    orderDraws(scene, [racer], road);
    const drawn = [sky, sea, hills, shops, asphalt, rail, girder, kart]
      .sort((a, b) => a.renderOrder - b.renderOrder)
      .map((m) => m.name);
    expect(drawn).toEqual(["kart", "asphalt", "rail", "shops", "girder", "hills", "sea", "sky"]);
  });
  it("leaves blended meshes and deliberate overlays alone", () => {
    const scene = new T.Scene();
    const glow = mesh("glow", [400, 10, 400], { transparent: true, depthWrite: false }),
      decal = mesh("decal", [20, 0, 4], { depthWrite: false }),
      late = mesh("late", [20, 5, 4]);
    decal.renderOrder = late.renderOrder = 12;
    scene.add(glow, decal, late);
    orderDraws(scene, []);
    expect([glow.renderOrder, decal.renderOrder, late.renderOrder]).toEqual([0, 12, 12]);
    expect(layers.city).toBeLessThan(12);
    expect(layers.far).toBeGreaterThan(12);
  });
});

it("draws a print after whatever it is printed on", () => {
  const scene = new T.Scene();
  const sign = mesh("sign", [600, 60, 400], { map: new T.Texture(), alphaTest: 0.5 }),
    crates = mesh("crates", [1250, 100, 1000]);
  scene.add(sign, crates);
  orderDraws(scene, []);
  expect(sign.renderOrder).toBeGreaterThan(crates.renderOrder);
});

describe("faded glass", () => {
  it("is skipped once its shader has faded it out", () => {
    const scene = new T.Scene(),
      glass = mesh("Tank", [10, 10, 10], { transparent: true });
    glass.userData.fade = 132;
    scene.add(glass);
    installSectors(scene);
    const camera = new T.PerspectiveCamera(60, 1, 0.1, 1000);
    const renderer = { shadowMap: { enabled: false } } as unknown as T.WebGLRenderer;
    const seen = [120, 136, 138, 300].map((z) => {
      camera.position.z = z;
      camera.updateMatrixWorld();
      scene.onBeforeRender(renderer, scene, camera, null!, null!, null!);
      return glass.visible;
    });
    expect(seen).toEqual([true, true, false, false]);
  });
});
