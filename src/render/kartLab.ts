import * as T from "three";
import { animateRacer, createRacer, equipRacer, loadKit } from "./karts";
import { cleanLoadout, type Loadout } from "../game/kartParts";
import { smoothStage } from "./smoothStage";

// A photo studio for racers. It uses the race's own shader and lights and no
// circuit, so a change is on the screen in a second. Only the dev server serves
// it, through kart-lab.html. scripts/kart-shots.mjs takes the pictures.

export interface Shot {
  driver?: number;
  kart?: number;
  /** A rival colour. Rivals also get the distant model. */
  color?: number;
  paint?: string | null;
  /** Parts, finish, number... Anything left out is stock. */
  wear?: Partial<Loadout>;
  /** Draw the simple model that distant rivals and shadows use. */
  lite?: boolean;
  /** Degrees. 0 looks at the tail, as the chase camera does, 180 at the nose. */
  turn?: number;
  /** Camera height angle in degrees. */
  tilt?: number;
  distance?: number;
  /** Height and sideways and lengthwise place of the point looked at. */
  aim?: [number, number, number];
  fov?: number;
  speed?: number;
  steer?: number;
  boost?: number;
  /** Seconds of animation before the picture. */
  time?: number;
  ground?: string;
  back?: string;
}

const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(devicePixelRatio);
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
const stage = smoothStage();
const kit = await loadKit(renderer, false);
const lens = new T.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 120);

function shoot(shot: Shot = {}) {
  const scene = new T.Scene();
  scene.background = new T.Color(shot.back ?? "#241a3d");
  const sun = new T.DirectionalLight(0xffeedb, 2.2);
  sun.position.set(4, 7, -5);
  const floor = new T.Mesh(new T.CircleGeometry(3.4, 72), new T.MeshBasicMaterial({ color: shot.ground ?? "#3a2f5c" }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  scene.add(sun, new T.HemisphereLight(0xfff2fa, 0x954dda, 0.9), floor);
  const racer = createRacer(kit, shot.lite ? (shot.color ?? 0x32d774) : shot.color, shot.driver ?? 0, shot.kart ?? 0, undefined, cleanLoadout(shot.wear));
  if (shot.paint !== undefined) equipRacer(racer, shot.paint);
  scene.add(racer);
  const turn = T.MathUtils.degToRad(shot.turn ?? 180 - 38),
    tilt = T.MathUtils.degToRad(shot.tilt ?? 14),
    d = shot.distance ?? 6.4;
  const aim = new T.Vector3(...(shot.aim ?? [0, 0.85, 0]));
  lens.fov = shot.fov ?? 30;
  lens.updateProjectionMatrix();
  lens.position.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)).multiplyScalar(d).add(aim);
  lens.lookAt(aim);
  // The sun follows the lens by default, as it does on the garage turntable.
  sun.position.set(-4, 7, 5).applyAxisAngle(new T.Vector3(0, 1, 0), turn);
  lens.updateMatrixWorld();
  const lod = racer.children.find((c) => c instanceof T.LOD);
  if (lod) lod.levels[1].distance = shot.lite ? 0 : 1e4;
  const steps = Math.max(1, Math.round((shot.time ?? 0.6) * 60));
  for (let i = 0; i < steps; i++)
    animateRacer(racer, 1 / 60, shot.speed ?? 0, shot.steer ?? 0, shot.boost ?? 0, 0, false);
  stage.render(renderer, scene, lens);
  stage.render(renderer, scene, lens);
  let triangles = 0;
  racer.traverseVisible((o) => {
    if (o instanceof T.Mesh && Number.isFinite(o.geometry.drawRange.count)) triangles += o.geometry.drawRange.count / 3;
  });
  return { triangles };
}
declare global {
  interface Window {
    kartLab: { shoot: typeof shoot };
  }
}
window.kartLab = { shoot };
