import * as T from "three";

// The two ink frames count actual presentations, even during a hit stop.
export function comicPanels(
  scene: T.Scene,
  reduced: boolean,
  camera: T.PerspectiveCamera,
  driver: T.Object3D,
) {
  const page = document.createElement("div");
  page.className = "manga-page";
  document.body.append(page);
  const ink = document.createElement("canvas");
  ink.width = 768;
  ink.height = 320;
  const c = ink.getContext("2d")!,
    map = new T.CanvasTexture(ink);
  map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map, depthWrite: false, depthTest: false, rotation: 0.18 }),
  );
  sprite.renderOrder = 1000;
  sprite.visible = false;
  scene.add(sprite);
  const view = new T.Vector3();
  let gauges: NodeListOf<HTMLElement> | undefined;
  let roll = "",
    squash = "";
  let personal = false;
  let ticks = 0,
    life = 0,
    kick = 0;
  function punch(label: string, p: T.Vector3, color: number) {
    if (reduced || document.body.classList.contains("no-hud")) return;
    const tint = "#" + color.toString(16).padStart(6, "0");
    c.clearRect(0, 0, 768, 320);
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
    map.needsUpdate = true;
    personal = p === driver.position;
    sprite.position.copy(p);
    sprite.position.y += 2.28;
    page.style.setProperty("--print", tint);
    ticks = 2;
    life = 0.48;
  }
  function clear() {
    ticks = life = 0;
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
    page.classList.toggle("stamp", ticks > 0);

    if (ticks > 0) ticks--;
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
  return { frame, punch, clear };
}
