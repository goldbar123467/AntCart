import * as THREE from "three";

export function createFx(scene: THREE.Scene) {
  const count = 190;
  const mesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1),
    // r176 remembers the last explicit material precision. Keep world-space
    // spark positions stable across the mediump lens and the first pickup.
    new THREE.MeshBasicMaterial({ toneMapped: false, precision: "highp" }),
    count,
  );
  mesh.frustumCulled = false;
  // Three chooses the instanced-color shader at compile time. Install its
  // attribute before warm-up, even if the first pickup is a lap away.
  mesh.setColorAt(0, new THREE.Color());
  mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  const sparks = Array.from({ length: count }, () => ({
    t: 0,
    pos: new THREE.Vector3(),
    v: new THREE.Vector3(),
    tint: new THREE.Color(),
  }));
  const node = new THREE.Object3D();
  let next = 0;
  function burst(p: THREE.Vector3, tint: number, num: number) {
    for (let i = 0; i < num; i++) {
      const a = sparks[next++ % count];
      a.t = 0.21 + Math.random() * 0.26;
      a.pos.copy(p);
      a.tint.setHex(tint);
      a.v.set((Math.random() - 0.5) * 10, 2 + Math.random() * 6, (Math.random() - 0.5) * 10);
    }
  }
  mesh.visible = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const origin = new THREE.Vector3();
  const sides = [-1, 1];
  let rate = 0;
  return {
    burst,
    clear() {
      for (const a of sparks) a.t = 0;
      mesh.visible = false;
      mesh.count = 0;
    },
    frame(
      dt: number,
      kart: THREE.Group,
      boost: number,
      charge: number,
      display: boolean,
      reduced: boolean,
      grounded = true,
    ) {
      rate -= dt;
      if (grounded && !display && rate <= 0 && (boost > 0 || charge > 0.05)) {
        rate = reduced ? 0.085 : 0.021;
        for (const s of sides) {
          const p = kart.localToWorld(
            origin.set(s * (boost > 0 ? 0.36 : 0.8), boost > 0 ? 0.37 : 0.12, 1),
          );
          burst(p, boost > 0 ? 0x2ef5ff : charge > 0.46 ? 0xd8ff18 : 0xff7842, boost > 0 ? 4 : 2);
        }
      }
      let i = 0;
      for (const a of sparks) {
        if (a.t <= 0) continue;
        a.t = Math.max(0, a.t - dt);
        a.v.y -= dt * 14;
        a.pos.addScaledVector(a.v, dt);
        node.position.copy(a.pos);
        node.scale.set(0.115 * a.t, 0.41 * a.t, 0.12 * a.t);
        node.rotation.set(a.v.z, a.t * 9, a.v.x);
        node.updateMatrix();
        mesh.setMatrixAt(i, node.matrix);
        mesh.setColorAt(i++, a.tint);
      }
      mesh.visible = i > 0;
      mesh.count = i;
      if (i) {
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceColor!.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, i * 16);
        mesh.instanceColor!.addUpdateRange(0, i * 3);
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
    },
  };
}
