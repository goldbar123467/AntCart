import * as T from "three";

const WIDE = 768,
  HIGH = 320;
// Two frames of a 60 Hz comic, also on a display that shows five in that time.
const FLASH = 0.03;

function paint(label: string, tint: string) {
  const ink = document.createElement("canvas");
  ink.width = WIDE;
  ink.height = HIGH;
  const c = ink.getContext("2d")!;
  c.fillStyle = tint;
  c.beginPath();
  for (let i = 0; i < 38; i++) {
    const a = (i * Math.PI) / 19,
      scale = i % 2 ? 0.64 : 1 + 0.14 * Math.sin(i * 25);
    c.lineTo(384 + Math.cos(a) * 328 * scale, 160 + Math.sin(a) * 138 * scale);
  }
  c.closePath();
  c.strokeStyle = "#120c22";
  c.lineWidth = 14;
  c.stroke();
  c.fill();
  c.font = 'italic 900 185px "Barlow Condensed",sans-serif';
  c.textAlign = "center";
  c.lineJoin = "round";
  c.lineWidth = 38;
  c.strokeText(label, 384, 226, 625);
  c.fillStyle = "white";
  c.fillText(label, 384, 226, 625);
  const map = new T.CanvasTexture(ink);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

type Print = [label: string, color: number];
/** Printed behind the loading screen, so that none is uploaded in a corner. */
const common: Print[] = [
  ["SKRR!!", 0xccff00],
  ["LAUNCH!!", 0xccff00],
  ["SLING!!", 0x36f7fc],
  ["FLIP!!", 0x26ffec],
  ["STUCK!!", 0xcaff1b],
  ["FUSE!!", 0xffa217],
  ["BONK!!", 0xff3056],
  ["CRUSH!!", 0xff3056],
  ["BOING!!", 0xff9ec4],
  ["SLURP!!", 0xffa733],
  ["DODGE!!", 0x34eaff],
];
/** Every circuit has moments of its own. Each print takes about 1.3 MB. */
const local: Record<string, Print[]> = {
  tokyo: [["SIDE B!!", 0x00eaff]],
  roof: [["SPLASH!!", 0x00eaff]],
  metro: [["KLANG!!", 0xff3056]],
  yuzu: [["POP!!", 0xff8417]],
  onsen: [["KOI!!", 0xffcd25]],
  press: [["PRINT!!", 0xffda18]],
  ice: [
    ["SHAVE!!", 0x68f9ff],
    ["AVALANCHE!!", 0xff2870],
    ["SLUSH!!", 0x7dfbff],
  ],
  loom: [
    ["SNIP!", 0xffd235],
    ["SAIL!!", 0xffd235],
    ["MUTINY!!", 0xffbf1d],
  ],
  tilt: [
    ["GRAZE!!", 0x4fffd6],
    ["DOUBLE!!", 0x4fffd6],
    ["JACKPOT!!", 0xffcf1a],
    ["TILT!!", 0xff3056],
  ],
  maki: [
    ["ROLL!!", 0xff5035],
    ["EXPRESS!!", 0xc2f439],
  ],
};

export function comicPanels(
  scene: T.Scene,
  reduced: boolean,
  camera: T.PerspectiveCamera,
  driver: T.Object3D,
) {
  const page = document.createElement("div");
  page.className = "manga-page";
  document.body.append(page);
  // Every drift release used to repaint one canvas and upload it, with all its
  // mip levels, in the middle of the corner exit. Keep each print instead.
  const prints = new Map<string, T.CanvasTexture>();
  function print(label: string, tint: string) {
    const key = label + tint;
    let map = prints.get(key);
    if (!map) prints.set(key, (map = paint(label, tint)));
    return map;
  }
  const hex = (color: number) => "#" + color.toString(16).padStart(6, "0");
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      // Nothing may be printed before the lettering has loaded. See `warm`.
      map: new T.Texture(),
      depthWrite: false,
      depthTest: false,
      rotation: 0.18,
    }),
  );
  sprite.renderOrder = 1000;
  sprite.visible = false;
  scene.add(sprite);
  const view = new T.Vector3();
  let gauges: NodeListOf<HTMLElement> | undefined;
  let roll = "",
    squash = "";
  let personal = false;
  let flash = 0,
    life = 0,
    kick = 0;
  function punch(label: string, p: T.Vector3, color: number) {
    if (reduced || document.body.classList.contains("no-hud")) return;
    const tint = hex(color);
    sprite.material.map = print(label, tint);
    personal = p === driver.position;
    sprite.position.copy(p);
    sprite.position.y += 2.28;
    page.style.setProperty("--print", tint);
    flash = FLASH;
    life = 0.48;
  }
  async function warm(renderer: T.WebGLRenderer, trackId: string) {
    if (reduced) return;
    // Prints are kept, so one made too early would keep the wrong typeface.
    await document.fonts.load('italic 900 185px "Barlow Condensed"').catch(() => {});
    for (const [label, color] of [...common, ...(local[trackId] ?? [])]) {
      sprite.material.map = print(label, hex(color));
      renderer.initTexture(sprite.material.map);
    }
  }
  function clear() {
    flash = life = 0;
    sprite.visible = false;
    page.classList.remove("stamp", "streak");
  }
  function frame(steer: number, speed: number, boost: number, impact: number, dt: number) {
    if (reduced || document.body.dataset.phase !== "race") {
      sprite.visible = false;
      page.classList.remove("stamp");
      return;
    }
    kick = T.MathUtils.damp(kick, steer * Math.min(1, speed / 24) * -6, 12, dt);
    // Custom properties inherit. On the body they restyled the whole page at
    // the display's refresh rate, so give them to the four gauges that lean.
    gauges ??= document.querySelectorAll<HTMLElement>(
      ".speed-gauge, .arcade-hud, .coin-hud, .item-badge",
    );
    const lean = Math.abs(kick) < 0.05 ? "0deg" : kick.toFixed(1) + "deg",
      press = (1 - impact * 0.22 + Math.min(0.08, boost * 0.08)).toFixed(2);
    if (lean !== roll || press !== squash) {
      roll = lean;
      squash = press;
      for (const { style } of gauges) {
        style.setProperty("--roll", roll);
        style.setProperty("--squash", squash);
      }
    }
    // It keeps running through a hit stop.
    page.classList.toggle("stamp", flash > 0);

    flash -= dt;
    sprite.visible = life > 0;
    if (life > 0) {
      life -= dt;
      // Local cues kick out to the left of the driving line. Other hits
      // stay anchored over the opponent. Bound the projected size so that
      // passing the impact point cannot expand a sprite across the screen.
      camera.updateMatrixWorld();
      if (personal) {
        const f = 1 - life / 0.48;
        view.copy(driver.position).project(camera);
        sprite.position.set(-0.41 - f * 0.18, 0.055 + 0.19 * f, view.z).unproject(camera);
      } else sprite.position.y += dt * 1.15;
      const depth = -view.copy(sprite.position).applyMatrix4(camera.matrixWorldInverse).z;
      if (depth < 0.25) {
        sprite.visible = false;
        return;
      }
      const size = Math.min(2.9 + 1.8 * life, (0.41 * depth) / camera.projectionMatrix.elements[0]);
      sprite.scale.set(size, size * 0.416, 1);
      sprite.material.opacity = Math.min(1, life * 8);
    }
  }
  return { frame, punch, clear, warm };
}
