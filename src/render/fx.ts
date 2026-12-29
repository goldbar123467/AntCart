import * as THREE from "three";

export function createFx(scene: THREE.Scene) {
  const count = 260;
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
    size: 1,
  }));
  const node = new THREE.Object3D();
  let next = 0;
  // Sparks keep part of the kart's speed. Left standing in the road, they were
  // behind the camera a fifth of a second later.
  const last = new THREE.Vector3(),
    carry = new THREE.Vector3(),
    still = new THREE.Vector3();
  let flash = 0;
  function burst(p: THREE.Vector3, tint: number, num: number, size = 1, along = still) {
    for (let i = 0; i < num; i++) {
      const a = sparks[next++ % count];
      a.t = 0.21 + Math.random() * 0.26;
      a.pos.copy(p);
      a.tint.setHex(tint);
      a.v.set((Math.random() - 0.5) * 10, 2 + Math.random() * 6, (Math.random() - 0.5) * 10).add(along);
      a.size = size;
    }
  }
  mesh.visible = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const origin = new THREE.Vector3();
  const sides = [-1, 1];
  let rate = 0;
  return {
    burst,
    /** The charge reached its first or second stage. */
    stage(n: number) {
      flash = n;
    },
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
      carry.subVectors(kart.position, last).divideScalar(Math.max(dt, 1 / 240)).setY(0);
      last.copy(kart.position);
      // A respawn or a new race is a jump, not speed.
      if (carry.lengthSq() > 3600) carry.setScalar(0);
      carry.multiplyScalar(0.72);
      const wheels = (num: number, size: number) => {
        const tint = charge >= 1 ? 0xff3df0 : charge >= 0.46 ? 0xd8ff18 : 0xff7842;
        for (const s of sides) burst(kart.localToWorld(origin.set(s * 0.85, 0.12, 1)), tint, num, size, carry);
      };
      if (!grounded || display || reduced) flash = 0;
      if (flash) wheels(flash === 2 ? 14 : 8, flash === 2 ? 2.1 : 1.6);
      flash = 0;
      if (grounded && !display && rate <= 0 && (boost > 0 || charge > 0.05)) {
        rate = reduced ? 0.085 : 0.021;
        if (boost > 0)
          for (const s of sides) {
            const pipe = (kart.userData.pipes as THREE.Vector3[] | undefined)?.[s < 0 ? 0 : 1];
            burst(kart.localToWorld(pipe ? origin.copy(pipe) : origin.set(s * 0.36, 0.37, 1)), 0x2ef5ff, 4);
          }
        // The next charge can build during a boost, so keep showing it.
        if (charge > 0.05) wheels(2, charge >= 1 ? 1.9 : charge >= 0.46 ? 1.45 : 1);
      }
      let i = 0;
      for (const a of sparks) {
        if (a.t <= 0) continue;
        a.t = Math.max(0, a.t - dt);
        a.v.y -= dt * 14;
        a.pos.addScaledVector(a.v, dt);
        node.position.copy(a.pos);
        node.scale.set(0.115 * a.t, 0.41 * a.t, 0.12 * a.t).multiplyScalar(a.size);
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
