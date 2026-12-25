import { installPad } from "./touch";
import type { graphics, Preset } from "../render/quality";
import "./touch.css";
interface Options {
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
     <div data-pad="stick" class="stick-zone" aria-label="Steering and glider pitch"><div class="ghost-pad"><b>◀</b><i></i><b>▶</b></div></div>
     <div hidden class="pad-origin"><i></i></div>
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
  const { pad, clear } = installPad(
    layer,
    (kind) => {
      if (kind === "drift") o.hop();
      if (kind === "item") o.use();
      if (kind === "cycle") o.cycle();
    },
    o.hint,
  );
  const coarse = matchMedia("(pointer:coarse)");
  const portrait = matchMedia("(pointer:coarse) and (orientation:portrait)");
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
  const help = document.createElement("div");
  help.className = "keys";
  help.innerHTML = coarse.matches
    ? "<b>LEFT THUMB</b> Steer · Slide up or down in flight to change pitch<br><b>DRIFT</b> Hold through a turn · Tap at launch to trick"
    : "<b>WASD / ARROWS</b> Drive · <b>SHIFT</b> Drift · <b>↑ / ↓</b> Pitch · <b>E</b> Hop / Trick<br><b>SPACE</b> Fire · <b>Q</b> Swap · <b>R</b> Restart · <b>ESC</b> Pause · <b>F3</b> Stats";
  panel.parentElement!.insertBefore(help, panel.nextSibling);
  const title = layer.querySelector(".count-in")!,
    bar = layer.querySelector<HTMLElement>(".charge")!;
  let lastFill = -1;
  function pulse(ms: number) {
    if (
      haptic &&
      coarse.matches &&
      document.visibilityState === "visible" &&
      typeof navigator.vibrate === "function"
    )
      navigator.vibrate(ms);
  }
  return {
    pad,
    clear,
    pulse,
    auto: () => coarse.matches && auto,
    portrait: () => portrait.matches,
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
          ? String(Math.ceil(count / 0.82))
          : elapsed < 0.74
            ? "GO!"
            : cue > 0
              ? lap === 2
                ? "FINAL LAP"
                : "LAP " + (lap + 1)
              : "";
      if (title.textContent !== msg) title.textContent = msg;
      const empty = charge === 0 && boost <= 0;
      if (empty && bar.hidden) return;
      if (empty !== bar.hidden) bar.hidden = empty;
      const fill = Math.round((boost > 0 ? Math.min(1, boost) : charge) * 256);
      if (fill !== lastFill) {
        bar.style.setProperty("--fill", String(fill / 256));
        lastFill = fill;
      }
      bar.classList.toggle("armed", charge >= 0.46 || boost > 0);
      const state =
        boost > 0 ? (driftCue > 0 ? "DRIFT BOOST" : "OVERDRIVE") : charge >= 0.46 ? "RELEASE" : "DRIFT";
      if (bar.lastChild!.textContent !== state) bar.lastChild!.textContent = state;
      layer.classList.toggle("boosting", boost > 0);
    },
  };
}
