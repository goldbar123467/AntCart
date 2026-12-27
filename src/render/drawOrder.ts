import * as T from "three";

/**
 * Opaque layers, nearest first. A pixel the depth test rejects is never shaded,
 * so whatever tends to be in front goes first. Three sorts opaque meshes by
 * material id before distance, which in practice meant load order: the sky and
 * the water were painted across the whole screen and then covered up. Between
 * a fifth and two fifths of the world's shading ended up hidden.
 */
export const layers = { racers: -40, kerbs: -30, props: -20, road: -10, city: 0, far: 20, ground: 30, sky: 40 };

const size = new T.Vector3();

function layerOf(mesh: T.Mesh, material: T.Material) {
  // The skies follow the camera at the far plane and leave no depth behind.
  // They only show where nothing else was drawn, so they belong at the end.
  if (!material.depthWrite) return mesh.renderOrder < 0 ? layers.sky : null;
  if (mesh.renderOrder !== 0) return null;
  if (mesh instanceof T.InstancedMesh) return layers.props;
  const g = mesh.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  g.boundingBox!.getSize(size);
  const span = Math.max(size.x, size.z);
  if (span < 900) return layers.city;
  return size.y < 1 ? layers.ground : layers.far;
}

export function orderDraws(scene: T.Scene, racers: T.Object3D[], road?: T.Object3D) {
  const near = new Map<T.Object3D, number>();
  // The road surface reads the shadow map and is the dearest thing on screen.
  // Flat coloured barriers and props cost little, so they get to hide it. The
  // girders carry the deck from below and are mostly hidden by it.
  road?.traverse((o) => {
    if (o instanceof T.Mesh)
      near.set(o, o.receiveShadow ? layers.road : o.castShadow ? layers.city : layers.kerbs);
  });
  for (const racer of racers) racer.traverse((o) => near.set(o, layers.racers));
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const material: T.Material = Array.isArray(o.material) ? o.material[0] : o.material;
    // Blended meshes are sorted back to front in a list of their own.
    if (material.transparent || !material.depthTest) return;
    const layer = layerOf(o, material);
    if (layer !== null) o.renderOrder = layer === layers.sky ? layer : (near.get(o) ?? layer);
  });
}
