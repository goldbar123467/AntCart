export type PadAction = "stick" | "left" | "right" | "drift" | "item" | "cycle" | "gas" | "brake";
type Contact = { kind: PadAction; x: number; y: number; dx: number; dy: number };

export function stickRadius(height: number) {
  return Math.min(80, Math.max(65, height * 0.18));
}

export function stickAxes(x: number, y: number, radius: number, out = { dx: 0, dy: 0 }) {
  const d = Math.hypot(x, y),
    len = Math.min(1, d / radius);
  const response = Math.max(0, (len - 0.135) / 0.865);
  const k = d > 0 ? response / d : 0;
  out.dx = x * k;
  out.dy = y * k;
  return out;
}
// A control belongs to the pointer which pressed it until release or cancellation.
// Multiple fingers can share the same button, including during hand changes.
export class Pad {
  contacts = new Map<number, Contact>();
  steer = 0;
  pitch = 0;
  gas = false;
  brake = false;
  drift = false;
  held(kind: PadAction) {
    for (const c of this.contacts.values()) if (c.kind === kind) return true;
    return false;
  }
  begin(id: number, kind: PadAction, x: number, y: number) {
    if (this.contacts.has(id) || (kind === "stick" && this.held("stick"))) return false;
    const fresh = !this.held(kind);
    this.contacts.set(id, { kind, x, y, dx: 0, dy: 0 });
    this.update();
    return fresh;
  }
  move(id: number, x: number, y: number, radius: number) {
    const c = this.contacts.get(id);
    if (!c || (c.kind !== "stick" && c.kind !== "left" && c.kind !== "right")) return;
    if (c.kind === "stick") {
      // Let the pivot follow excess travel. One radius back always reaches
      // neutral, even after a long swipe or a change of thumb position.
      const dx = x - c.x,
        dy = y - c.y;
      const length = Math.hypot(dx, dy);
      if (length > radius) {
        c.x = x - (dx * radius) / length;
        c.y = y - (dy * radius) / length;
      }
    }
    stickAxes(x - c.x, y - c.y, radius, c);
    this.update();
    return c;
  }
  end(id: number) {
    const kind = this.contacts.get(id)?.kind;
    this.contacts.delete(id);
    this.update();
    return kind;
  }
  reset() {
    this.contacts.clear();
    this.update();
  }
  private update() {
    let steer = 0,
      pitch = 0;
    for (const c of this.contacts.values()) {
      if (c.kind === "stick") steer = -c.dx;
      if (c.kind === "left") steer++;
      if (c.kind === "right") steer--;
      if (Math.abs(c.dy) > Math.abs(pitch)) pitch = c.dy;
    }
    this.steer = Math.max(-1, Math.min(1, steer));
    this.pitch = pitch;
    this.gas = this.held("gas");
    this.brake = this.held("brake");
    this.drift = this.held("drift");
  }
}
export function installPad(layer: HTMLElement, onAction: (kind: PadAction) => void, unlock: () => void) {
  const pad = new Pad();
  const targets = new Map<PadAction, HTMLElement>();
  for (const el of layer.querySelectorAll<HTMLElement>("[data-pad]"))
    targets.set(el.dataset.pad as PadAction, el);
  const grip = layer.querySelector<HTMLElement>(".pad-origin")!,
    knob = grip.firstElementChild as HTMLElement,
    spoke = grip.querySelector("b")!;
  let pivotX = 0,
    pivotY = 0;
  // Give the resting cue the same travel as the real stick. The layout can
  // reserve a full dive even before the first thumb lands.
  let radius = stickRadius(innerHeight);
  layer.style.setProperty("--throw", radius + "px");
  function paintOrigin(x: number, y: number) {
    // CSS keeps the readout on the glass. Always measure steering against
    // the original contact, even at an edge or beyond the left half.
    pivotX = x;
    pivotY = y;
    grip.style.setProperty("--origin-x", x - radius + "px");
    grip.style.setProperty("--origin-y", y - radius + "px");
  }
  function clear() {
    for (const id of pad.contacts.keys()) if (layer.hasPointerCapture(id)) layer.releasePointerCapture(id);
    pad.reset();
    targets.forEach((t) => t.classList.remove("pressed"));
    grip.hidden = true;
  }
  function press(e: PointerEvent, target: Element | null) {
    const btn = target?.closest<HTMLElement>("[data-pad]");
    if (!btn || e.button !== 0 || document.body.dataset.phase !== "race") return;
    const kind = btn.dataset.pad as PadAction;
    e.preventDefault();
    const start = pad.begin(e.pointerId, kind, e.clientX, e.clientY);
    if (!pad.contacts.has(e.pointerId)) return;
    layer.setPointerCapture(e.pointerId);
    btn.classList.add("pressed");
    unlock();
    if (kind === "stick") {
      grip.dataset.pitch = "level";
      paintOrigin(e.clientX, e.clientY);
      spoke.style.transform = "scaleX(0)";
      knob.style.transform = "translate(0,0)";
      grip.hidden = false;
    }
    if (start) onAction(kind);
  }
  layer.addEventListener("pointerdown", (e) => press(e, e.target as Element));
  layer.addEventListener("pointermove", (e) => {
    const c = pad.move(e.pointerId, e.clientX, e.clientY, radius);
    if (c?.kind !== "stick") return;
    const pitch = c.dy < -0.24 ? "lift" : c.dy > 0.24 ? "dive" : "level";
    if (pitch !== grip.dataset.pitch) grip.dataset.pitch = pitch;
    if (pivotX !== c.x || pivotY !== c.y) paintOrigin(c.x, c.y);
    spoke.style.transform =
      "rotate(" + Math.atan2(c.dy, c.dx) + "rad) scaleX(" + Math.hypot(c.dx, c.dy) + ")";
    knob.style.transform = "translate(" + c.dx * radius + "px," + c.dy * radius + "px)";
  });
  const end = (e: PointerEvent) => {
    const kind = pad.end(e.pointerId);
    if (!kind || pad.held(kind)) return;
    targets.get(kind)?.classList.remove("pressed");
    if (kind === "stick") grip.hidden = true;
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    layer.addEventListener(type, end);
  window.addEventListener("blur", clear);
  window.addEventListener("pagehide", clear);
  window.addEventListener("resize", () => {
    clear();
    radius = stickRadius(innerHeight);
    layer.style.setProperty("--throw", radius + "px");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clear();
  });
  document.addEventListener("contextmenu", (e) => {
    if (document.body.dataset.phase === "race") e.preventDefault();
  });
  return { pad, clear, press };
}
