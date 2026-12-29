import * as T from "three";
import { gesture } from "./karts";
import { catAt, supper } from "./tokyoCat";

// The end of the story. For three laps the bowl has been riding on the kart, and
// at the line it goes to the one who ordered it: it jumps off, sails over the
// deck in a high bow, the giant cat catches it, slurps, and says thank you,
// whoever came first or eighth. The camera stands behind the kart like a
// cameraman at a stadium and follows with a long lens. When it opens up again,
// the ant is in the picture and cheers, or shrugs and laughs it off.
//
// main.ts asks for one picture after the other. Nothing here touches the race,
// which is over.

/** Seconds. The cat's own cues are in `supper`, see tokyoCat.ts. */
const jump = 0.5;
export const supperSeconds = 4.5;
/** Nobody skips by accident with a thumb that was still steering. */
const skippableFrom = 0.9;

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { lerp, clamp, smoothstep, degToRad } = T.MathUtils;

/** A place on the cat, from her own metres. */
const onCat = (() => {
  const { x, foot, z, yaw, size } = catAt;
  const m = new T.Matrix4().makeRotationY(yaw).setPosition(x, foot, z).scale(v(size, size, size));
  return (px: number, py: number, pz: number) => v(px, py, pz).applyMatrix4(m);
})();
const paw = onCat(supper.at.x, supper.at.y, supper.at.z),
  face = onCat(0, 34.5, 12),
  whole = onCat(0, 32.5, 12);
/** Her bowl is seven of her metres wide on each side, his is half a metre. */
const herBowl = (7 * catAt.size) / 0.5;

interface Smoke {
  puff(at: T.Vector3, v: T.Vector3Like, metres: number, tint: number, life?: number): void;
}
interface Stage {
  scene: T.Scene;
  camera: T.PerspectiveCamera;
  /** The player's kart as it is drawn. */
  kart: T.Group;
  /** What createBowl() returned. */
  bowl: { root: T.Object3D };
  smoke?: Smoke;
}

export function createSupper({ scene, camera, kart, bowl, smoke }: Stage) {
  // The part of the bowl that can leave its tray, and a twin that flies.
  const dish = bowl.root.getObjectByName("Ramen bowl")!.parent!,
    flyer = dish.clone(true);
  flyer.name = "Flying supper";
  flyer.visible = false;
  flyer.traverse((o) => (o.frustumCulled = false));
  scene.add(flyer);
  // The coins hang where the long lens looks through.
  const coins = scene.getObjectByName("Coins");
  const small = v(1, 1, 1),
    from = v(0, 0, 0),
    at = v(0, 0, 0),
    aim = v(0, 0, 0),
    way = v(0, 0, 0),
    seat = v(0, 0, 0),
    drift = v(0, 0, 0),
    up = v(0, 1, 0);
  let t = -1,
    skip = false,
    held = true,
    puffed = 0,
    side = 1;

  // Any fresh press skips. A key that is still held down from the race repeats,
  // and does not count.
  const press = (e: Event) => {
    if (t >= skippableFrom && !(e as KeyboardEvent).repeat) skip = true;
  };
  addEventListener("keydown", press, true);
  addEventListener("pointerdown", press, true);
  const pad = () => {
    const down = (navigator.getGamepads?.() ?? []).some((p) => p?.buttons.some((b) => b.pressed));
    if (down && !held && t >= skippableFrom) skip = true;
    held = down;
  };

  // While the story ends the numbers step aside.
  const style = document.createElement("style");
  style.textContent = `body :is(.count-in,.arcade-hud,.speed-gauge,.mini-map,.coin-hud,.item-badge,.combat,.charge,.draft-cue,.flight-dial,.story-line,.race-tag,.manga-page,.ac-toast,.pit){transition:opacity .25s}
body.supper :is(.count-in,.arcade-hud,.speed-gauge,.mini-map,.coin-hud,.item-badge,.combat,.charge,.draft-cue,.flight-dial,.story-line,.race-tag,.manga-page,.ac-toast,.pit){opacity:0!important}`;
  document.head.append(style);

  function rest() {
    if (t < 0) return;
    t = supper.since = -1;
    skip = false;
    flyer.visible = false;
    if (coins) coins.visible = true;
    document.body.classList.remove("supper");
  }

  return {
    /** How fast the kart may still be, so that it rolls out before the jump at
     * the end of the deck. */
    slow: (speed: number, since: number) => Math.min(speed, 28 * clamp(1 - (since - 0.3) / 2, 0, 1)),

    /** Call once for every picture, after the camera and the bowl have been
     * moved. `since` is the time since the line in seconds, below 0 as long as
     * the player races or as soon as something else is on the screen. Answers
     * true when the story is told or somebody has skipped it, and keeps the last
     * picture alive after that. */
    frame(dt: number, since: number, place: number): boolean {
      if (since < 0) {
        rest();
        return false;
      }
      if (t < 0) {
        t = puffed = 0;
        held = true;
        // The camera stands towards the middle of the road, the kart beside it.
        side = kart.position.z - catAt.z > 0 ? -1 : 1;
      }
      t = Math.max(t + dt, Math.min(since, supperSeconds));
      supper.since = t;
      pad();
      document.body.classList.toggle("supper", t > 0.62);
      if (coins) coins.visible = t < 1;
      const tall = camera.aspect < 0.91,
        flight = clamp((t - jump) / (supper.served - jump), 0, 1);

      // ---- The bowl. It ducks, jumps, and is as big as she is when it arrives.
      if (t < jump) {
        const duck = smoothstep(t, jump - 0.24, jump - 0.05);
        dish.scale.set(1 + 0.28 * duck, 1 - 0.42 * duck, 1 + 0.28 * duck);
        dish.updateWorldMatrix(true, false);
        from.setFromMatrixPosition(dish.matrixWorld);
        small.setFromMatrixScale(dish.matrixWorld);
        at.copy(from);
      } else {
        dish.visible = false;
        const f = flight;
        at.lerpVectors(from, paw, f);
        at.y += 4 * 27 * f * (1 - f);
        const size = small.x * (herBowl / small.x) ** (f ** 0.7);
        flyer.position.copy(at);
        flyer.scale.setScalar(size);
        // Two slow somersaults, and upright again in time for her paw.
        flyer.rotation.set(0, -Math.PI / 2, 0);
        flyer.rotateX(-4 * Math.PI * smoothstep(f, 0.04, 0.9));
        flyer.visible = f < 1;
        // A thin trail of steam, which ends before it gets between her and us.
        if (smoke && f < 0.62 && t - puffed > 0.05) {
          puffed = t;
          smoke.puff(at, drift.set(0, 0.8, 0), 0.3 * size, 0xfff1dc, 0.34);
        }
        if (smoke && f === 1 && t - dt < supper.served) {
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            smoke.puff(paw, drift.set(-4, 13 + 5 * Math.sin(i * 2.3), 0).add(way.set(0, 9 * Math.sin(a), 15 * Math.cos(a))), 2 + 1.6 * (i % 3), i % 3 ? 0xffa733 : 0xffe28a, 0.8);
          }
        }
      }
      supper.bowl.copy(at);

      // ---- The camera, from its own place behind the kart to a tripod.
      const settle = smoothstep(t, 0.4, 1.7);
      const back = tall ? 15 : 14.5,
        wide = tall ? 1.1 : 3.4;
      camera.getWorldDirection(aim);
      seat.copy(kart.position).add(way.set(-back, tall ? 5.6 : 5, side * wide));
      camera.position.lerp(seat, settle);
      // It looks along the road, then at the bowl, then at her, then at both.
      const look = (goal: T.Vector3, k: number) => aim.lerp(way.copy(goal).sub(camera.position).normalize(), k).normalize();
      look(at, smoothstep(t, jump - 0.05, jump + 0.4));
      const close = smoothstep(t, supper.served - 0.35, supper.served + 0.05),
        open = smoothstep(t, supper.thanks + 0.05, supper.thanks + 0.75);
      look(face, close);
      way.copy(whole);
      way.y -= tall ? 15 : 14.5;
      look(drift.copy(way), open);
      camera.up.copy(up);
      camera.lookAt(way.copy(camera.position).add(aim));
      const follow = lerp(camera.fov, tall ? 52 : 36, smoothstep(t, jump, jump + 0.6)),
        near = lerp(follow, tall ? 19 : 12.5, close);
      camera.fov = lerp(near, tall ? 42 : 31, open);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      // ---- The ant. It has done its job, whatever the board says.
      const free = smoothstep(t, supper.served + 0.1, supper.served + 0.5);
      gesture(kart, place <= 3 ? "cheer" : "shrug", free);
      return skip || t >= supperSeconds;
    },
  };
}
