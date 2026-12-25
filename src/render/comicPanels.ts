import * as T from "three";

// The two ink frames count actual presentations, even during a hit stop.
export function comicPanels(scene: T.Scene, reduced: boolean) {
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
    if (reduced || document.body.dataset.phase !== "race") return;
    kick = T.MathUtils.damp(kick, steer * Math.min(1, speed / 24) * -6, 12, dt);
    const b = document.body.style;
    b.setProperty("--roll", kick.toFixed(1) + "deg");
    b.setProperty("--squash", (1 - impact * 0.22 + Math.min(0.08, boost * 0.08)).toFixed(2));
    page.classList.toggle("stamp", ticks > 0);
    page.classList.toggle("streak", boost > 1.18);
    if (ticks > 0) ticks--;
    sprite.visible = life > 0;
    if (life > 0) {
      life -= dt;
      sprite.position.y += dt * 1.15;
      const size = 2.9 + 1.8 * life;
      sprite.scale.set(size, size * 0.416, 1);
      sprite.material.opacity = Math.min(1, life * 8);
    }
  }
  return { frame, punch, clear };
}
