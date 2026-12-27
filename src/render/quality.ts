export type Preset = "auto" | "low" | "medium" | "high";
export type Tier = Exclude<Preset, "auto">;
/** No graphics card is involved at all, however good the one in the machine. */
export const software = /SwiftShader|llvmpipe|softpipe|Basic Render/i;
export function detectTier(touch: boolean, cores: number, ram: number, gpu: string): Tier {
  const integrated = /Intel|UHD|Iris|Vega [0-9]|Radeon\(TM\) Graphics|Radeon Graphics/i.test(gpu);
  if (software.test(gpu) || /Mali-G[35]|Adreno.*[45]\d\d/i.test(gpu) || ram <= 3 || cores <= 2) return "low";
  if (touch) return cores <= 6 || ram <= 4 || /^Apple GPU$|Mali|Adreno.*6[0-5]/i.test(gpu) ? "low" : "medium";
  if (cores <= 4 || integrated || ram <= 4) return "medium";
  return "high";
}
export function renderRatio(dpr: number, touch: boolean, tier: Tier, scale: number) {
  const cap = tier === "low" ? 1 : tier === "medium" ? (touch ? 1.25 : 1.5) : touch ? 1.5 : 2;
  return Math.min(dpr, cap) * scale;
}
// The 3D pixels Auto opens with. A 4K desktop is 8.3 million, four times a
// 1080p one, whatever the card. The scaler sharpens the picture from here once
// the frame rate proves there is room.
const budgets: Record<Tier, number> = { high: 5.5e6, medium: 2.6e6, low: 1.3e6 };
export function openingScale(tier: Tier, pixels: number) {
  const scale = Math.floor(16 * Math.sqrt(budgets[tier] / Math.max(1, pixels))) / 16;
  return Math.min(1, Math.max(0.5, scale));
}
// Browsers present on whole refreshes, so even a struggling 144 Hz display
// shows some 7 ms frames. The fastest tenth of a window gives the rate away.
const FASTEST = 144;
export class AdaptiveScale {
  scale = 1;
  refresh = 60;
  /** Consecutive windows that were still slow at the smallest scale. */
  stuck = 0;
  private start = 1;
  private time = 0;
  private stable = 0;
  private times: number[] = [];
  reset(start = 1) {
    this.time = this.stable = this.stuck = this.times.length = 0;
    this.start = this.scale = start;
  }
  // Move one step at a time. Delayed recovery prevents oscillation near the
  // refresh-rate threshold.
  tick(dt: number) {
    if (!(dt > 0) || dt > 0.5) return false;
    this.time += dt;
    this.times.push(dt);
    if (this.time < 2 - 1e-8) return false;
    const times = this.times,
      fps = times.length / this.time;
    const fast = 1 / times.sort((a, b) => a - b)[Math.floor(times.length / 10)];
    // Timer jitter must not promote an ordinary 60 Hz screen.
    if (fast > 70) this.refresh = Math.max(this.refresh, Math.min(FASTEST, fast));
    this.stable = fps > 0.95 * this.refresh ? this.stable + this.time : 0;
    times.length = 0;
    this.time = 0;
    const prior = this.scale,
      floor = Math.min(0.75, this.start);
    this.stuck = prior === floor && fps < 45 - 1e-6 ? this.stuck + 1 : 0;
    if (fps < 0.75 * this.refresh - 1e-6) this.scale = Math.max(floor, this.scale - 0.0625);
    else if (this.stable >= 8 - 1e-8) {
      this.scale = Math.min(1, this.scale + 0.0625);
      this.stable = 0;
    }
    return this.scale !== prior;
  }
}
export function graphics(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  touch: boolean,
  apply: (tier: Tier, scale: number) => void,
) {
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const detected = detectTier(
    touch,
    navigator.hardwareConcurrency || 4,
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8,
    name,
  );
  const scaler = new AdaptiveScale();
  let preset: Preset = "auto",
    auto = detected,
    debug = false,
    elapsed = 0,
    worst = 0,
    count = 0;
  const el = document.createElement("output");
  el.className = "live-meters";
  el.hidden = true;
  el.setAttribute("aria-live", "off");
  document.body.append(el);
  function tier() {
    return preset === "auto" ? auto : preset;
  }
  function start() {
    const ratio = renderRatio(devicePixelRatio, touch, tier(), 1);
    scaler.reset(preset === "auto" ? openingScale(tier(), innerWidth * innerHeight * ratio * ratio) : 1);
    apply(tier(), scaler.scale);
  }
  function change(next: Preset) {
    preset = next;
    auto = detected;
    start();
  }
  function show(on: boolean) {
    debug = on;
    el.hidden = !debug;
  }
  function frame(dt: number, active: boolean, calls: number, triangles: number) {
    if (active && scaler.tick(dt)) apply(tier(), scaler.scale);
    // Fewer pixels did not help for six seconds. Auto gives up an effect tier.
    // A preset the player picked stays as picked.
    if (preset === "auto" && auto !== "low" && scaler.stuck >= 3) {
      auto = auto === "high" ? "medium" : "low";
      start();
    }
    if (!debug) return;
    elapsed += dt;
    worst = Math.max(worst, dt);
    count++;
    if (elapsed < 0.33) return;
    const avg = elapsed / count;
    el.textContent =
      (1 / avg).toFixed(0) +
      " FPS   " +
      (avg * 1000).toFixed(1) +
      " MS   MAX " +
      (worst * 1000).toFixed(1) +
      "   " +
      tier().toUpperCase() +
      " " +
      Math.round(scaler.scale * 100) +
      "%\n" +
      calls +
      " CALLS   " +
      triangles.toLocaleString("en-US") +
      " TRI";
    elapsed = 0;
    worst = 0;
    count = 0;
  }
  return { tier, auto: detected, software: software.test(name), change, show, frame, scaler, debug: () => debug };
}
