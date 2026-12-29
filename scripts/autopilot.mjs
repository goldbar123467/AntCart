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
  /** Between houses there is one good way round. Follows the rivals' own line,
   * brakes for what comes and slides where grip is not enough. `skill` below 1
   * brakes late and reads the road later, like somebody on their first lap. */
  function street(s, { cut, drift, skill = 1 }) {
    const v = s.speedMps,
      reach = clamp(v * 0.36, 5, 11);
    const here = window.antcartsAhead(reach, 0),
      d = s.distance - s.lap * s.lapLengthMeters;
    let goal = s.shortcut ? 0 : (here.guide?.lane ?? 0),
      into;
    // One miss at a gate is enough for a lap. So is a second and a half along the
    // wall beside it: a person would see the house and take the road.
    window.__crawl = v < 9.5 && s.simTime > 3 && !s.shortcut ? (window.__crawl ?? 0) + 1 : 0;
    if (s.lost || window.__crawl > 90) window.__shy = s.lap;
    if (window.__shy === s.lap && s.simTime > 2) cut = false;
    here.forks.forEach((f, i) => {
      const ahead = f.start - d,
        wanted = f.open && (cut === true || (cut && (cut.includes(i) || cut.includes(f.name))));
      if (f.mouth === undefined) {
        // A lane of a wide road: be on it, or leave it alone.
        if (!s.shortcut && ahead > -4 && ahead < 70) goal = wanted ? f.side * 7.6 : f.side < 0 ? Math.max(goal, -3) : Math.min(goal, 3);
        return;
      }
      if (wanted && !s.shortcut && ahead > -45 && ahead < 30) goal = f.side * f.mouth;
      // In the mouth itself, turn in: aim at a spot a little way into the alley.
      if (wanted && !s.shortcut && ahead <= 1 && ahead > -45) into = window.antcartsInto(i, 9 - ahead);
    });
    for (const o of here.islands) {
      if (d < o.start - 30 || d > o.end) continue;
      const room = o.half + 1.5;
      if (Math.abs(goal - o.lane) < room) goal = o.lane + ((o.lane - here.min > here.max - o.lane) ? -1 : 1) * room;
    }
    const turn = into ?? window.antcartsAhead(reach, goal).turn;
    const pace = s.shortcut ? (s.alleyPace ?? 17) : Math.min(...[2, 6, 11, 16].map((a) => window.antcartsAhead(a * skill, 0).guide?.pace ?? 40));
    key("KeyW", v < pace + 1.5);
    key("KeyS", v > pace + 4);
    key("ShiftLeft", drift && Math.abs(turn) > 0.28 && v > 13);
    const dead = 0.04;
    key("KeyA", turn > dead);
    key("KeyD", turn < -dead);
    return s;
  }
  window.__drive = ({ cut = [], lane, drift = true, throttle = true, skill = 1 } = {}) => {
    const s = window.antcartsDebug();
    if (s.phase !== "race" || s.countdown > 0) return s;
    if (lane === undefined && throttle && (s.shortcut ? s.cuts.some((c) => c.mouth !== undefined) : window.antcartsAhead(8, 0).guide)) return street(s, { cut, drift, skill });
    key("KeyS", false);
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
        if (wanted) goal = f.side * (f.mouth ?? 7.6);
        else goal = f.side < 0 ? Math.max(goal, -3) : Math.min(goal, 3);
      }
    });
    // The deck above a landing stands on posts. Nobody drives through those.
    const { flight, highLanding: deck } = s.surfaces;
    if (deck.raised !== false && !s.onHighLine && d > flight.end - 20 && d < deck.end - 30) goal = Math.min(goal, deck.lane - deck.halfWidth - 2.2);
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
