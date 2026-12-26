import * as T from "three";

const everything = () => {};

// compileAsync builds programs but uploads no geometry and no textures. Those
// went up the first time a street, item or rival came into view: about a
// hundred buffers and 5 MB in the first twenty seconds of a race, each one a
// stall. Showing the renderer the whole scene for a single scissored pixel
// moves all of it behind the loading screen.
export function revealAll(scene: T.Scene) {
  const undo: (() => void)[] = [];
  function set<O extends object, K extends keyof O>(o: O, key: K, value: O[K]) {
    const old = o[key];
    if (old === value) return;
    o[key] = value;
    undo.push(() => {
      o[key] = old;
    });
  }
  // Each batch culls itself from this hook.
  const own = Object.prototype.hasOwnProperty.call(scene, "onBeforeRender");
  const hook = scene.onBeforeRender;
  scene.onBeforeRender = everything;
  undo.push(() => {
    if (own) scene.onBeforeRender = hook;
    else delete (scene as Partial<T.Scene>).onBeforeRender;
  });
  function visit(o: T.Object3D, shown: boolean) {
    if (o.name === "Collision") return;
    const visible = shown && o.visible;
    // The number of lights is compiled into every program. Leave it alone.
    if (o instanceof T.Light) {
      if (!visible) set(o, "visible", false);
      return;
    }
    if (o instanceof T.LOD) set(o, "autoUpdate", false);
    if (o instanceof T.InstancedMesh && o.count < 1) set(o, "count", 1);
    set(o, "visible", true);
    set(o, "frustumCulled", false);
    for (const child of o.children) visit(child, visible);
  }
  for (const o of scene.children) visit(o, scene.visible);
  return () => {
    for (let i = undo.length - 1; i >= 0; i--) undo[i]();
  };
}

// Three keeps one current program per material. When instanced and plain
// meshes share a material it swaps back and forth, and each swap rebuilds the
// whole parameter list and cache key: a third of all per-frame garbage. Give
// the instanced meshes a twin that compiles to the same source.
export function splitInstancing(scene: T.Scene) {
  const plain = new Set<T.Material>(),
    instanced = new Map<T.Material, T.InstancedMesh[]>();
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    if (!(o instanceof T.InstancedMesh)) for (const m of [o.material].flat()) plain.add(m);
    else if (!Array.isArray(o.material)) {
      const users = instanced.get(o.material);
      if (users) users.push(o);
      else instanced.set(o.material, [o]);
    }
  });
  for (const [material, users] of instanced) {
    // Shader materials own uniforms that their animation holds on to.
    if (!plain.has(material) || material.transparent || material instanceof T.ShaderMaterial) continue;
    const twin = material.clone();
    // clone() leaves the compile hooks behind.
    twin.onBeforeCompile = material.onBeforeCompile;
    twin.customProgramCacheKey = material.customProgramCacheKey;
    for (const mesh of users) mesh.material = twin;
  }
}
