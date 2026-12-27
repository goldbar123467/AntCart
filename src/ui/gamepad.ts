import { neighbor } from "./screens/pickerKeys";
import { stickAxes } from "./touch";

// Button indices of the Gamepad API's standard layout, named by position so
// they hold for any brand of pad.
const at = {
  south: 0,
  east: 1,
  west: 2,
  north: 3,
  leftBumper: 4,
  rightBumper: 5,
  leftTrigger: 6,
  rightTrigger: 7,
  start: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};
// A resting trigger can report a few percent.
const PULLED = 0.18;
export type PadButton = keyof typeof at;
type Snapshot = Pick<Gamepad, "axes" | "buttons" | "connected" | "mapping" | "timestamp">;

/** The pad as the race reads it: the same fields as the touch controls. */
export class GamepadState {
  steer = 0;
  pitch = 0;
  gas = false;
  brake = false;
  drift = false;
  private down = 0;
  private flicked = "";
  private aim = { dx: 0, dy: 0 };

  /** Returns whether anything is held. Calls `press` once per fresh press. */
  read(pads: readonly (Snapshot | null)[], press: (button: PadButton) => void) {
    // A second pad may lie idle on the desk. Follow whichever moved last. A pad
    // without the standard mapping could have its buttons anywhere.
    let pad: Snapshot | null = null;
    for (const p of pads)
      if (p?.connected && p.mapping === "standard" && (!pad || p.timestamp > pad.timestamp)) pad = p;
    const value = (b: PadButton) => pad?.buttons[at[b]]?.value ?? 0;
    const held = (b: PadButton) => value(b) > PULLED;
    stickAxes(pad?.axes[0] ?? 0, pad?.axes[1] ?? 0, 1, this.aim);
    const cross = Number(held("left")) - Number(held("right"));
    this.steer = cross || -this.aim.dx || 0;
    this.pitch = Number(held("down")) - Number(held("up")) || this.aim.dy || 0;
    this.gas = held("rightTrigger") || held("south");
    this.brake = held("leftTrigger") || held("east");
    this.drift = held("rightBumper");
    let down = 0;
    for (const b in at) if (held(b as PadButton)) down |= 1 << at[b as PadButton];
    const fresh = down & ~this.down;
    this.down = down;
    for (const b in at) if (fresh & (1 << at[b as PadButton])) press(b as PadButton);
    return down !== 0 || this.steer !== 0 || this.pitch !== 0;
  }

  /** The stick as a menu cursor: one step per push. */
  flick(): PadButton | null {
    const { dx, dy } = this.aim;
    const reach = Math.max(Math.abs(dx), Math.abs(dy));
    const way = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
    if (reach < 0.35) this.flicked = "";
    if (reach < 0.6 || this.flicked) return null;
    this.flicked = way;
    return way;
  }
}

/** Pages without permission for pads throw, insecure ones lack the function. */
export function padsPresent(): boolean {
  try {
    return navigator.getGamepads().some((pad) => pad?.connected);
  } catch {
    return false;
  }
}

function key(name: string) {
  const target = document.activeElement ?? document.body;
  const send = (type: string) =>
    target.dispatchEvent(
      new KeyboardEvent(type, { key: name, code: name, bubbles: true, cancelable: true }),
    );
  const unhandled = send("keydown");
  send("keyup");
  return unhandled;
}

function controls(scope: ParentNode) {
  return Array.from(scope.querySelectorAll<HTMLElement>("button, input, select")).filter((el) => {
    if ((el as HTMLButtonElement).disabled || !el.checkVisibility({ visibilityProperty: true })) return false;
    // Controls of the screens underneath are still in the page.
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!top && (el.contains(top) || top.contains(el) || top.closest("label")?.control === el);
  });
}

const arrows: Partial<Record<PadButton, string>> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
};

/** Works the menus through the controls that are already there. */
export function menuPress(button: PadButton) {
  const active = document.activeElement as HTMLElement | null;
  const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
  if (button === "south") {
    if (active?.matches("button, input, a")) active.click();
    else key("Enter");
  } else if (button === "east") {
    // What the browser itself does for a real Escape on a dialog.
    if (dialog) {
      if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
    } else key("Escape");
  }
  const arrow = arrows[button];
  if (!arrow) return;
  if (active instanceof HTMLSelectElement && (button === "left" || button === "right")) {
    const next = active.selectedIndex + (button === "left" ? -1 : 1);
    if (!active.options[next]) return;
    active.selectedIndex = next;
    active.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  // The title screen and the garage move their own focus.
  if (!key(arrow)) return;
  const all = controls(dialog ?? document);
  const from = active && all.includes(active) ? active : null;
  const next = from ? neighbor(all, from, arrow) : (all.find((el) => el.matches("button")) ?? all[0]);
  next?.focus();
}

export function rumble(ms: number) {
  for (const pad of navigator.getGamepads()) {
    // Motors need some 40 ms to spin up, unlike a phone's buzzer.
    pad?.vibrationActuator
      ?.playEffect?.("dual-rumble", {
        duration: 45 + ms * 6,
        weakMagnitude: Math.min(1, 0.2 + ms / 40),
        strongMagnitude: ms > 12 ? Math.min(1, ms / 36) : 0,
      })
      .catch(() => {});
  }
}
