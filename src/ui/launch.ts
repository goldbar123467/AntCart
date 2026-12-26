// This cover is in the first HTML response, before the engine downloads.
// Each call corresponds to work that has actually started, never a timer.
const stages = {
  district: "Loading track",
  grid: "Building grid",
  garage: "Loading workshop",
  preview: "Building preview",
  shaders: "Lighting track",
} as const;

let revealed = false;
export function loadingStage(stage: keyof typeof stages, district?: string) {
  const el = document.getElementById("loading");
  if (!el || el.dataset.failed) return;
  el.dataset.stage = stage;
  const name = el.querySelector("[data-destination]");
  if (name && district) {
    const search = new URLSearchParams(location.search);
    if (search.get("start") === "1" || !search.has("garage")) name.textContent = district;
  }
  const label = el.querySelector("[data-status]");
  if (label) label.textContent = stages[stage];
}

export function revealGame() {
  if (revealed) return;
  revealed = true;
  const el = document.getElementById("loading");
  el?.dispatchEvent(new Event("ready"));
  el?.remove();
}
