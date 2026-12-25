interface Options {
  key: (code: string, down: boolean) => void;
  pause: () => void;
  use: () => void;
  cycle: () => void;
  quality: (value: boolean) => void;
  music: (value: boolean) => void;
  hint: () => void;
}
export function installControls(o: Options) {
  const layer = document.createElement("div");
  layer.className = "overlay";
  layer.innerHTML = `
    <button class="pit" aria-label="Pause">Ⅱ</button>
    <span class="count-in"></span><div class="charge"><i></i><b></b></div>
    <div class="touch"><div><button data-key="KeyA" aria-label="Left">◀</button><button data-key="KeyD" aria-label="Right">▶</button>
      <button data-key="ShiftLeft">DRIFT</button></div>
      <div><button data-key="KeyE">HOP</button><button data-key="KeyS">BRAKE</button><button data-key="KeyW">GAS</button></div>
    </div><div class="touch-items"><button>SWAP</button><button>USE</button></div>`;
  document.body.append(layer);
  layer.querySelector(".pit")!.addEventListener("click", o.pause);
  layer
    .querySelectorAll(".touch-items button")
    .forEach((btn, i) => btn.addEventListener("click", i ? o.use : o.cycle));
  layer.querySelectorAll<HTMLButtonElement>("[data-key]").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      o.key(btn.dataset.key!, true);
      o.hint();
    });
    btn.addEventListener("lostpointercapture", () => o.key(btn.dataset.key!, false));
    btn.oncontextmenu = (e) => e.preventDefault();
  });
  const panel = document.querySelector(".ac-options-panel__toggles")!;
  for (const [key, label, set] of [
    ["music", "Music", o.music],
    ["quality", "Dynamic shadows", o.quality],
  ] as const) {
    const row = panel.firstElementChild!.cloneNode(true) as HTMLElement;
    const input = row.querySelector("input")!;
    const text = row.querySelector("label")!;
    text.firstChild!.nodeValue = label;
    text.htmlFor = input.id = "opt-" + key;
    input.dataset.setting = key;
    let on = true;
    try {
      on = localStorage.getItem("antcarts:" + key) !== "off";
    } catch {
      /* private storage */
    }
    input.checked = on;
    input.addEventListener("change", () => {
      set(input.checked);
      try {
        localStorage.setItem("antcarts:" + key, input.checked ? "on" : "off");
      } catch {
        /* session only */
      }
    });
    panel.append(row);
    set(on);
  }
  panel.querySelector("label")!.firstChild!.nodeValue = "Sound effects";
  const help = document.createElement("div");
  help.className = "keys";
  help.innerHTML =
    "<b>WASD / ARROWS</b> Drive · <b>SHIFT</b> Hold through a turn, release when green for turbo.<br><b>↑ / ↓</b> Lift or dive in flight · <b>E</b> Hop<br><b>SPACE</b> Use · <b>Q</b> Cycle · <b>R</b> Restart · <b>ESC</b> Pause";
  panel.parentElement!.insertBefore(help, panel.nextSibling);
  const title = layer.querySelector(".count-in")!,
    bar = layer.querySelector<HTMLElement>(".charge")!;
  return {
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
      bar.hidden = charge === 0 && boost <= 0;
      bar.style.setProperty("--fill", String(boost > 0 ? Math.min(1, boost) : charge));
      bar.classList.toggle("armed", charge >= 0.46 || boost > 0);
      const state =
        boost > 0 ? (driftCue > 0 ? "DRIFT BOOST" : "OVERDRIVE") : charge >= 0.46 ? "RELEASE" : "DRIFT";
      if (bar.lastChild!.textContent !== state) bar.lastChild!.textContent = state;
      layer.classList.toggle("boosting", boost > 0);
    },
  };
}
