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
// open    axis, angle                   a door that flies open under boost and rattles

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
  /** On the grid, where karts.ts shakes the whole kart itself. */
  waiting?: boolean;
  /** Gliding or swimming. No road under the tyres. */
  afloat?: boolean;
  /** The wheels of this chassis, by their name in kartSockets.json. */
  tags?: readonly { tag: string }[];
}

const axis = new T.Vector3();
/** Blender axes to the game's. */
function axisOf(spec: Record<string, unknown>, x: number, y: number, z: number) {
  const a = Array.isArray(spec.axis) ? (spec.axis as number[]) : [x, y, z];
  return axis.set(a[0], a[2], -a[1]).normalize();
}
const number = (v: unknown, otherwise: number) => (typeof v === "number" ? v : otherwise);

/** Half steps of a spring at a fixed rate, so 30 and 144 pictures a second feel
 * the same. `k` is how fast it swings, `loss` how soon it is still. */
class Spring {
  at = 0;
  speed = 0;
  constructor(
    private k: number,
    private loss: number,
    private limit: number,
  ) {}
  step(goal: number, dt: number) {
    const steps = Math.max(1, Math.ceil(dt * 120)),
      h = Math.min(dt, 0.1) / steps;
    for (let i = 0; i < steps; i++) {
      this.speed += ((goal - this.at) * this.k - this.speed * this.loss) * h;
      this.at += this.speed * h;
    }
    if (Math.abs(this.at) > this.limit) {
      this.at = Math.sign(this.at) * this.limit;
      this.speed *= -0.3;
    }
    return this.at;
  }
}

/** The sprung body: it leans out of bends, squats and dives, and rides bumps.
 * All of it swings over once and is still after about half a second. */
export class Springs {
  private roll = new Spring(170, 12, 0.13);
  private pitch = new Spring(150, 11, 0.1);
  private heave = new Spring(260, 13, 0.075);
  private last = 0;
  private started = false;
  private travel = 0;
  private droop = 0;
  private angles = new WeakMap<T.Object3D, number>();

  /** Heights of the wheels over where they stand at rest, in metres. */
  readonly wheels: Record<string, number> = {};
  /** Smoothed throttle: 1 pushes the driver into the seat, -1 out of it. */
  push = 0;
  /** How far the driver hangs into the bend. Same sign as `steer`, a bit late. */
  lean = 0;

  /** Drop onto the springs, in m/s. */
  kick(force: number) {
    this.heave.speed -= force;
  }
  jolt(side: number) {
    this.roll.speed += side * 1.5;
    this.pitch.speed -= 0.8;
    this.heave.speed -= 0.7;
  }

  pose(hull: T.Object3D, movers: readonly Mover[], ride: Ride) {
    const { dt, speed, steer, boost, rev, time, waiting, afloat, tags = [] } = ride;
    const pace = Math.min(1, Math.abs(speed) / 26);
    const gas = dt > 0 && this.started ? T.MathUtils.clamp((speed - this.last) / dt / 22, -1, 1) : 0;
    if (dt > 0) {
      this.last = speed;
      this.started = true;
    }
    this.push = T.MathUtils.damp(this.push, gas, 11, dt);
    this.lean = T.MathUtils.damp(this.lean, steer * pace, 9, dt);
    this.travel = (this.travel + speed * dt) % 1000;
    this.droop = T.MathUtils.damp(this.droop, afloat ? 1 : 0, 9, dt);
    const { push, droop } = this;
    const ground = 1 - droop;
    this.roll.step(steer * pace * 0.088 * ground, dt);
    this.pitch.step((push * 0.042 + boost * 0.034) * ground, dt);
    // The tail goes down with the nose up, so the hull sinks a little as well.
    this.heave.step(-0.014 * Math.abs(steer) * pace - 0.01 * Math.max(0, push), dt);
    // A small engine turning over. On the grid the whole kart shakes already.
    const idle = waiting ? 0 : (1 - Math.min(1, pace * 6)) * ground;
    hull.rotation.set(this.pitch.at, 0, -this.roll.at + idle * 0.0045 * Math.sin(time * 61));
    const buzz = idle * 0.0032 * Math.sin(time * 74) + 0.004 * pace * ground * Math.sin(time * 9);
    hull.position.y = this.heave.at + buzz;
    for (let i = 0; i < tags.length; i++) {
      const { tag } = tags[i],
        front = tag.startsWith("Front");
      // Each tyre finds its own pebbles. The rear pair meets them later.
      const s = this.travel + (front ? 0 : 1.6) + (tag.endsWith("L") ? 0 : 7.3);
      const bump = 0.0085 * Math.sin(s * 1.37) + 0.006 * Math.sin(s * 2.9 + 1.1);
      this.wheels[tag] =
        pace * ground * Math.max(-0.006, bump) + // never far into the road
        (front ? 0.045 * boost * ground : 0) -
        0.055 * droop;
    }
    for (const { joint, spec } of movers) {
      const turned = this.angles.get(joint) ?? 0;
      switch (spec.motion) {
        case "arm": {
          const out = String(spec.wheel).endsWith("L") ? 1 : -1;
          const lift = (this.wheels[String(spec.wheel)] ?? 0) - hull.position.y;
          joint.rotation.z = T.MathUtils.clamp(out * lift * 2.6 + this.roll.at, -0.3, 0.3);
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
            // Bends back in the wind, whips forward on the brake, nods when it lands.
            gain * (pace * 0.62 + push * 0.7 + this.pitch.speed * 0.22 + this.heave.speed * 0.16 + 0.1 * Math.sin(time * 7.1)),
            0,
            gain * (-this.lean + 0.09 * Math.sin(time * 5.3) - this.roll.speed * 0.3),
          );
          break;
        }
        case "flap":
          joint.quaternion.setFromAxisAngle(
            axisOf(spec, 0, 0, 1),
            // Two beats that never meet again. One alone looks like a machine.
            number(spec.angle, 0.3) * (0.14 + 0.86 * pace + 0.3 * boost) *
              (0.72 * Math.sin(time * number(spec.beat, 14)) + 0.28 * Math.sin(time * number(spec.beat, 14) * 1.73 + 0.8)),
          );
          break;
        case "open": {
          const out = Math.min(1, boost + rev * 0.25);
          joint.quaternion.setFromAxisAngle(
            axisOf(spec, 1, 0, 0),
            number(spec.angle, 0.6) * (out + 0.06 * out * Math.sin(time * 39) + 0.012 * pace * Math.sin(time * 31)),
          );
          break;
        }
        case "puff": {
          const rest = number(spec.rest, 0.35),
            // It shoots out, quivers while there is breath, and rolls back up.
            blow = Math.min(1, boost + rev * 0.45),
            open = rest + (1 - rest) * blow + 0.05 * blow * Math.sin(time * 47) + idle * 0.03 * Math.sin(time * 9.6);
          const a = axisOf(spec, 0, 1, 0);
          joint.scale.set(1 + (open - 1) * Math.abs(a.x), 1 + (open - 1) * Math.abs(a.y), 1 + (open - 1) * Math.abs(a.z));
          break;
        }
      }
    }
  }
}
