import { getSpeedGaugeState } from "../../game/speedGauge";
import { formatPlacement, formatRaceTime } from "../screens/resultsScreen";

/** The normal HUD is built once. Time trial replaces it and only uses the MPH gauge. */
export function raceMeters(hud: HTMLElement, gauge: HTMLElement, laps: number) {
  hud.innerHTML = "<b></b><div><strong></strong><span></span></div>";
  const place = hud.querySelector("b")!;
  const counter = hud.querySelector("strong")!;
  const clock = hud.querySelector("span")!;
  const mph = gauge.querySelector(".speed-value")!;
  const unit = gauge.querySelector(".speed-unit")!;
  if (unit.textContent !== "MPH") unit.textContent = "MPH";
  let lastPlace = -1,
    lastLap = -1,
    lastSeconds = -1,
    lastScore = -1,
    wasProjection = false;
  let lastSpeed = "",
    lastFill = -1;
  return {
    updateHud(rank: number, lap: number, seconds: number, score: number, cupRank?: number) {
      const current = Math.min(laps, lap + 1);
      const remaining = Math.ceil(seconds);
      const points = cupRank ?? Math.floor(score);
      if (rank !== lastPlace) {
        place.textContent = formatPlacement(rank);
        lastPlace = rank;
      }
      if (current !== lastLap) {
        counter.textContent = "LAP " + current + " / " + laps;
        lastLap = current;
      }
      if (remaining !== lastSeconds || points !== lastScore || wasProjection !== !!cupRank) {
        const standing = cupRank ? "CUP " + formatPlacement(cupRank) : points + " PTS";
        clock.textContent = formatRaceTime(remaining) + " \u00a0·\u00a0 " + standing;
        if (cupRank) clock.style.color = cupRank <= 3 ? "#d4ff1b" : "#ff95bd";
        else if (wasProjection) clock.style.color = "";
        wasProjection = !!cupRank;
        lastSeconds = remaining;
        lastScore = points;
      }
    },
    updateSpeed(speed: number) {
      const state = getSpeedGaugeState(speed);
      if (lastSpeed !== state.valueText) {
        lastSpeed = state.valueText;
        mph.textContent = lastSpeed;
      }
      // One step per subpixel of the longest 170 CSS-pixel speed strip.
      const fill = Math.round(state.ratio * 256);
      if (lastFill !== fill) {
        lastFill = fill;
        gauge.style.setProperty("--speed", String(fill / 256));
      }
    },
  };
}
