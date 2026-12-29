import * as T from "three";

// What moves on a kart besides its wheels and its driver. The models say which
// pieces those are: scripts/works.py writes `motion` and its settings into the
// GLB, the assembly in karts.ts puts each such piece on a joint of its own, and
// this file turns the joints. Nothing here is read by the race.
//
// kind    settings (Blender axes: +X right, +Y forward, +Z up)
// arm     wheel: "FrontL"...            follows that wheel as it moves up and down
// spin    axis [x,y,z], idle, rev       radians a second standing still, and more with speed
// sway    gain                          a mast that lags behind like a reed
// flap    axis, angle, beat             flutters, further the faster you drive
// puff    axis, rest                    unrolls along its axis under boost

export interface Mover {
  joint: T.Object3D;
  spec: Record<string, unknown>;
}
export interface Ride {
  time: number;
  dt: number;
  speed: number;
  steer: number;
  /** 0 to 1, already eased. */
  boost: number;
  rev: number;
}

const axis = new T.Vector3();
/** Blender axes to the game's. */
function axisOf(spec: Record<string, unknown>, x: number, y: number, z: number) {
  const a = Array.isArray(spec.axis) ? (spec.axis as number[]) : [x, y, z];
  return axis.set(a[0], a[2], -a[1]).normalize();
}
const number = (v: unknown, otherwise: number) => (typeof v === "number" ? v : otherwise);

/** The sprung body: it leans out of bends, squats and dives, and rides bumps. */
export class Springs {
  private roll = 0;
  private rollV = 0;
  private pitch = 0;
  private pitchV = 0;
  private last = 0;
  private angles = new WeakMap<T.Object3D, number>();

  /** Heights of the four wheels over the axle, in metres. */
  readonly wheels: Record<string, number> = {};

  pose(hull: T.Object3D, movers: readonly Mover[], ride: Ride) {
    const { dt, speed, steer, boost, rev, time } = ride;
    const pace = Math.min(1, Math.abs(speed) / 26);
    const gas = dt > 0 ? T.MathUtils.clamp((speed - this.last) / dt / 30, -1, 1) : 0;
    this.last = speed;
    const h = Math.min(dt, 1 / 30);
    // Critically damped would be dull. Let it swing over once.
    this.rollV += ((steer * pace * 0.075 - this.roll) * 210 - this.rollV * 13) * h;
    this.roll += this.rollV * h;
    this.pitchV += ((gas * 0.05 + boost * 0.03 - this.pitch) * 170 - this.pitchV * 12) * h;
    this.pitch += this.pitchV * h;
    hull.rotation.set(this.pitch, 0, -this.roll);
    hull.position.y = 0.006 * Math.sin(time * 9) * (0.3 + pace);
    for (const { joint, spec } of movers) {
      const turned = this.angles.get(joint) ?? 0;
      switch (spec.motion) {
        case "arm": {
          const out = String(spec.wheel).endsWith("L") ? 1 : -1;
          const lift = (this.wheels[String(spec.wheel)] ?? 0) - hull.position.y;
          joint.rotation.z = out * lift * 2.6 + this.roll;
          break;
        }
        case "spin": {
          const next = (turned + dt * (number(spec.idle, 2) + number(spec.rev, 10) * Math.max(pace, rev, boost))) % (2 * Math.PI);
          this.angles.set(joint, next);
          joint.quaternion.setFromAxisAngle(axisOf(spec, 1, 0, 0), next);
          break;
        }
        case "sway": {
          const gain = number(spec.gain, 0.3);
          joint.rotation.set(
            gain * (pace * 0.7 + gas * 0.6 + 0.12 * Math.sin(time * 7.1)),
            0,
            gain * (-steer * pace + 0.1 * Math.sin(time * 5.3)) + this.rollV * 0.12 * gain,
          );
          break;
        }
        case "flap":
          joint.quaternion.setFromAxisAngle(
            axisOf(spec, 0, 0, 1),
            number(spec.angle, 0.3) * (0.15 + pace) * Math.sin(time * number(spec.beat, 14)),
          );
          break;
        case "puff": {
          const rest = number(spec.rest, 0.35),
            open = rest + (1 - rest) * Math.min(1, boost + rev * 0.4);
          const a = axisOf(spec, 0, 1, 0);
          joint.scale.set(1 + (open - 1) * Math.abs(a.x), 1 + (open - 1) * Math.abs(a.y), 1 + (open - 1) * Math.abs(a.z));
          break;
        }
      }
    }
  }
}
