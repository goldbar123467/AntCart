import { HZ, splitTime, withParts, type LapTape } from "../../game/lapTape";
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
    priorLap = -1,
    priorBest = -1;
  function frame(distance: number, index: number, left: number) {
    if (last === lap.ticks && priorLap === index && left > 15) return;
    last = lap.ticks;
    if (index !== priorLap) {
      priorLap = index;
      lapId.textContent = "LAP " + Math.min(3, index + 1) + " / 3";
    }
    timer.textContent = lapClock(lap.elapsed);
    const best = lap.best?.ticks ?? 0;
    if (priorBest !== best) {
      pb.textContent = best ? "PB " + lapClock(best / HZ) + (withParts(lap.best!) ? " · PARTS" : "") : "REC  ●";
      priorBest = best;
    }
    let cue = "RECORDING",
      tone = "";
    if (left <= 15) cue = Math.ceil(left) + " S LEFT";
    else if (lap.ticks < 0) cue = "START AT STRIPE";
    else if (index > 0 && lap.elapsed < 2.3) {
      const previous = lap.times[index - 1];
      const record = !!lap.best && previous === lap.best.ticks / HZ;
      cue = (record ? "PB  " : "LAP  ") + lapClock(previous);
      if (record) tone = "faster";
    } else if (lap.best) {
      const seconds = lap.elapsed - splitTime(lap.best, distance);
      cue = (seconds > 0 ? "+" : "") + seconds.toFixed(2) + " S   /   TAPE";
      tone = seconds > 0 ? "slower" : "faster";
    }
    if (gap.textContent !== cue) gap.textContent = cue;
    const style = tone ? "tape-gap " + tone : "tape-gap";
    if (gap.className !== style) gap.className = style;
  }
  function results(el: HTMLElement, retired: boolean) {
    el.querySelector(".ac-results__title")!.textContent = retired
      ? "TIME OUT"
      : lap.improved
        ? "NEW BEST"
        : "ON TAPE";
    el.querySelector(".ac-results__eyebrow")!.textContent =
      "TIME TRIAL  /  " + (lap.persisted ? "FM 88.8" : "SESSION ONLY") + "  /  " + (lap.tuned ? "WITH PARTS" : "AS BUILT");
    const stats = el.querySelectorAll<HTMLElement>(".ac-results__stat");
    const times = lap.times;
    const labels = ["LAP 1", "LAP 2", "LAP 3", "SESSION", !lap.best ? "RECORD" : withParts(lap.best) ? "RECORD, WITH PARTS" : "RECORD, AS BUILT"];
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
    const empty = amount < 0.08;
    if (meter.hidden !== empty) meter.hidden = empty;
    if (empty) return;
    const ready = amount >= 0.999;
    meter.classList.toggle("ready", ready);
    bar.style.transform = "scaleX(" + amount + ")";
    const next = ready ? "PULL OUT!" : "SLIPSTREAM";
    if (label.textContent !== next) label.textContent = next;
  };
}
