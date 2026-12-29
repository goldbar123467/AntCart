import * as T from "three";
import { createFlightState } from "../game/simulation/flight";
import { PERIOD, STRIDE, type LapTape, type Tape } from "../game/lapTape";
import { sameLoadout, stockLoadout, type Loadout } from "../game/kartParts";
import { createRacer, animateRacer, disposeRacer } from "./karts";
import { animateFlightRig } from "./flightRig";

// The challenger is a recording on the colony's pirate TV channel. Cut actual
// gaps into the scanlines so crossing ghosts never cover the road with alpha.
function broadcast(model: T.Group, reduced: boolean) {
  const phase = { value: 0 },
    coverage = { value: 1 };
  model.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    part.castShadow = part.receiveShadow = false;
    const paint = part.material as T.MeshLambertMaterial;
    const rig = paint.onBeforeCompile;
    paint.customProgramCacheKey = () => "fm-ghost-v1";
    paint.onBeforeCompile = (shader, renderer) => {
      rig.call(paint, shader, renderer);
      shader.uniforms.phaseFM = phase;
      shader.uniforms.coverFM = coverage;
      shader.fragmentShader =
        "uniform mediump float phaseFM,coverFM;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          vec2 scan=gl_FragCoord.xy;
          float line=mod(floor(scan.y),4.);
          if(line==0. || fract(floor(scan.x)*.369+line*.497)>coverFM) discard;
          float edgeFM=step(dot(normal,normalize(vViewPosition)),.32);
          float intensity=step(.45,nl)*.33+edgeFM*.32+.18*step(2.,line);
          outgoingLight=mix(vec3(.016,.043,.29),vec3(.12,1.,.97),intensity);
          outgoingLight=mix(outgoingLight,vec3(.9,.1,.63),step(.965,fract(scan.y*.013-phaseFM))*.85);
          #include <opaque_fragment>`,
        );
    };
  });
  return (d: number, t: number) => {
    phase.value = reduced ? 0 : (t * 0.47) % 1;
    // Fade when the ghost passes through the driver or between camera and kart.
    coverage.value = T.MathUtils.smoothstep(d, 0.4, 4.5);
  };
}

// Two torn leaders run from the rear hubs along the last half second of
// recorded travel. Transform each cross-section by its own recorded attitude,
// including bank and vertical lift, to keep the strips off the road.
function tapeLeaders(scene: T.Scene) {
  const count = 8,
    points = new T.BufferAttribute(new Float32Array(count * 2 * 2 * 3), 3).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Uint8Array(points.count * 3), 3, true);
  const faces: number[] = [];
  const vertex = new T.Vector3(),
    q = new T.Quaternion(),
    color = new T.Color();
  for (let i = 0; i < count; i++) {
    for (let side = 0; side < 2; side++) {
      const k = i * 4 + side * 2;
      color.setHex(side ? 0xff3b91 : 0x64fff9).multiplyScalar(1 - (0.86 * i) / (count - 1));
      for (let v = 0; v < 2; v++) colors.setXYZ(k + v, color.r, color.g, color.b);
      if (i > 0 && i !== 6) faces.push(k - 4, k - 3, k, k - 3, k + 1, k);
    }
  }
  const geometry = new T.BufferGeometry()
    .setAttribute("position", points)
    .setAttribute("color", colors)
    .setIndex(faces);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthWrite: false, toneMapped: false }),
  );
  mesh.frustumCulled = false;
  mesh.name = "FM 88.8 / Leaders";
  mesh.visible = false;
  scene.add(mesh);
  function trace(tape: Tape, ticks: number, head: T.Group, d: number) {
    const end = Math.min(count - 1, Math.floor(ticks / PERIOD));
    if (end < 1 || d < 2.5) return;
    const f = tape.frames;
    for (let i = 0; i <= end; i++) {
      const j = (Math.floor(ticks / PERIOD) - i + 1) * STRIDE;
      if (i === 0) q.copy(head.quaternion);
      else q.fromArray(f, j + 4).normalize();
      const thickness = (i === end ? 0 : 0.148 * (1 - i / count)) * T.MathUtils.smoothstep(d, 2.5, 6);
      for (let side = 0; side < 2; side++)
        for (let v = 0; v < 2; v++) {
          const sign = side ? 1 : -1;
          vertex
            .set(sign * (0.57 + 0.031 * i + v * thickness), 0.32 + v * thickness, 0.88)
            .applyQuaternion(q);
          if (i === 0) vertex.add(head.position);
          else {
            vertex.x += f[j + 1] * 0.02;
            vertex.y += f[j + 2] * 0.02;
            vertex.z += f[j + 3] * 0.02;
          }
          points.setXYZ(i * 4 + side * 2 + v, vertex.x, vertex.y, vertex.z);
        }
    }
    points.needsUpdate = true;
    geometry.setDrawRange(0, (end - (end >= 6 ? 1 : 0)) * 12);
    mesh.visible = true;
  }
  return {
    mesh,
    trace,
    dispose() {
      mesh.removeFromParent();
      mesh.material.dispose();
      geometry.dispose();
    },
  };
}

export function createTapeGhost(scene: T.Scene, kit: T.Group, lap: LapTape, reduced: boolean) {
  const a = new T.Quaternion(),
    b = new T.Quaternion(),
    motion = createFlightState();
  let racer: T.Group | undefined,
    current: Tape | null = null;
  let worn: Loadout = stockLoadout();
  const alike = (tape: Tape) =>
    current?.driver === tape.driver && current.kart === tape.kart && sameLoadout(worn, tape.gear ?? stockLoadout());
  let tune: ReturnType<typeof broadcast>;
  const position = new T.Vector3(),
    local = new T.Vector3();
  const leaders = tapeLeaders(scene);
  let active = false;
  function dispose() {
    if (racer) disposeRacer(racer);
    racer = undefined;
    current = null;
    active = false;
  }
  function update(dt: number, player: T.Group, playing: boolean, lag = 0) {
    const tape = lap.best;
    leaders.mesh.visible = false;
    active = !!(playing && tape && lap.ticks >= 0 && lap.ticks < tape.ticks);
    if (!tape || !active) {
      if (racer) racer.visible = false;
      return;
    }
    // Only another tape can bring another kart or other clothes.
    if (!racer || (current !== tape && !alike(tape))) {
      dispose();
      worn = tape.gear ?? stockLoadout();
      // A recording throws no light on the road.
      racer = createRacer(kit, undefined, tape.driver, tape.kart, undefined, { ...worn, glow: null });
      racer.name = "FM 88.8 / Tape return";
      tune = broadcast(racer, reduced);
      scene.add(racer);
      active = true;
    }
    current = tape;
    // Follow the same in-between clock as the live kart.
    const now = Math.max(0, lap.ticks - lag);
    const i = Math.floor(now / PERIOD) * STRIDE,
      j = i + STRIDE,
      f = tape.frames;
    const u = (now % PERIOD) / Math.min(PERIOD, tape.ticks - (i / STRIDE) * PERIOD);
    position
      .set(
        f[i + 1] + (f[j + 1] - f[i + 1]) * u,
        f[i + 2] + (f[j + 2] - f[i + 2]) * u,
        f[i + 3] + (f[j + 3] - f[i + 3]) * u,
      )
      .multiplyScalar(0.02);
    const gap = player.worldToLocal(local.copy(position));
    const d = gap.length();
    const behind = gap.z > 0 && Math.abs(gap.x) < 1.8 && Math.abs(gap.y) < 2.6;
    racer.position.copy(position);
    racer.visible = d > 0.48 && d < 153 && !behind;
    if (!racer.visible) return;
    tune(d, lap.elapsed);
    a.fromArray(f, i + 4).normalize();
    b.fromArray(f, j + 4).normalize();
    racer.quaternion.slerpQuaternions(a, b, u);
    const speed = (f[i + 8] + (f[j + 8] - f[i + 8]) * u) * 0.01;
    const steer = (f[i + 9] + (f[j + 9] - f[i + 9]) * u) * 0.001;
    motion.wing = (f[i + 10] + (f[j + 10] - f[i + 10]) * u) * 0.001;
    motion.prop = (f[i + 11] + (f[j + 11] - f[i + 11]) * u) * 0.001;
    animateRacer(racer, dt, speed, steer, 0, 0, false);
    animateFlightRig(racer, motion, dt, speed);
    if (Math.abs(speed) > 12) leaders.trace(tape, now, racer, d);
  }
  return {
    update,
    dispose() {
      dispose();
      leaders.dispose();
    },
    position,
    get active() {
      return active;
    },
    get visible() {
      return !!racer?.visible;
    },
  };
}
