export type PadAction = "stick" | "left" | "right" | "drift" | "item" | "cycle" | "gas" | "brake";
type Contact = { kind: PadAction; x: number; y: number; dx: number; dy: number };
export function stickAxes(x: number, y: number, radius: number) {
  const d = Math.hypot(x, y),
    len = Math.min(1, d / radius);
  const response = Math.max(0, (len - 0.135) / 0.865);
  const k = d > 0 ? response / d : 0;
  return { dx: x * k, dy: y * k };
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
    if (!c || !["stick", "left", "right"].includes(c.kind)) return;
    const axes = stickAxes(x - c.x, y - c.y, radius);
    c.dx = axes.dx;
    c.dy = axes.dy;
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
    knob = grip.firstElementChild as HTMLElement;
  let radius = 70;
  function clear() {
    for (const id of pad.contacts.keys()) if (layer.hasPointerCapture(id)) layer.releasePointerCapture(id);
    pad.reset();
    targets.forEach((t) => t.classList.remove("pressed"));
    grip.hidden = true;
  }
  layer.addEventListener("pointerdown", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-pad]");
    if (!btn || e.button !== 0 || document.body.dataset.phase !== "race") return;
    const kind = btn.dataset.pad as PadAction;
    e.preventDefault();
    const start = pad.begin(e.pointerId, kind, e.clientX, e.clientY);
    if (!pad.contacts.has(e.pointerId)) return;
    layer.setPointerCapture(e.pointerId);
    btn.classList.add("pressed");
    unlock();
    if (kind === "stick") {
      radius = Math.min(80, Math.max(65, innerHeight * 0.18));
      grip.style.cssText = "left:" + e.clientX + "px;top:" + e.clientY + "px;--travel:" + radius + "px";
      knob.style.transform = "translate(0,0)";
      grip.hidden = false;
    }
    if (start) onAction(kind);
  });
  layer.addEventListener("pointermove", (e) => {
    const c = pad.move(e.pointerId, e.clientX, e.clientY, radius);
    if (c?.kind === "stick")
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
  window.addEventListener("resize", clear);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clear();
  });
  document.addEventListener("contextmenu", (e) => {
    if (document.body.dataset.phase === "race") e.preventDefault();
  });
  return { pad, clear };
}
