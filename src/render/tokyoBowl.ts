import * as T from "three";
import { bowlLands, bowlThrown } from "../game/startClock";
import { cookAt } from "./tokyoCook";
import { Piece, spot, stagePaint } from "./stage";

// The order: one ramen for the big cat. The cook throws it over the field during
// the count and it lands on a sprung tray on the back of the player's kart. From
// there it rides along for all three laps, sways, bounces and slops. It is only
// a picture. Nothing in the race knows that it is there.

const cherry = 0xd9304a,
  ink = 0x160d26,
  white = 0xfffaf0,
  brass = 0xffc22e,
  soup = 0xffa733,
  noodle = 0xffe28a;

/** A small sprung rack above the tail, the way noodle couriers carry soup on
 * their bikes. From behind, engine, exhaust and wing are what the player chose
 * for the kart, so the bowl stays above them and below the driver's head. */
const behind = 1.3,
  shelf = 1.16,
  size = 0.55;
/** Where the cook lets go of it, seen from him, and how big his bowl is there. */
const hand = new T.Vector3(7, 13, 14)
    .multiplyScalar(cookAt.size)
    .applyAxisAngle(new T.Vector3(0, 1, 0), cookAt.yaw)
    .add(new T.Vector3(cookAt.x, cookAt.y, cookAt.z)),
  giant = (10 * cookAt.size) / size;
/** The spoonful that flies off when it slops. */
export const soupInk = soup;

const { clamp, smoothstep } = T.MathUtils;

/** Damped spring towards a target. Returns the new speed. */
class Spring {
  at = 0;
  v = 0;
  constructor(
    private readonly pull: number,
    private readonly damping: number,
    private readonly limit: number,
  ) {}
  step(target: number, dt: number) {
    // Small steps, so that a slow picture cannot shake the bowl to pieces.
    const n = Math.max(1, Math.ceil(dt * 120)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += ((target - this.at) * this.pull * this.pull - 2 * this.damping * this.pull * this.v) * h;
      this.at += this.v * h;
    }
    if (Math.abs(this.at) > this.limit) {
      this.at = Math.sign(this.at) * this.limit;
      this.v *= -0.3;
    }
    return this.at;
  }
  rest() {
    this.at = this.v = 0;
  }
}

function wisps() {
  // Three strands, each a ribbon with a wider dark one behind it.
  const steps = 12,
    at: number[] = [],
    idx: number[] = [];
  for (let strand = 0; strand < 3; strand++)
    for (const back of [1, 0]) {
      const from = at.length / 3;
      for (let i = 0; i <= steps; i++) for (const side of [-1, 1]) at.push(i / steps, side, strand + back * 10);
      for (let i = 0; i < steps; i++) {
        const a = from + i * 2;
        idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { time: { value: 0 }, wind: { value: 0 }, puff: { value: 0 } },
    vertexShader: `uniform float time;uniform float wind;uniform float puff;varying float dark;
      void main(){
        float u=position.x,back=step(5.,position.z),s=position.z-10.*back;
        dark=back;
        float bend=u*5.+s*2.1-time*(3.4+4.*wind);
        float w=(.045+.02*s*(2.-s))*sin(3.14159*min(1.,u*.86+.07))*puff;
        vec3 p=vec3((s-1.)*.2+sin(bend)*.1*u,u*(.62+.1*s*(2.-s))*mix(1.,.45,wind),(u*u*1.15+u*.25)*wind);
        p.y*=puff;
        // Broad side to the camera behind the kart. The dark one is the outline.
        p.x+=position.y*(w+.026*back*puff);
        p.y+=back*(u-.5)*.05*puff;
        vec4 q=modelViewMatrix*vec4(p,1.);
        q.z-=back*.03;
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader: `varying float dark;void main(){gl_FragColor=vec4(mix(vec3(1.,.95,.88),vec3(.03,.02,.08),dark),1.);
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.name = "Bowl steam";
  return { mesh, uniforms: mat.uniforms };
}

export interface Ride {
  /** Seconds left in the count, negative while racing. */
  count: number;
  /** The kart as it is drawn. */
  kart: T.Object3D;
  heading: number;
  speed: number;
  /** 0 to 1, as somebody runs into the kart. */
  hit: number;
}

export function createBowl(carrier: T.Object3D) {
  const paint = stagePaint();
  // Its own light: it flies through the sleeping street and stays bright.
  paint.fog = false;
  paint.userData.awake = true;

  // The tray hangs on a coil. Only this piece is squashed.
  const spring = new Piece("Bowl spring");
  const coil = Array.from({ length: 34 }, (_, i) => {
    const a = (i / 33) * Math.PI * 2 * 3.5;
    return new T.Vector3(Math.cos(a) * 0.15, -0.42 + (0.42 * i) / 33, Math.sin(a) * 0.15);
  });
  spring.tube(coil, 0.034, brass, { lit: true, outline: 0.022 }, 6, 70);
  // Two brass arms hold the rack, whatever chassis is in front of it.
  const rack = new Piece("Bowl rack");
  for (const x of [-0.24, 0.24]) {
    rack.tube([new T.Vector3(x, -0.36, -0.75), new T.Vector3(x, -0.42, 0.08)], 0.045, brass, { lit: true, outline: 0.022 }, 7);
    rack.tube([new T.Vector3(x, -0.02, -0.78), new T.Vector3(x, -0.4, -0.1)], 0.035, brass, { lit: true, outline: 0.02 }, 7);
  }
  rack.box(spot(0, -0.42, 0.02), 0.62, 0.05, 0.3, ink);
  const plate = new Piece("Bowl tray");
  plate.drum(spot(0, -0.03, 0), 0.36, 0.43, 0.07, ink, { outline: 0.015 }, 24);
  plate.spin(spot(0, 0.03, 0), [[0.36, 0], [0.45, 0], [0.45, 0.05], [0.4, 0.05]], brass, { lit: true }, 0, 360, 24);

  const dish = new Piece("Ramen bowl");
  dish.spin(spot(0, 0, 0), [[0.17, 0], [0.2, 0.05], [0.4, 0.23], [0.5, 0.46], [0.46, 0.46], [0.38, 0.36], [0.02, 0.36]], cherry, { outline: 0.034 }, 0, 360, 28);
  dish.spin(spot(0, 0, 0), [[0.478, 0.375], [0.505, 0.455]], white, { lit: true }, 0, 360, 28);
  // A key pattern would be too fine at this size. Three golden suns read well.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    dish.drum(spot(Math.sin(a) * 0.42, 0.27, Math.cos(a) * 0.42, a, 1.95), 0.062, 0.062, 0.022, brass, { lit: true }, 10);
  }

  const food = new Piece("Ramen");
  food.drum(spot(0, -0.012, 0), 0.4, 0.44, 0.02, soup, { lit: true }, 24);
  for (let i = 0; i < 4; i++)
    food.add(new T.TorusGeometry(0.2 - i * 0.034, 0.04, 6, 18).rotateX(Math.PI / 2), spot(-0.09 + i * 0.03, 0.035 + i * 0.044, 0.02 * i), noodle, { lit: true, outline: 0.014 });
  // Half an egg, a slice of fish cake with its pink curl, a sheet of nori.
  food.ball(spot(0.2, 0.05, 0.16, 0, 0.35), 0.13, 0.06, 0.12, white, { lit: true, outline: 0.014 }, 12);
  food.ball(spot(0.2, 0.085, 0.175, 0, 0.35), 0.068, 0.05, 0.064, 0xff8a1e, { lit: true }, 10);
  food.drum(spot(-0.2, 0.05, 0.2, 0, 0.6), 0.115, 0.115, 0.035, white, { lit: true, outline: 0.014 }, 14);
  food.add(new T.TorusGeometry(0.05, 0.016, 5, 12, 4.6).rotateX(Math.PI / 2), spot(-0.2, 0.09, 0.225, 0, 0.6), 0xff4d9d, { lit: true });
  food.box(spot(-0.12, 0.18, -0.27, 0.35, -0.2, 0.12), 0.24, 0.34, 0.025, 0x1d4a3a, { outline: 0.016 });
  // The chopsticks stand out to the right, clear of the driver's head.
  for (const side of [0, 1]) food.tube([new T.Vector3(0.1 + side * 0.03, 0, -0.06 - side * 0.05), new T.Vector3(0.52 + side * 0.07, 0.52 - side * 0.05, -0.18 - side * 0.04)], 0.02, cherry, { lit: true, outline: 0.013 }, 6);

  const root = new T.Group();
  root.name = "Order";
  root.position.set(0, shelf, behind);
  root.scale.setScalar(size);
  const sway = new T.Group(),
    flying = new T.Group(),
    slosh = new T.Group();
  const coilMesh = spring.mesh(paint),
    dishMesh = dish.mesh(paint);
  dishMesh.castShadow = true;
  slosh.position.y = 0.385;
  slosh.add(food.mesh(paint));
  const steam = wisps();
  steam.mesh.position.y = 0.46;
  flying.add(dishMesh, slosh, steam.mesh);
  flying.position.y = 0.04;
  sway.add(plate.mesh(paint), flying);
  root.add(rack.mesh(paint), coilMesh, sway);
  carrier.add(root);

  // Tilts of the tray, tilts of the soup in the bowl, and up and down.
  const roll = new Spring(11, 0.2, 0.5),
    pitch = new Spring(12, 0.24, 0.42),
    soupRoll = new Spring(8.5, 0.1, 0.3),
    soupPitch = new Spring(9, 0.12, 0.3),
    bounce = new Spring(19, 0.2, 0.3);
  const target = new T.Vector3(),
    way = new T.Vector3(),
    before = { heading: 0, speed: 0, y: 0, vy: 0, hit: 0, count: Infinity };
  let calm = 0;

  return {
    root,
    /** Moves everything. Returns how much soup jumps out, 0 for none to 1. */
    frame(dt: number, time: number, { count, kart, heading, speed, hit }: Ride): { landed: boolean; slop: number; flown?: T.Vector3 } {
      const aboard = count <= bowlLands;
      root.visible = count < 1e3;
      flying.visible = count <= bowlThrown;
      let landed = false,
        slop = 0,
        flown: T.Vector3 | undefined;
      if (dt > 0) {
        const jumped = count > before.count + 0.5 || Math.abs(kart.position.y - before.y) > 3;
        const turning = Math.atan2(Math.sin(heading - before.heading), Math.cos(heading - before.heading)) / dt;
        const push = clamp((speed - before.speed) / dt, -60, 40),
          vy = (kart.position.y - before.y) / dt,
          drop = clamp(vy - before.vy, -14, 14);
        if (jumped) for (const s of [roll, pitch, soupRoll, soupPitch, bounce]) s.rest();
        else {
          // It leans out of a bend, back when the kart shoots away and forward
          // when it brakes. Left is positive, as with the kart's own roll.
          const side = clamp(turning * speed * 0.014, -0.42, 0.42),
            along = clamp(push * 0.011, -0.34, 0.34);
          roll.step(-side, dt);
          pitch.step(along, dt);
          soupRoll.step(side * 0.6 + roll.v * 0.03, dt);
          soupPitch.step(-along * 0.6 - pitch.v * 0.03, dt);
          bounce.v -= drop * 0.34;
          bounce.step(0, dt);
          landed = aboard && before.count > bowlLands && count > 0;
          if (landed) {
            bounce.v = -3.6;
            roll.v += 1.6;
            soupPitch.v = 3;
          }
          calm -= dt;
          const bump = Math.max(hit > before.hit + 0.2 ? hit : 0, drop > 5 ? drop / 14 : 0);
          if (aboard && calm <= 0 && (landed || bump > 0.3)) {
            slop = landed ? 0.5 : Math.min(1, bump);
            if (!landed) roll.v += (Math.sin(time * 91) > 0 ? 4 : -4) * slop;
            calm = 0.5;
          }
        }
        before.heading = heading;
        before.speed = speed;
        before.vy = jumped ? 0 : vy;
        before.y = kart.position.y;
        before.hit = hit;
        before.count = count;
      }
      sway.rotation.set(pitch.at, 0, roll.at);
      sway.position.y = bounce.at * 0.5;
      coilMesh.scale.y = 1 + bounce.at * 1.1;
      coilMesh.position.y = sway.position.y;
      slosh.rotation.set(soupPitch.at, 0, soupRoll.at);

      if (count > bowlLands && count <= bowlThrown) {
        // Over the field in a flat arc, tumbling once. A giant's bowl that gets
        // smaller on the way keeps growing on the screen, because it comes closer.
        const f = 1 - (count - bowlLands) / (bowlThrown - bowlLands);
        sway.updateWorldMatrix(true, false);
        target.set(0, 0.04, 0).applyMatrix4(sway.matrixWorld);
        way.lerpVectors(hand, target, f);
        way.y += 4 * 5 * f * (1 - f);
        way.z += 4 * 1.2 * f * (1 - f);
        flown = way;
        flying.position.copy(sway.worldToLocal(target.copy(way)));
        flying.scale.setScalar(giant + (1 - giant) * f ** 1.7);
        flying.rotation.set(-Math.PI * 2 * smoothstep(f, 0.08, 0.86), 0, 0.5 * Math.sin(f * 9) * (1 - f));
      } else {
        // Whole again after a landing that squashes it for a moment.
        const squash = aboard && count > 0 ? Math.exp(-(bowlLands - count) * 9) * Math.cos((bowlLands - count) * 26) : 0;
        flying.position.set(0, 0.04, 0);
        flying.scale.set(1 + 0.22 * squash, 1 - 0.3 * squash, 1 + 0.22 * squash);
        flying.rotation.set(0, 0, 0);
      }
      steam.uniforms.time.value = time;
      steam.uniforms.wind.value = smoothstep(Math.abs(speed), 1, 26);
      steam.uniforms.puff.value = aboard ? smoothstep(bowlLands - count, 0.1, 0.6) : 0;
      return { landed, slop, flown };
    },
  };
}
