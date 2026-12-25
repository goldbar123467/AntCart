import * as T from "three";

// Dispose GPU allocations once per resource. Keep the atlas alive across garage
// previews. Three can lazily re-upload retained source buffers after a hub visit.
export function releaseGraph(root: T.Object3D, keep?: T.Texture) {
  const seen = new Set<unknown>();
  function release(x: unknown) {
    if (!x || x === keep || seen.has(x)) return;
    seen.add(x);
    if (x instanceof T.Texture || x instanceof T.BufferGeometry) x.dispose();
    else if (x instanceof T.Material) {
      for (const v of Object.values(x)) if (v instanceof T.Texture) release(v);
      if (x instanceof T.ShaderMaterial) for (const entry of Object.values(x.uniforms)) release(entry.value);
      x.dispose();
    }
  }
  root.traverse((n) => {
    const mesh = n as T.Mesh;
    release(mesh.geometry);
    if (Array.isArray(mesh.material)) mesh.material.forEach(release);
    else release(mesh.material);
    release(mesh.customDepthMaterial);
    release(mesh.customDistanceMaterial);
    if (mesh instanceof T.InstancedMesh || mesh instanceof T.BatchedMesh) mesh.dispose();
    if (n instanceof T.DirectionalLight && n.shadow.map) {
      n.shadow.dispose();
      n.shadow.map = null;
    }
  });
  if (root instanceof T.Scene) {
    release(root.background);
    release(root.environment);
  }
}

// Procedural sign atlases are authored at independent sizes. Resample after
// UV packing so normalized coordinates still refer to the exact same tiles.
export function capPrintedTextures(root: T.Object3D, limit: number) {
  let max = 0;
  const seen = new Set<T.Texture>();
  function fit(texture: unknown) {
    if (!(texture instanceof T.Texture) || seen.has(texture) || texture.isRenderTargetTexture) return;
    seen.add(texture);
    if (limit <= 1024) texture.anisotropy = Math.min(2, texture.anisotropy);
    const image = texture.image;
    if (!image) return;
    const size = Math.max(image.width || 0, image.height || 0);
    if (size > limit && image instanceof HTMLCanvasElement) {
      const scaled = document.createElement("canvas");
      scaled.width = Math.max(1, Math.round((image.width * limit) / size));
      scaled.height = Math.max(1, Math.round((image.height * limit) / size));
      const c = scaled.getContext("2d")!;
      c.imageSmoothingQuality = "high";
      c.drawImage(image, 0, 0, scaled.width, scaled.height);
      texture.image = scaled;
      texture.needsUpdate = true;
    }
    max = Math.max(max, texture.image.width || 0, texture.image.height || 0);
  }
  root.traverse((obj) => {
    const m = (obj as T.Mesh).material;
    if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      fit((mat as T.MeshBasicMaterial).map);
      if (mat instanceof T.ShaderMaterial) for (const entry of Object.values(mat.uniforms)) fit(entry.value);
    }
  });
  return max;
}
