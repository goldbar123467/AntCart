import * as THREE from "three";

/** Rubber left by a sliding kart: a ring of quads in one draw. */
export function createSkids(scene: THREE.Scene) {
  const count = 320;
  const points = new Float32Array(count * 12);
  const index: number[] = [];
  for (let i = 0; i < count; i++) index.push(...[0, 2, 1, 1, 2, 3].map((v) => v + i * 4));
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(points, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", position);
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color: 0x0b0618,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide,
      // Otherwise three draws the back and the front separately, and looks the
      // shader up again for each of them on every frame.
      forceSinglePass: true,
      precision: "highp",
    }),
  );
  mesh.frustumCulled = mesh.visible = false;
  scene.add(mesh);
  const from = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const to = [0, 1, 2, 3].map(() => new THREE.Vector3());
  let next = 0,
    drawing = false;
  return {
    clear() {
      points.fill(0);
      position.clearUpdateRanges();
      position.needsUpdate = true;
      drawing = mesh.visible = false;
    },
    frame(kart: THREE.Object3D, sliding: boolean, ground: (p: THREE.Vector3) => number) {
      if (!sliding) {
        drawing = false;
        return;
      }
      // Both edges of both rear tyres. Ask the road for its height: a body that
      // is yawed on a banked bend does not lie flat on it.
      to.forEach((p, i) => {
        kart.localToWorld(p.set((i < 2 ? -0.8 : 0.8) + (i % 2 ? 0.15 : -0.15), 0, 0.95));
        p.y = ground(p) + 0.02;
      });
      const gone = to[0].distanceToSquared(from[0]);
      if (drawing && gone < 0.5) return;
      if (drawing && gone < 16)
        for (const side of [0, 2]) {
          const at = next * 12;
          [from[side], from[side + 1], to[side], to[side + 1]].forEach((p, i) => p.toArray(points, at + i * 3));
          position.addUpdateRange(at, 12);
          position.needsUpdate = mesh.visible = true;
          next = (next + 1) % count;
        }
      to.forEach((p, i) => from[i].copy(p));
      drawing = true;
    },
  };
}
