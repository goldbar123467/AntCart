export interface StartScreenOptions {
  onStart: () => void;
  onStore: () => void;
  onOptions: () => void;
  onCourse: () => void;
  name: string;
}

export function createStartScreen(opts: StartScreenOptions) {
  const el = document.createElement("div");
  el.className = "ac-screen ac-start";
  el.innerHTML = `<div class="launch">
    <div class="wordmark"><img src="/assets/logo.webp" alt="AntCarts"><span>NIGHT RUN</span></div>
    <nav aria-label="Main menu">
      <button class="go" data-action="start">Quick race <i>››</i></button>
      <button data-action="circuit">Tab 13 · Garage <i>›</i></button>
      <button data-action="store">Pit shop <i>›</i></button>
      <button data-action="options">Settings <i>›</i></button>
    </nav>
  </div>
  <div class="race-tag"><span>GRID 08 &nbsp; // &nbsp; 03 LAPS</span><b></b><em class="record"></em></div>
  <div class="controls"><kbd>WASD</kbd> Drive &nbsp; <kbd>Shift</kbd> Drift &nbsp; <kbd>Space</kbd> Item &nbsp; <kbd>Esc</kbd> Pause</div>`;
  el.querySelector(".race-tag b")!.textContent = opts.name;
  [opts.onStart, opts.onCourse, opts.onStore, opts.onOptions].forEach((action, i) => {
    el.querySelectorAll("button")[i].addEventListener("click", action);
  });
  return el;
}
