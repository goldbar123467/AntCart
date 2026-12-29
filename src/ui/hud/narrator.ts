import "./narrator.css";

/** The pirate station talks the race through, one comic caption at a time, and
 * says so when the kart points against the traffic. */
export function narrator() {
  const box = document.createElement("div");
  box.className = "story-line";
  box.setAttribute("aria-live", "polite");
  box.innerHTML = "<i>TAB 13 FM</i><span></span>";
  const turn = document.createElement("div");
  turn.className = "wrong-way";
  turn.innerHTML = "<b>WRONG WAY</b>";
  turn.hidden = true;
  document.body.append(box, turn);
  const text = box.querySelector("span")!;
  let left = 0,
    astray = 0;
  return {
    say(line: string) {
      text.textContent = line;
      left = 3.4;
      box.classList.remove("on");
      // Restart the entrance when one line follows another.
      void box.offsetWidth;
      box.classList.add("on");
    },
    frame(dt: number, backwards: boolean) {
      if (left > 0 && (left -= dt) <= 0) box.classList.remove("on");
      astray = backwards ? astray + dt : 0;
      const lost = astray > 0.7;
      if (turn.hidden === lost) turn.hidden = !lost;
    },
    clear() {
      left = astray = 0;
      box.classList.remove("on");
      turn.hidden = true;
    },
  };
}
