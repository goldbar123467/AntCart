import * as T from "three";

// Fire and smoke the way a comic prints them: flat paint with an ink line, a
// new drawing twelve times a second. Nothing here is blended, so neither costs
// more than the pixels it covers, and an idle pool draws nothing at all.

/** One lick of fire, drawn flat and pointing up. Four sheets lie on each other. */
function lick() {
  const outline: [number, number][] = [
    [-0.16, 0], [-0.29, 0.17], [-0.25, 0.36], [-0.36, 0.53], [-0.17, 0.56], [-0.13, 0.76], [0.03, 1],
    [0.08, 0.72], [0.27, 0.69], [0.2, 0.49], [0.31, 0.27], [0.17, 0],
  ];
  const pos: number[] = [],
    col: number[] = [],
    idx: number[] = [];
  // Paint above 1 clips to white through any tint, see `burn`.
  const sheets: [number, number, number, [number, number, number]][] = [
    [1, 0.055, 0, [0.004, 0.002, 0.012]],
    [1, 0, 0.02, [1, 1, 1]],
    [0.68, 0, 0.04, [2.1, 2.1, 1.5]],
    [0.38, 0, 0.06, [5, 5, 5]],
  ];
  for (const [size, grow, z, [r, g, b]] of sheets) {
    const from = pos.length / 3;
    const pts = outline.map(([x, y]) => new T.Vector2(x * size, y * size + (1 - size) * 0.1));
    if (grow) {
      const centre = new T.Vector2(0, 0.42);
      for (const p of pts) p.add(p.clone().sub(centre).normalize().multiplyScalar(grow));
    }
    for (const p of pts) {
      pos.push(p.x, p.y, z);
      col.push(r, g, b);
    }
    for (const f of T.ShapeUtils.triangulateShape(pts, [])) idx.push(...f.map((i) => from + i));
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  geometry.setIndex(idx);
  return geometry;
}

export const fireInks = { orange: 0xff6a1e, lime: 0xccff18, magenta: 0xff3df0 };
/** Exhausts behind the rear axle, left and right, in the kart's own coordinates.
 * A racer that knows better says so in `userData.pipes`. */
const pipes = [new T.Vector3(-0.36, 0.42, 1.02), new T.Vector3(0.36, 0.42, 1.02)];
/** Angle from upright towards the outside, length and place of each lick. */
const licks = [
  [1.42, 1, 0],
  [0.82, 0.84, 0.05],
  [0.2, 0.66, 0.1],
  [2.05, 0.6, 0.08],
] as const;

export function createFire(scene: T.Scene, karts: number) {
  const mesh = new T.InstancedMesh(
    lick(),
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide }),
    karts * pipes.length * licks.length,
  );
  mesh.name = "Exhaust fire";
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.setColorAt(0, new T.Color());
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
  mesh.count = 0;
  mesh.visible = false;
  scene.add(mesh);
  const node = new T.Object3D(),
    placed = new T.Matrix4(),
    tint = new T.Color();
  node.rotation.order = "ZXY";
  let used = 0;
  return {
    begin() {
      used = 0;
    },
    /** Fire at both exhausts of a kart. `size` is the reach of the longest lick
     * in metres, `time` picks the drawing. */
    burn(kart: T.Object3D, size: number, ink: number, time: number) {
      if (size < 0.03) return;
      kart.updateWorldMatrix(true, false);
      const drawing = Math.floor(time * 24);
      // No channel may be empty, or the white core would take the tint.
      tint.setHex(ink);
      tint.setRGB(Math.max(0.22, tint.r), Math.max(0.22, tint.g), Math.max(0.22, tint.b));
      const mouths = (kart.userData.pipes as T.Vector3[] | undefined) ?? pipes;
      mouths.forEach((mouth, p) =>
        licks.forEach(([angle, long, back], i) => {
          const side = p ? 1 : -1;
          const jitter = Math.sin(drawing * 12.9 + p * 4.1 + i * 7.7);
          node.position.set(mouth.x, mouth.y, mouth.z + back + 0.12 * size);
          node.rotation.set(0.5, 0, -side * (angle + jitter * 0.16));
          const reach = size * long * (1 + 0.2 * Math.sin(drawing * 7.3 + i * 2.9 + p));
          node.scale.set(reach * (0.82 + 0.16 * jitter) * ((drawing + i) % 2 ? 1 : -1), reach, reach);
          node.updateMatrix();
          mesh.setMatrixAt(used, placed.multiplyMatrices(kart.matrixWorld, node.matrix));
          mesh.setColorAt(used++, tint);
        }),
      );
    },
    end() {
      mesh.count = used;
      mesh.visible = used > 0;
      if (!used) return;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    },
  };
}

/** Round puffs with a shaded belly and an ink rim. */
export function createSmoke(scene: T.Scene) {
  const count = 110;
  const puffs = Array.from({ length: count }, () => ({
    age: 1, life: 1, size: 0, at: new T.Vector3(), v: new T.Vector3(), tint: new T.Color(),
  }));
  const geometry = new T.BufferGeometry();
  const buffer = (width: number) => new T.BufferAttribute(new Float32Array(count * width), width).setUsage(T.DynamicDrawUsage);
  const position = buffer(3),
    paint = buffer(3),
    size = buffer(1);
  geometry.setAttribute("position", position);
  geometry.setAttribute("paint", paint);
  geometry.setAttribute("size", size);
  const mesh = new T.Points(
    geometry,
    new T.ShaderMaterial({
      toneMapped: false,
      uniforms: { height: { value: 720 } },
      vertexShader: `
      attribute vec3 paint;
      attribute float size;
      uniform float height;
      varying vec3 ink;
      varying float rim;
      void main(){
        vec4 at=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*at;
        gl_PointSize=min(260.,size*height*projectionMatrix[1][1]/max(.5,-at.z));
        rim=clamp(3.2/max(1.,gl_PointSize),.02,.16);
        ink=paint;
      }`,
      fragmentShader: `
      varying vec3 ink;
      varying float rim;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=length(p);
        if(r>.5)discard;
        // Lit from above left, like everything else in the street.
        float belly=step(.36,length(p-vec2(-.1,-.13)));
        vec3 c=mix(ink,ink*vec3(.6,.55,.72),belly);
        c=mix(c,vec3(.02,.012,.05),step(.5-rim,r));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.name = "Smoke";
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let next = 0;
  const screen = new T.Vector2();
  // Points are sized in pixels of whatever is being drawn into.
  mesh.onBeforeRender = (renderer) => {
    const target = renderer.getRenderTarget();
    const tall = target ? target.viewport.w : renderer.getDrawingBufferSize(screen).y;
    (mesh.material as T.ShaderMaterial).uniforms.height.value = tall / 2;
  };
  return {
    puff(at: T.Vector3, v: T.Vector3Like, metres: number, tint: number, life = 0.7) {
      const p = puffs[next++ % count];
      p.at.copy(at);
      p.v.copy(v);
      p.size = metres;
      p.life = life;
      p.age = 0;
      p.tint.setHex(tint);
    },
    clear() {
      for (const p of puffs) p.age = p.life;
      mesh.visible = false;
    },
    frame(dt: number) {
      let used = 0;
      for (const p of puffs) {
        if (p.age >= p.life) continue;
        p.age += dt;
        const f = Math.min(1, p.age / p.life);
        p.at.addScaledVector(p.v, dt);
        p.v.multiplyScalar(Math.exp(-2.2 * dt));
        // Swells at once and shrinks away. Nothing has to be see-through.
        const now = p.size * (0.45 + 0.75 * Math.min(1, f * 3)) * (1 - T.MathUtils.smoothstep(f, 0.45, 1));
        if (now < 0.02) continue;
        position.setXYZ(used, p.at.x, p.at.y, p.at.z);
        paint.setXYZ(used, p.tint.r, p.tint.g, p.tint.b);
        size.setX(used++, now);
      }
      mesh.visible = used > 0;
      geometry.setDrawRange(0, used);
      if (used) position.needsUpdate = paint.needsUpdate = size.needsUpdate = true;
    },
  };
}
