import * as T from "three";

// The same physical slot emits both kinds of tail. Each pair of trails is
// one opaque triangle batch in kart space. Keep depth testing against the
// wing, kart and environment, with no depth writes between graphic layers.
const material = new T.MeshBasicMaterial({
  vertexColors: true, side: T.DoubleSide, toneMapped: false, depthWrite: false,
});
const capacity = 448;
const tau = Math.PI * 2;
const ink = new T.Color(0x180c38);
const white = new T.Color(0xffffed);
const pink = new T.Color(0xff147d);
const ice = new T.Color(0x60faff);
const violet = new T.Color(0xae4bff);
const acid = new T.Color(0xcaff20);
const blue = new T.Color(0x0068ff);
const cyan = new T.Color(0x17ffff);
const orange = new T.Color(0xff7515);
const gold = new T.Color(0xffde29);
const pearl = new T.Color(0xfff2b2);
const red = new T.Color(0xff382d);
const teal = new T.Color(0x0586a3);
const salmon = new T.Color(0xff5a43);
const wasabi = new T.Color(0xbdfb42);
const styles = {
  tokyo: skeleton, roof: beat, metro: tickets, yuzu: peel,
  onsen: carp, press: panels, ice: shavings, loom: kiteBite, tilt: extraBall,
  maki: tail,
};
type Style = (brush: TrailArt) => void;
export function flightDesign(id: string | null): Style | undefined {
  if (id && Object.hasOwn(styles, id)) return styles[id as keyof typeof styles];
}

// Draw in the tangent frame of the slipstream. u runs aft in metres, v
// spans the width of the graphic. Gills, ribs, stripes and keylines follow
// the same bend as their carrier, even with bank and pitch fully applied.
export class TrailArt {
  private readonly position = new T.BufferAttribute(new Float32Array(capacity * 12), 3).setUsage(T.DynamicDrawUsage);
  private readonly rgb = new T.BufferAttribute(new Uint16Array(capacity * 12), 3, true).setUsage(T.DynamicDrawUsage);
  readonly mesh = new T.Mesh(new T.BufferGeometry(), material);
  private count = 0;
  private lastStyle?: Style;
  private repaint = true;
  private x = 0;
  private y = 0;
  private z = 0;
  private yaw = 0;
  private pitch = 0;
  private size = 1;
  private side = 1;
  private curl = 0;
  water = false;
  phase = 0;
  style: Style;

  constructor(style: Style) {
    this.style = style;
    const indices = new Uint16Array(capacity * 6);
    for (let i = 0; i < capacity; ++i) {
      const v = i * 4;
      indices.set([v, v+1, v+2, v, v+2, v+3], i * 6);
    }
    this.mesh.name = "District trail";
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    const g = this.mesh.geometry;
    g.setIndex(new T.BufferAttribute(indices, 1));
    g.setAttribute("position", this.position);
    g.setAttribute("color", this.rgb);
    g.setDrawRange(0, 0);
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 2), 6);
  }

  begin(water: boolean, size: number, bank: number, pitch: number) {
    this.count = 0;
    // For a given graphic and medium only the positions move. Upload ink
    // once rather than normalizing every vertex's linear RGB on every tick.
    this.repaint = this.style !== this.lastStyle || this.water !== water;
    if (this.repaint) this.lastStyle = undefined;
    this.water = water;
    this.size = size * (water ? 0.675 : 0.94);
    this.yaw = water ? bank * 0.3 : bank * 0.14;
    this.pitch = water ? 0.13 : -pitch * 0.39 - 0.04;
  }

  paint(time: number, side: number, x: number, y: number, z: number) {
    this.x = x; this.y = y; this.z = z;
    this.side = side;
    this.phase = time + side * 0.47;
    this.curl = this.style === carp ? 0.085 : this.style === skeleton ? 0.043 : 0.018;
    if (this.water) this.curl += 0.019;
    this.style(this);
  }

  finish() {
    if (this.count > capacity * 4) throw new RangeError("Trail geometry overflow");
    this.mesh.geometry.setDrawRange(0, this.count * 1.5);
    this.position.needsUpdate = true;
    if (this.repaint && this.count > 0) {
      this.rgb.needsUpdate = true;
      this.lastStyle = this.style;
    }
    this.mesh.visible = this.count !== 0;
  }

  private vertex(c: T.Color, u: number, v: number) {
    v += this.curl * u * Math.sin(4 * u - 9 * this.phase);
    const spread = (this.water ? 0.47 + 0.08 * Math.sin(5*this.phase) : 0.142) * u;
    const i = this.count++;
    this.position.setXYZ(i,
      this.x + this.size * (this.side * (spread - 0.7 * v) + this.yaw * u * u),
      this.y + this.size * (this.pitch * u - 0.76 * v),
      this.z + this.size * u,
    );
    if (this.repaint) this.rgb.setXYZ(i, c.r, c.g, c.b);
  }

  quad(c: T.Color, a: number, b: number, d: number, e: number, f: number, g: number, h: number, j: number) {
    this.vertex(c, a, b); this.vertex(c, d, e);
    this.vertex(c, f, g); this.vertex(c, h, j);
  }

  block(c: T.Color, x: number, y: number, w: number, h: number) {
    this.quad(c, x, y, x+w, y, x+w, y+h, x, y+h);
  }

  arc(c: T.Color, x: number, y: number, r: number, hole = 0, start = 0, end = tau, steps = 12) {
    let cos = Math.cos(start), sin = Math.sin(start);
    for (let i = 1; i <= steps; i++) {
      const a = start + (end - start) * i / steps;
      const dx = Math.cos(a), dy = Math.sin(a);
      this.quad(c,
        x + r * cos, y + r * sin, x + r * dx, y + r * dy,
        x + hole * dx, y + hole * dy, x + hole * cos, y + hole * sin,
      );
      cos = dx; sin = dy;
    }
  }

  bubbles(c: T.Color) {
    for (let i = 0; i < 5; i++) {
      const t = (this.phase * 1.29 + i * 0.618 + 1) % 1;
      const r = (i % 2 ? 0.17 : 0.126) * Math.sin(t * Math.PI);
      const u = 0.18 + 2.52 * t;
      const v = (i % 2 ? 1 : -1) * (0.35 + 0.42 * t) + 0.12 * Math.sin(7*t + i);
      this.arc(ink, u, v, r, r * 0.41, 0, tau, 8);
      this.arc(c, u, v, r * 0.81, r * 0.53, 0, tau, 8);
      this.arc(white, u, v, r * 0.77, r * 0.29, 2.9, 4.35, 2);
    }
  }
}

// Marbled salmon sashimi unwinds behind each fin. Its two cut tips
// flutter out of phase while alternating lime roe ride the wake.
function tail(b: TrailArt) {
  if (b.water) b.bubbles(wasabi);
  const flap = 0.17 * Math.sin(10 * b.phase);
  b.quad(ink, 0,-0.22, 1.55,-0.34, 1.9,0.14, 0,0.29);
  b.quad(salmon, 0,-0.16, 1.5,-0.27, 1.82,0.1, 0,0.24);
  for (let i=0; i<5; i++) {
    const u = 0.14 + i * 0.293;
    b.quad(white, u,-0.162-i*0.02, u+0.09,-0.17-i*0.02,
      u+0.32,0.2-i*0.025, u+0.21,0.2-i*0.025);
  }
  for (let i=-1; i<=1; i+=2) {
    const tip = 0.48*i + flap;
    b.quad(ink, 1.4,-0.07, 2.62,tip, 2.35,tip*0.38, 1.73,0);
    b.quad(salmon, 1.6,-0.05, 2.51,tip*0.87, 2.3,tip*0.48, 1.78,-0.02);
    const y = 0.37*i + flap*0.55;
    b.arc(ink, 1.99,y,0.126,0,0,tau,7);
    b.arc(wasabi, 1.99,y,0.096,0,0,tau,7);
  }
}

// Bone Rush. A fast neon spine, working ribs and a two-pronged caudal fin.
function skeleton(b: TrailArt) {
  if (b.water) b.bubbles(ice);
  for (let j = 0; j < 8; j++) {
    b.block(ink, j*0.25, -0.08, 0.25, 0.16);
    b.block(pink, j*0.25, -0.046, 0.25, 0.092);
  }
  for (let s = -1; s <= 1; s += 2) {
    for (let i = 0; i < 5; i++) {
      const u = 0.58 + i * 0.263;
      const v = s * (0.315 - 0.028*i + 0.037 * Math.sin(b.phase * 12 - i));
      b.quad(ink, u-0.045, 0, u+0.142, v, u+0.29, v*0.97, u+0.127, 0);
      b.quad(i === 0 ? ice : white, u, 0, u+0.17, v*0.86, u+0.24, v*0.86, u+0.09, 0);
    }
    b.quad(ink, 1.81, 0, 2.45, s*0.39, 2.27, 0, 2.1, 0);
    b.quad(pink, 1.91, 0, 2.375, s*0.30, 2.23, 0, 2.1, 0);
  }
  b.quad(ink, 0.03, 0, 0.42, -0.33, 0.6, 0, 0.42, 0.33);
  b.quad(pink, 0.10, 0, 0.40, -0.25, 0.54, 0, 0.40, 0.25);
  b.arc(white, 0.356, 0, 0.12);
  b.arc(ink, 0.34, 0, 0.069);
}

// Beat Skip. A spinning platter feeds a travelling bank of VU meters.
function beat(b: TrailArt) {
  if (b.water) b.bubbles(violet);
  b.block(ink, 0, -0.096, 2.42, 0.192);
  b.block(violet, 0, -0.048, 2.52, 0.096);
  for (let i = 0; i < 9; i++) {
    const u = 0.64 + i * 0.19;
    const h = 0.135 + 0.23 * (0.5 + 0.5 * Math.sin(10*b.phase - 1.76*i));
    b.block(ink, u, -h-0.056, 0.18, 2*h+0.112);
    b.block(acid, u+0.03, -h, 0.12, h);
    b.block(violet, u+0.03, 0, 0.12, h);
    b.block(white, u+0.03, -h-0.027, 0.12, 0.058);
  }
  const a = b.phase * 8;
  b.arc(ink, 0.31, 0, 0.341);
  b.arc(violet, 0.31, 0, 0.3, 0.21);
  b.arc(white, 0.31, 0, 0.3, 0.17, a, a + 1.1, 3);
  b.arc(acid, 0.31, 0, 0.14, 0.046);
}

// Rail Punch. Twin rails stamp perforated tickets with alternating punches.
function tickets(b: TrailArt) {
  if (b.water) b.bubbles(cyan);
  for (let side = -1; side <= 1; side += 2) {
    b.block(ink, 0, 0.145*side - 0.061, 2.45, 0.122);
    b.block(cyan, 0, 0.145*side - 0.025, 2.45, 0.05);
  }
  for (let i = 0; i < 3; ++i) {
    const t = (b.phase * 0.75 + i / 3 + 1) % 1;
    const u = t * 2.58;
    const w = Math.min(0.36, 2.9*t, 2.9*(1-t));
    const c = i % 2 ? cyan : orange;
    const v = 0.84 * w;
    b.block(ink, u-w, -v, 2*w, 2*v);
    b.block(c, u-0.9*w, -0.82*v, 1.8*w, 1.64*v);
    b.block(blue, u+0.28*w, -0.82*v, 0.32*w, 1.64*v);
    b.block(white, u+0.6*w, -0.82*v, 0.17*w, 1.64*v);
    b.arc(ink, u-0.34*w, 0, w*0.39, 0, 0, tau, 8);
    b.block(ink, u-0.03*w, -v, 0.24*w, 0.31*v);
    b.block(ink, u-0.03*w, 0.69*v, 0.24*w, 0.31*v);
  }
}

// Peel Out. A double twist of rind unravels behind two rolling slices.
function peel(b: TrailArt) {
  if (b.water) b.bubbles(gold);
  for (let s = -1; s <= 1; s += 2) {
    let v = 0;
    for (let j = 1; j <= 15; ++j) {
      const u = j*0.162;
      const y = s * 0.23 * Math.sin(6*u - b.phase * 8) * Math.min(1, u*2);
      const x = u-0.162;
      b.quad(ink, x, v-0.1, u, y-0.1, u, y+0.1, x, v+0.1);
      b.quad(s > 0 ? orange : acid, x, v-0.062, u, y-0.062, u, y+0.062, x, v+0.062);
      v = y;
    }
  }
  const x = 0.65 + 0.24 * Math.sin(b.phase * 6);
  b.arc(ink, x, 0, 0.39);
  b.arc(orange, x, 0, 0.36);
  b.arc(pearl, x, 0, 0.308);
  for (let i = 0; i < 6; i++) {
    const a = b.phase * 6 + tau * i/6;
    b.arc(i%2 ? orange : gold, x, 0, 0.27, 0.06, a, a + 0.868, 3);
  }
}

// Koi Thread. The wind bends the carp body and each lobed tail independently.
function carp(b: TrailArt) {
  if (b.water) b.bubbles(pearl);
  for (let s = -1; s <= 1; s += 2) {
    const v = s * (0.33 + 0.045 * Math.sin(11*b.phase+s));
    b.quad(ink, 1.59, s*0.105, 2.46, v, 2.12, s*0.024, 1.53, -s*0.093);
    b.quad(red, 1.72, s*0.088, 2.35, v*0.85, 2.08, s*0.055, 1.57, -s*0.054);
    b.quad(ink, 0.58, 0, 0.97, s*0.44, 1.21, s*0.36, 0.83, 0);
    b.quad(gold, 0.69, 0, 0.98, s*0.38, 1.15, s*0.33, 0.82, 0);
  }
  for (let i=0; i<9; i++) {
    const u = i * 0.2;
    const w = 0.29 - 0.016*i;
    const h = w - 0.016;
    b.quad(ink, u, -w, u+0.2, -h, u+0.2, h, u, w);
    const c = i === 0 ? pearl : i === 2 || i === 3 || i === 8 ? red : i%2 ? pearl : teal;
    b.quad(c, u, -w+0.04, u+0.2, -h+0.04, u+0.2, h-0.04, u, w-0.04);
  }
  for (let i=0; i<3; i++)
    b.arc(red, 0.84+i*0.31, 0, 0.135-i*0.015, 0, -tau/4, tau/4, 5);
  b.arc(ink, 0.48, 0, 0.185);
  b.arc(pearl, 0.48, 0, 0.144);
  b.arc(ink, 0.46, 0, 0.09);
  b.arc(white, 0.425, -0.047, 0.041, 0, 0, tau, 6);
}

// Panel Riot. The frames cascade off a three-pass ribbon, inked with
// alternating impact stars and the slanted eyes of the press foreman.
function panels(b: TrailArt) {
  if (b.water) b.bubbles(pink);
  for (let i = 0; i < 3; i++) {
    const dye = i === 0 ? cyan : i === 1 ? pink : gold;
    const u = 0.13 + i * 0.78;
    const v = 0.075 * Math.sin(b.phase * 12 - 2 * i);
    b.block(dye, 0, i * 0.106 - 0.16, u + 0.32, 0.088);
    b.quad(ink,u-0.085,v-0.27,u+0.66,v-0.39,u+0.59,v+0.34,u-0.05,v+0.39);
    b.quad(dye,u-0.02,v-0.22,u+0.59,v-0.316,u+0.53,v+0.29,u,v+0.32);
    b.block(ink,u+0.028,v+0.19,0.21,0.046);
    b.block(white,u+0.055,v+0.25,0.16,0.028);
    if (i===1) {
      for (let j=0; j<2; j++) {
        const x=u+0.07+j*0.24, flip=j===0?1:-1;
        b.quad(ink,x,v-0.13*flip,x+0.22,v+0.03*flip,x+0.17,v+0.12,x+0.03,v+0.092);
        b.block(white,x+0.078,v+0.012,0.047,0.047);
      }
    } else {
      for(let j=0; j<2; j++){
        const rad = j===0 ? 0.293 : 0.21;
        const x = u+0.292, y=v-0.016;
        for (let k=0; k<6; k++) {
          const a = k*tau/6 + Math.sin(6*b.phase)*0.37;
          b.quad(j===0?ink:white,x,y,x+Math.cos(a-0.54)*rad*0.44,y+Math.sin(a-0.54)*rad*0.44,
            x+Math.cos(a)*rad,y+Math.sin(a)*rad,x+Math.cos(a+0.54)*rad*0.44,y+Math.sin(a+0.54)*rad*0.44);
        }
      }
    }
  }
}

// Extra Ball. The lead ball skips twice as its smaller echo ricochets
// between the printed rails. The same score lamps shine through the dye.
function extraBall(b: TrailArt) {
  if (b.water) b.bubbles(ice);
  for (let side=-1; side<=1; side+=2) {
    const y=side*0.24;
    for (let i=0;i<7;i++) b.block((i+(side+1)/2)%2? gold : red,0.1+i*0.35,y,0.19,0.036);
  }
  for(let i=0;i<2;i++) {
    const spin = b.phase*7.7+i*Math.PI;
    const x=0.44+i*1.03+0.18*Math.sin(spin);
    const y=0.16*Math.sin(spin*2+i);
    const r=i?0.243:0.325;
    b.quad(ink,x-0.12,y-r,x+1.01,y+0.09,x-0.08,y+r,x-0.04,y);
    b.quad(red,x,y-r*0.84,x+1.11,y+0.086,x,y+r*0.78,x,y);
    b.quad(gold,x,y-r*0.67,x+0.83,y+0.02,x,y+r*0.59,x,y);
    b.arc(ink,x,y,r,0,0,tau,12);
    b.arc(blue,x,y,r*0.82,0,0,tau,12);
    b.arc(ice,x,y,r*0.84,r*0.28,2.88,6.25,7);
    b.arc(white,x,y,r*0.79,r*0.55,3.45,4.95,5);
    b.arc(ink,x,y,r*0.88,r*0.32,-0.13,2.32,6);
    b.quad(white,x-0.09,y+0.05,x-0.015,y+0.068,x-0.061,y+0.15,x-0.082,y+0.11);
    b.quad(white,x+0.025,y+0.065,x+0.118,y+0.025,x+0.093,y+0.13,x+0.055,y+0.15);
  }
}

// Twin sashes split from the pirate's diamond mask. The dark edge and
// painted folds follow the same moving centreline as the two streamers.
function kiteBite(b: TrailArt) {
  if (b.water) b.bubbles(pearl);
  for (let side = -1; side <= 1; side += 2) {
    let x = 0.47, y = 0.12 * side;
    for (let i = 1; i <= 16; i++) {
      const u = 0.47 + i * (side < 0 ? 0.128 : 0.115);
      const v = side * (0.144 + 0.084 * Math.sin(i * 0.64 - b.phase * 9)) +
        0.013 * i * Math.cos(b.phase * 8 - i * 0.49);
      const w = i === 16 ? 0 : 0.062;
      b.quad(ink,x,y-0.084,u,v-w-0.019,u,v+w+0.019,x,y+0.084);
      b.quad(i%5 === 1 ? white : side < 0 ? gold : red,x,y-0.057,u,v-w,u,v+w,x,y+0.057);
      x=u; y=v;
    }
    const k = 0.076 * Math.sin(9 * b.phase);
    b.quad(ink,0.4,0,0.83,side*0.55+k,0.72,0,0.58,0);
    b.quad(pearl,0.46,0,0.75,side*0.42+k,0.67,0,0.58,0);
  }
  b.quad(ink,0,0,0.49,-0.5,0.99,0,0.49,0.5);
  b.quad(red,0.066,0,0.49,-0.41,0.92,0,0.49,0.41);
  b.quad(ink,0.24,-0.078,0.56,-0.324,0.5,-0.093,0.29,-0.021);
  b.quad(white,0.32,-0.08,0.49,-0.237,0.44,-0.11,0.33,-0.06);
  b.quad(ink,0.25,0.045,0.77,0.118,0.47,0.309,0.281,0.14);
  b.quad(gold,0.46,0,0.64,-0.101,0.86,0,0.64,0.102);
}

// Razor Flake. Three curled strips cut from one piece of blue ice. The
// ragged syrup-dipped ends bend away from the gilded edge of the spoon.
function shavings(b: TrailArt) {
  if (b.water) b.bubbles(cyan);
  b.quad(ink,0,-0.08,1.89,-0.045,2.46,0.06,0,0.09);
  b.block(gold,0,-0.034,2,0.073);
  for (let i=0;i<3;i++){
    const x=0.53+i*0.738, v=(i%2?-1:1)*0.12+0.061*Math.sin(12*b.phase-i);
    const twist=0.23*Math.cos(b.phase*8+i), start=twist-2.32, end=twist+2.21;
    b.arc(ink,x,v,0.376,0.142,start-0.15,end+0.13,9);
    b.arc(ice,x,v,0.331,0.193,start,end,9);
    b.arc(white,x,v,0.331,0.267,start,twist+0.12,5);
    b.arc(pink,x,v,0.331,0.193,twist+1.1,end,3);
    b.quad(ink,x-0.27,v+0.27,x-0.18,v-0.25,x-0.035,v+0.02,x-0.085,v+0.14);
    b.quad(white,x-0.212,v+0.149,x-0.17,v-0.17,x-0.082,v,x-0.117,v+0.101);
    const u=x+0.21, y=v-0.176;
    for(let j=0;j<4;j++){
      const a=0.24+j*tau*0.25, r=0.18+0.069*Math.sin(b.phase*11+i);
      b.quad(pearl,u,y,u+Math.cos(a-0.73)*0.069,y+Math.sin(a-0.73)*0.069,
        u+Math.cos(a)*r,y+Math.sin(a)*r,u+Math.cos(a+0.73)*0.069,y+Math.sin(a+0.73)*0.069);
    }
  }
}
