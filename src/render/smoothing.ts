import * as T from "three";

export const tick = 1 / 60;

/**
 * The race advances in exact 1/60 s steps so lap tapes, items and collisions
 * replay identically. Displays do not. A 144 Hz monitor asks for two or three
 * pictures per step, and even a 60 Hz one drifts across step boundaries. Keep
 * the last two poses of everything that moves and draw the point in between.
 * https://gafferongames.com/post/fix_your_timestep/
 *
 * Only the picture is blended. `restore` puts the exact simulated pose back
 * before anything else reads it, so physics never sees an in-between value.
 */
class Pose {
  private readonly fromP = new T.Vector3();
  private readonly fromQ = new T.Quaternion();
  private readonly toP = new T.Vector3();
  private readonly toQ = new T.Quaternion();
  constructor(readonly node: T.Object3D) {
    this.snap();
  }
  snap() {
    this.toP.copy(this.node.position);
    this.toQ.copy(this.node.quaternion);
    this.fromP.copy(this.toP);
    this.fromQ.copy(this.toQ);
  }
  capture() {
    this.fromP.copy(this.toP);
    this.fromQ.copy(this.toQ);
    this.toP.copy(this.node.position);
    this.toQ.copy(this.node.quaternion);
    // A restart or a grid reset is a cut. Nothing covers 6 m in one step.
    if (this.fromP.distanceToSquared(this.toP) > 36) this.snap();
  }
  show(alpha: number) {
    this.node.position.lerpVectors(this.fromP, this.toP, alpha);
    this.node.quaternion.slerpQuaternions(this.fromQ, this.toQ, alpha);
  }
  restore() {
    this.node.position.copy(this.toP);
    this.node.quaternion.copy(this.toQ);
  }
}

export class Smoothing {
  private readonly poses: Pose[];
  private fromFov: number;
  private toFov: number;
  private shown = false;
  constructor(
    nodes: readonly T.Object3D[],
    private readonly camera: T.PerspectiveCamera,
  ) {
    this.poses = [...nodes, camera].map((n) => new Pose(n));
    this.fromFov = this.toFov = camera.fov;
  }
  /** Forget the past. The next picture is exactly the current state. */
  snap() {
    for (const p of this.poses) p.snap();
    this.fromFov = this.toFov = this.camera.fov;
  }
  /** Call once after every fixed step. */
  capture() {
    for (const p of this.poses) p.capture();
    this.fromFov = this.toFov;
    this.toFov = this.camera.fov;
  }
  show(alpha: number) {
    const a = Math.min(1, Math.max(0, alpha));
    for (const p of this.poses) p.show(a);
    this.camera.fov = this.fromFov + (this.toFov - this.fromFov) * a;
    this.camera.updateProjectionMatrix();
    this.shown = true;
  }
  restore() {
    if (!this.shown) return;
    this.shown = false;
    for (const p of this.poses) p.restore();
    this.camera.fov = this.toFov;
  }
}
