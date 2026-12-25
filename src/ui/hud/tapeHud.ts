import { HZ, splitTime, type LapTape } from "../../game/lapTape";
import "./tapeHud.css";

export function lapClock(seconds: number) {
  const hundredths = Math.round(seconds * 100);
  return (
    Math.floor(hundredths / 6000) +
    ":" +
    String(Math.floor(hundredths / 100) % 60).padStart(2, "0") +
    "." +
    String(hundredths % 100).padStart(2, "0")
  );
}

export function tapeHud(hud: HTMLElement, lap: LapTape) {
  document.body.classList.add("time-trial");
  hud.classList.add("trial-timing");
  hud.innerHTML = `<div class="tape-num"><small>TIME TRIAL</small><strong></strong></div>
    <div class="tape-lap"><strong></strong><span></span></div>
    <div class="tape-gap"></div>`;
  const [timer, lapId] = hud.querySelectorAll("strong"),
    pb = hud.querySelector("span")!,
    gap = hud.querySelector<HTMLElement>(".tape-gap")!;
  let last = -2,
    priorLap = -1;
  function frame(distance: number, index: number, left: number) {
    if (last === lap.ticks && priorLap === index && left > 15) return;
    last = lap.ticks;
    priorLap = index;
    timer.textContent = lapClock(lap.elapsed);
    lapId.textContent = "LAP " + Math.min(3, index + 1) + " / 3";
    pb.textContent = lap.best ? "PB " + lapClock(lap.best.ticks / HZ) : "REC  ●";
    gap.classList.remove("faster", "slower");
    if (left <= 15) gap.textContent = Math.ceil(left) + " S LEFT";
    else if (lap.ticks < 0) gap.textContent = "START AT STRIPE";
    else if (index > 0 && lap.elapsed < 2.3) {
      const previous = lap.times[index - 1];
      const record = !!lap.best && previous === lap.best.ticks / HZ;
      gap.textContent = (record ? "PB  " : "LAP  ") + lapClock(previous);
      gap.classList.toggle("faster", record);
    } else if (lap.best) {
      const seconds = lap.elapsed - splitTime(lap.best, distance);
      gap.textContent = (seconds > 0 ? "+" : "") + seconds.toFixed(2) + " S   /   TAPE";
      gap.classList.add(seconds > 0 ? "slower" : "faster");
    } else gap.textContent = "RECORDING";
  }
  function results(el: HTMLElement, retired: boolean) {
    el.querySelector(".ac-results__title")!.textContent = retired
      ? "TIME OUT"
      : lap.improved
        ? "NEW BEST"
        : "ON TAPE";
    el.querySelector(".ac-results__eyebrow")!.textContent =
      "TIME TRIAL  /  " + (lap.persisted ? "FM 88.8" : "SESSION ONLY");
    const stats = el.querySelectorAll<HTMLElement>(".ac-results__stat");
    const times = lap.times;
    const labels = ["LAP 1", "LAP 2", "LAP 3", "SESSION", "RECORD"];
    const values = [
      times[0],
      times[1],
      times[2],
      times.length ? Math.min(...times) : null,
      lap.best ? lap.best.ticks / HZ : null,
    ];
    stats.forEach((stat, i) => {
      stat.firstElementChild!.textContent = labels[i];
      stat.lastElementChild!.textContent = values[i] == null ? "—" : lapClock(values[i]!);
    });
    el.querySelector<HTMLElement>(".ac-results__wallet")!.hidden = true;
    el.querySelector("[data-action=continue]")!.textContent = "Garage";
    el.querySelector("[data-action=retry]")!.textContent = "Race tape";
  }
  return { frame, results };
}
export function draftCue() {
  const meter = document.createElement("div");
  meter.className = "draft-cue";
  meter.hidden = true;
  meter.innerHTML = "<div><i></i></div><strong>SLIPSTREAM</strong>";
  const bar = meter.querySelector("i")!,
    label = meter.querySelector("strong")!;
  document.body.appendChild(meter);
  return (amount: number) => {
    meter.hidden = amount < 0.08;
    if (meter.hidden) return;
    const ready = amount >= 0.999;
    meter.classList.toggle("ready", ready);
    bar.style.transform = "scaleX(" + amount + ")";
    const next = ready ? "PULL OUT!" : "SLIPSTREAM";
    if (label.textContent !== next) label.textContent = next;
  };
}
