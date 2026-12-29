// A scripted driver for the browser checks. It only presses keys. The game no
// longer steers for anybody, so a check that holds the throttle down ends up
// in the first wall. Install it before the page loads and call __drive() once
// before every simulation step.
export function installAutopilot() {
  const held = new Set();
  const key = (code, on) => {
    if (on === held.has(code)) return;
    if (on) held.add(code);
    else held.delete(code);
    window.dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { code, bubbles: true }));
  };
  window.__release = () => [...held].forEach((code) => key(code, false));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /** cut: names or numbers of the branches to take, or true for all of them.
   * lane: hold a fixed lane instead of a racing line. drift: false never slides. */
  window.__drive = ({ cut = [], lane, drift = true, throttle = true } = {}) => {
    const s = window.antcartsDebug();
    if (s.phase !== "race" || s.countdown > 0) return s;
    key("KeyW", throttle);
    const d = s.distance - s.lap * s.lapLengthMeters;
    const reach = clamp(s.speedMps * 0.42, 7, 15);
    const probe = window.antcartsAhead(reach, 0);
    let goal = lane ?? 0;
    if (lane === undefined && !s.shortcut) {
      // Out, in, out: hug the inside of whatever bends hardest just ahead.
      const near = [6, 12, 18, 24].map((a) => window.antcartsAhead(a, 0).curvature);
      const k = near.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
      const far = window.antcartsAhead(48, 0).curvature;
      if (Math.abs(k) > 0.012) goal = k > 0 ? probe.min + 1.2 : probe.max - 1.2;
      else if (Math.abs(far) > 0.02) goal = far > 0 ? probe.max - 2.5 : probe.min + 2.5;
      goal *= clamp(Math.abs(k) > 0.012 ? Math.abs(k) * 26 : 0.7, 0.3, 1);
    }
    probe.forks.forEach((f, i) => {
      const ahead = f.start - d;
      const wanted = f.open && (cut === true || (cut && (cut.includes(i) || cut.includes(f.name))));
      if (!s.shortcut && ahead > -4 && ahead < 70) {
        if (wanted) goal = f.side * 7.6;
        else goal = f.side < 0 ? Math.max(goal, -3) : Math.min(goal, 3);
      }
    });
    if (s.shortcut) goal = 0;
    else
      for (const o of probe.islands) {
        if (d < o.start - 42 || d > o.end) continue;
        const room = o.half + 2;
        if (Math.abs(goal - o.lane) < room) goal = o.lane + (s.lateral < o.lane ? -1 : 1) * room;
      }
    const { turn } = window.antcartsAhead(reach, goal);
    const tight = Math.abs(probe.curvature) > 1 / 32 && !s.shortcut && s.surface === "road";
    const slide = drift && tight && s.drift < 1 && s.speedMps > 15;
    key("ShiftLeft", slide);
    const dead = 0.035;
    key("KeyA", turn > dead);
    key("KeyD", turn < -dead);
    // Too fast for what is left of the corner: lift.
    if (Math.abs(turn) > 0.62 && s.speedMps > 18) key("KeyW", false);
    return s;
  };
}
