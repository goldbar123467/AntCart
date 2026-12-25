import * as THREE from "three";
import type { Shot } from "../game/simulation/grandPrix";

export function createFx(scene: THREE.Scene) {
  const count = 190;
  const mesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    count,
  );
  mesh.frustumCulled = false;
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
  const geometry = {
    aphid: new THREE.OctahedronGeometry(0.35),
    dart: new THREE.ConeGeometry(0.18, 1.75, 5).rotateX(-Math.PI / 2),
    mine: new THREE.ConeGeometry(0.47, 0.72, 6),
    marble: new THREE.IcosahedronGeometry(0.35, 1),
  };
  const tones = [0xf036a2, 0xffdb05, 0x00f5fa, 0xb7fc18].map(
    (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false }),
  );
  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(1, 18),
    new THREE.MeshBasicMaterial({
      color: 0x080320,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.scale.set(1.01, 1.39, 1);
  contact.position.y = 0.02;
  let rate = 0;
  return {
    burst,
    shot(kind: Shot["kind"]) {
      const item = new THREE.Mesh(geometry[kind], tones[Object.keys(geometry).indexOf(kind)]);
      scene.add(item);
      return item;
    },
    clear() {
      for (const a of sparks) a.t = 0;
      mesh.count = 0;
    },
    frame(dt: number, kart: THREE.Group, boost: number, charge: number, display: boolean, reduced: boolean) {
      if (!contact.parent) kart.add(contact);
      rate -= dt;
      if (!display && rate <= 0 && (boost > 0 || charge > 0.05)) {
        rate = reduced ? 0.085 : 0.021;
        for (const s of [-1, 1]) {
          const p = kart.localToWorld(
            new THREE.Vector3(s * (boost > 0 ? 0.36 : 0.8), boost > 0 ? 0.37 : 0.12, 1),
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
      mesh.count = i;
      if (i) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
    },
  };
}
