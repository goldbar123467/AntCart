export type Preset = "auto" | "low" | "medium" | "high";
export type Tier = Exclude<Preset, "auto">;
export function detectTier(touch: boolean, cores: number, ram: number, gpu: string): Tier {
  const integrated = /Intel|UHD|Iris|Vega [0-9]|Radeon\(TM\) Graphics|Radeon Graphics/i.test(gpu);
  if (/SwiftShader|llvmpipe|Mali-G[35]|Adreno.*[45]\d\d/i.test(gpu) || ram <= 3 || cores <= 2) return "low";
  if (touch) return cores <= 6 || ram <= 4 || /^Apple GPU$|Mali|Adreno.*6[0-5]/i.test(gpu) ? "low" : "medium";
  if (cores <= 4 || integrated || ram <= 4) return "medium";
  return "high";
}
export function renderRatio(dpr: number, touch: boolean, tier: Tier, scale: number) {
  const cap = tier === "low" ? 1 : tier === "medium" ? (touch ? 1.25 : 1.5) : touch ? 1.5 : 2;
  return Math.min(dpr, cap) * scale;
}
export class AdaptiveScale {
  scale = 1;
  private time = 0;
  private frames = 0;
  private stable = 0;
  reset() {
    this.time = this.stable = this.frames = 0;
    this.scale = 1;
  }
  // Reallocate targets only at a scale step, never on every frame. Delayed
  // recovery prevents oscillation near the refresh-rate threshold.
  tick(dt: number) {
    if (!(dt > 0) || dt > 0.5) return false;
    this.time += dt;
    this.frames++;
    if (this.time < 2 - 1e-8) return false;
    const fps = this.frames / this.time;
    this.stable = fps > 57 ? this.stable + this.time : 0;
    this.frames = 0;
    this.time = 0;
    const prior = this.scale;
    if (fps < 45 - 1e-6) this.scale = Math.max(0.75, this.scale - 0.0625);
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
  const auto = detectTier(
    touch,
    navigator.hardwareConcurrency || 4,
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8,
    name,
  );
  const scaler = new AdaptiveScale();
  let preset: Preset = "auto",
    debug = false,
    elapsed = 0,
    count = 0;
  const el = document.createElement("output");
  el.className = "live-meters";
  el.hidden = true;
  el.setAttribute("aria-live", "off");
  document.body.append(el);
  function tier() {
    return preset === "auto" ? auto : preset;
  }
  function change(next: Preset) {
    preset = next;
    scaler.reset();
    apply(tier(), scaler.scale);
  }
  function show(on: boolean) {
    debug = on;
    el.hidden = !debug;
  }
  function frame(dt: number, active: boolean, calls: number, triangles: number) {
    if (active && scaler.tick(dt)) apply(tier(), scaler.scale);
    if (!debug) return;
    elapsed += dt;
    count++;
    if (elapsed < 0.33) return;
    const avg = elapsed / count;
    el.textContent =
      (1 / avg).toFixed(0) +
      " FPS   " +
      (avg * 1000).toFixed(1) +
      " MS   " +
      tier().toUpperCase() +
      " " +
      Math.round(scaler.scale * 100) +
      "%\n" +
      calls +
      " CALLS   " +
      triangles.toLocaleString("en-US") +
      " TRI";
    elapsed = 0;
    count = 0;
  }
  return { tier, auto, change, show, frame, scaler, debug: () => debug };
}
