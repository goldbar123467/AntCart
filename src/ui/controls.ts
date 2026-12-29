import { GamepadState, menuPress, padsPresent, rumble, type PadButton } from "./gamepad";
import { installPad } from "./touch";
import { cupSlate } from "./hud/cupSlate";
import { countSeconds } from "../game/startClock";
import type { graphics, Preset } from "../render/quality";
import "./touch.css";
interface Options {
  series?: Parameters<typeof cupSlate>[1];
  pause: () => void;
  use: () => void;
  cycle: () => void;
  hop: () => void;
  graphics: ReturnType<typeof graphics>;
  music: (value: boolean) => void;
  hint: () => void;
}
function read(key: string, fallback: string) {
  try {
    return localStorage.getItem("antcarts:" + key) ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem("antcarts:" + key, value);
  } catch {
    /* private browsing */
  }
}
export function installControls(o: Options) {
  const layer = document.createElement("div");
  layer.className = "overlay";
  layer.innerHTML = `
    <button class="pit" aria-label="Pause">Ⅱ</button>
    <span class="count-in"></span><div class="charge"><i></i><b></b></div>
    <div class="pad">
     <div data-pad="stick" class="stick-zone" aria-label="Drag to steer and pitch the glider"><div class="ghost-pad" aria-hidden="true"><b>‹‹</b><i>Drag</i><b>››</b><span class="pitch-cues"></span></div></div>
     <div hidden class="pad-origin" aria-hidden="true"><i></i><b></b><span class="pitch-cues"></span></div>
     <div class="split"><button data-pad="left" aria-label="Left">◀</button><button data-pad="right" aria-label="Right">▶</button></div>
     <button data-pad="item"><strong>ITEM</strong><span>FIRE</span></button>
     <button data-pad="cycle" aria-label="Next item">SWAP</button>
     <button data-pad="drift"><strong>DRIFT</strong><span>HOP</span></button>
     <button data-pad="gas">GAS</button>
     <button data-pad="brake"><strong>BRAKE</strong><span>REV</span></button>
    </div>
    <div class="rotate-notice"><svg width="80" height="70" viewBox="0 0 80 70" fill="none" stroke="currentColor" stroke-width="4"><rect x="8" y="22" width="62" height="35" rx="6"/><path d="M17 35v9M55 16Q48 4 31 7l-5 3M33 1l-8 9 11 4"/></svg><b>ROTATE TO LANDSCAPE</b><small>Your race will resume when you turn your device.</small></div>`;
  document.body.append(layer);
  const pit = layer.querySelector<HTMLButtonElement>(".pit")!;
  pit.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    o.pause();
  });
  pit.addEventListener("click", (e) => {
    if (e.detail === 0) o.pause();
  });
  const { pad, clear, press } = installPad(
    layer,
    (kind) => {
      if (kind === "drift") o.hop();
      if (kind === "item") o.use();
      if (kind === "cycle") o.cycle();
    },
    o.hint,
  );
  const coarse = matchMedia("(pointer:coarse)");
  const fine = matchMedia("(any-pointer:fine)");
  const anyTouch = matchMedia("(any-pointer:coarse)");
  const portrait = matchMedia("(orientation:portrait)");
  const hasTouch = () => coarse.matches || anyTouch.matches || navigator.maxTouchPoints > 0;
  let source = readDriveSource();
  function readDriveSource(): "touch" | "mouse" | null {
    // Remember hybrid input across the full page navigation that loads a circuit.
    try {
      const key = sessionStorage.getItem("antcarts:input");
      if (key === "touch" || key === "mouse") return key;
    } catch {
      /* no session storage */
    }
    return null;
  }
  let activeTouch = false;
  // Asking for the pads allocates, so only do it once one has shown itself.
  // It may have done so while the circuit was loading, before this listened.
  const stick = new GamepadState();
  let plugged = padsPresent(),
    padInHand = false;
  function padPress(button: PadButton) {
    o.hint();
    if (document.body.dataset.phase !== "race") {
      if (button === "start" && document.body.dataset.phase === "paused") o.pause();
      else menuPress(button);
    } else if (button === "rightBumper") o.hop();
    else if (button === "leftBumper" || button === "west") o.use();
    else if (button === "north") o.cycle();
    else if (button === "start") o.pause();
  }
  function handOver(toPad: boolean) {
    if (padInHand === toPad) return;
    padInHand = toPad;
    document.documentElement.classList.toggle("pad-drive", toPad);
    updateHelp();
  }
  function poll() {
    if (!plugged) return;
    if (stick.read(navigator.getGamepads(), padPress)) handOver(true);
    if (document.body.dataset.phase === "race") return;
    const way = stick.flick();
    if (way) menuPress(way);
  }
  window.addEventListener("gamepadconnected", () => (plugged = true));
  window.addEventListener("gamepaddisconnected", () => {
    plugged = padsPresent();
    // Losing a pad that only lay on the desk is no reason to stop the race.
    if (!padInHand) return;
    stick.read([], padPress);
    handOver(false);
    if (document.body.dataset.phase === "race") o.pause();
  });
  const held = {
    get steer() {
      return pad.steer || stick.steer;
    },
    get pitch() {
      return pad.pitch || stick.pitch;
    },
    get gas() {
      return pad.gas || stick.gas;
    },
    get brake() {
      return pad.brake || stick.brake;
    },
    get drift() {
      return pad.drift || stick.drift;
    },
  };
  const help = document.createElement("div");
  help.className = "keys";
  function updateHelp() {
    const steer = layer.classList.contains("arrows")
      ? "<b>ARROWS</b> Hold either direction"
      : "<b>JOYSTICK</b> Drag on the left to steer";
    help.innerHTML = padInHand
      ? "<b>STICK</b> Steer / Pitch · <b>RT</b> Go · <b>LT</b> Brake · <b>RB</b> Drift / Hop / Trick<br><b>LB</b> Fire · <b>Y</b> Swap · <b>START</b> Pause"
      : activeTouch
      ? steer +
        " · Slide up or down in flight to pitch<br><b>DRIFT</b> Hold through a turn · Tap at launch to trick"
      : "<b>WASD / ARROWS</b> Drive · <b>SHIFT</b> Drift · <b>↑ / ↓</b> Pitch · <b>E</b> Hop / Trick<br><b>SPACE</b> Fire · <b>Q</b> Swap · <b>R</b> Restart · <b>ESC</b> Pause · <b>F3</b> Stats";
  }
  function syncTouch() {
    const capable = hasTouch();
    activeTouch = source === "touch" || (coarse.matches && (!fine.matches || !source));
    // Offer the stick on hybrid hardware. Acceleration and portrait lock
    // require an actual touch when a mouse is the primary device.
    document.documentElement.classList.toggle(
      "touch-drive",
      activeTouch || (!source && capable && !portrait.matches),
    );
    updateHelp();
    clear();
  }
  function choose(sourceType: "touch" | "mouse") {
    if ((coarse.matches && !fine.matches) || source === sourceType || (!hasTouch() && sourceType === "mouse"))
      return;
    source = sourceType;
    try {
      sessionStorage.setItem("antcarts:input", source);
    } catch {
      /* in-memory preference */
    }
    syncTouch();
  }
  syncTouch();
  for (const query of [coarse, fine, anyTouch, portrait]) query.addEventListener("change", syncTouch);
  window.addEventListener(
    "pointerdown",
    (e) => {
      handOver(false);
      if (e.pointerType === "mouse" && !pad.contacts.size) choose("mouse");
      if (e.pointerType !== "touch" || activeTouch) return;
      const hidden = !document.documentElement.classList.contains("touch-drive");
      choose("touch");
      // When the previous gesture used a mouse, the touch was initially
      // targeted at the canvas. Pick up that very first swipe too.
      if (hidden && activeTouch && document.body.dataset.phase === "race") {
        press(e, document.elementFromPoint(e.clientX, e.clientY));
      }
    },
    true,
  );
  window.addEventListener("keydown", (e) => {
    // The pad moves through menus with key events of its own.
    if (e.isTrusted) handOver(false);
    if (!pad.contacts.size && /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)) choose("mouse");
  });
  const panel = document.querySelector(".ac-options-panel__toggles")!;
  let auto = true,
    haptic = true;
  const { graphics: g } = o;
  function toggle(key: string, label: string, initial: boolean, set: (v: boolean) => void) {
    const row = panel.firstElementChild!.cloneNode(true) as HTMLElement;
    const input = row.querySelector("input")!,
      text = row.querySelector("label")!;
    text.firstChild!.nodeValue = label;
    text.htmlFor = input.id = "opt-" + key;
    input.dataset.setting = key;
    input.checked = read(key, initial ? "on" : "off") === "on";
    input.addEventListener("change", () => {
      write(key, input.checked ? "on" : "off");
      set(input.checked);
    });
    panel.append(row);
    set(input.checked);
    return input;
  }
  panel.querySelector("label")!.firstChild!.nodeValue = "Sound effects";
  toggle("music", "Music", true, o.music);
  toggle("auto", "Auto-accelerate", true, (v) => {
    auto = v;
    layer.classList.toggle("manual", !v);
  });
  toggle("arrows", "Split arrows", false, (v) => {
    clear();
    layer.classList.toggle("arrows", v);
    updateHelp();
  });
  toggle("haptics", "Haptics", true, (v) => (haptic = v));
  const debug = toggle("meters", "Live stats", false, g.show);
  window.addEventListener("keydown", (e) => {
    if (e.code === "F3" && !e.repeat) {
      e.preventDefault();
      debug.click();
    }
  });
  const quality = document.createElement("label");
  quality.className = "tier-choice";
  quality.innerHTML =
    '<span>Graphics</span><select aria-label="Graphics"><option value="auto">Auto · ' +
    g.auto +
    '</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select>';
  const select = quality.querySelector("select")!;
  select.value = read("graphics", "auto");
  if (!select.value) select.value = "auto";
  select.onchange = () => {
    write("graphics", select.value);
    g.change(select.value as Preset);
  };
  panel.parentElement!.prepend(quality);
  g.change(select.value as Preset);
  panel.parentElement!.insertBefore(help, panel.nextSibling);
  const title = layer.querySelector<HTMLElement>(".count-in")!,
    bar = layer.querySelector<HTMLElement>(".charge")!;
  const slate = o.series && cupSlate(title, o.series);
  let lastFill = -1;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  /** Numbers drop out of the sky, squash and are gone before the next one.
   * Transforms and opacity only, so the race's thread has nothing to do. */
  function land() {
    for (const a of title.getAnimations?.() ?? []) a.cancel();
    if (!title.textContent || calm.matches || title.closest(".cup-slate")) return;
    const number = /^[123]$/.test(title.dataset.call!),
      rest = getComputedStyle(title).transform;
    const at = (scale: string, extra = "") => `${rest === "none" ? "" : rest} ${extra} scale(${scale})`;
    title.animate(
      [
        { transform: at("1.9", "translateY(-16%)"), opacity: 0, easing: "cubic-bezier(.6,0,1,.6)" },
        { transform: at("1.12,.86"), opacity: 1, offset: number ? 0.14 : 0.16, easing: "ease-out" },
        { transform: at(".95,1.08"), offset: number ? 0.24 : 0.28 },
        { transform: at("1"), offset: number ? 0.34 : 0.4 },
        { transform: at("1"), opacity: 1, offset: 0.8, easing: "ease-in" },
        { transform: at(number ? ".7" : "1.35"), opacity: 0 },
      ],
      { duration: number ? 850 : title.dataset.call === "go" ? 740 : 1250, fill: "forwards" },
    );
    if (title.dataset.call === "go") setTimeout(shatter, 520);
  }
  /** GO! breaks into splinters that fly off to all sides. */
  function shatter() {
    if (document.body.dataset.phase !== "race" || title.dataset.call !== "go") return;
    const box = title.getBoundingClientRect();
    for (let i = 0; i < 6; i++) {
      const bit = document.createElement("i");
      bit.className = "splinter";
      bit.style.left = box.left + (box.width * (i + 0.5)) / 6 + "px";
      bit.style.top = box.top + box.height * (i % 2 ? 0.66 : 0.34) + "px";
      layer.append(bit);
      const way = (i - 2.5) * 0.4;
      bit.animate(
        [
          { transform: `rotate(${i * 50}deg) scale(1)` },
          { transform: `translate(${way * 34}vh, ${-12 + Math.abs(way) * 16}vh) rotate(${i * 50 + way * 400}deg) scale(.1)` },
        ],
        { duration: 420, easing: "cubic-bezier(.1,.6,.4,1)" },
      ).onfinish = () => bit.remove();
    }
  }
  function pulse(ms: number) {
    if (haptic && padInHand) rumble(ms);
    else if (
      haptic &&
      activeTouch &&
      document.visibilityState === "visible" &&
      typeof navigator.vibrate === "function"
    )
      navigator.vibrate(ms);
  }
  return {
    pad,
    held,
    poll,
    clear,
    pulse,
    auto: () => activeTouch && auto,
    portrait: () => activeTouch && portrait.matches,
    frame(
      count: number,
      charge: number,
      boost: number,
      elapsed: number,
      cue: number,
      lap: number,
      driftCue: number,
    ) {
      const msg =
        count > 0
          ? // Nothing yet while the field holds its breath before the first bell.
            count > countSeconds ? "" : String(Math.ceil(count))
          : elapsed < 0.74
            ? "GO!"
            : cue > 0
              ? lap === 2
                ? "FINAL LAP"
                : lap >= 3
                  ? "FINISH"
                  : "LAP " + (lap + 1)
              : "";
      if (title.textContent !== msg) {
        title.textContent = msg;
        slate?.(count > 0);
        title.dataset.call = count > 0 ? msg || "0" : msg === "GO!" ? "go" : lap === 2 && msg ? "last" : "lap";
        land();
      }
      const empty = charge === 0 && boost <= 0;
      if (empty && bar.hidden) return;
      if (empty !== bar.hidden) bar.hidden = empty;
      // A new slide can charge while the last boost still burns. Show the charge:
      // it is the one the player has to act on.
      const sliding = charge > 0;
      const fill = Math.round((sliding ? charge : Math.min(1, boost)) * 256);
      if (fill !== lastFill) {
        bar.style.setProperty("--fill", String(fill / 256));
        lastFill = fill;
      }
      bar.classList.toggle("armed", sliding ? charge >= 0.46 : boost > 0);
      bar.classList.toggle("full", charge >= 1);
      const state = sliding
        ? charge >= 1 ? "FULL BOOST" : charge >= 0.46 ? "MINI BOOST" : "DRIFT"
        : driftCue > 0 ? "DRIFT BOOST" : "OVERDRIVE";
      if (bar.lastChild!.textContent !== state) bar.lastChild!.textContent = state;
      layer.classList.toggle("boosting", boost > 0);
    },
  };
}
