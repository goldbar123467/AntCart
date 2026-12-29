/** Recorded loops are decoded once, with short gain ramps on phase changes. */
export function driveAudio() {
  let ctx: AudioContext | undefined;
  let motorFilter: BiquadFilterNode | undefined, body: BiquadFilterNode | undefined;
  let submerged = false;
  let loading: Promise<void> | undefined;
  let quiet = false,
    musicOn = true;
  const stems: { gain: GainNode; source: AudioBufferSourceNode }[] = [];
  let songRate = 1;
  // Three karts beside the player who answer his throttle while all of them wait.
  const seats = [
    { pan: -0.75, pitch: 0.72, beat: 0 },
    { pan: 0.7, pitch: 0.93, beat: 1.7 },
    { pan: 0.25, pitch: 1.12, beat: 3.1 },
  ];
  let pack: { gain: GainNode; source: AudioBufferSourceNode }[] = [];
  function loop(buffer: AudioBuffer, into: AudioNode, rate = 1) {
    const source = ctx!.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    source.connect(into);
    source.start();
    return source;
  }
  async function init(c: AudioContext) {
    await Promise.all(
      ["engine", "circuit", "breeze"].map(async (track, i) => {
        const resp = await fetch("/assets/" + track + ".mp3");
        const buffer = await c.decodeAudioData(await resp.arrayBuffer());
        const gain = c.createGain();
        gain.gain.value = 0;
        if (i === 0) {
          motorFilter = c.createBiquadFilter();
          motorFilter.type = "lowpass";
          motorFilter.frequency.value = 20000;
          body = c.createBiquadFilter();
          body.type = "lowshelf";
          body.frequency.value = 175;
          gain.connect(motorFilter).connect(body).connect(c.destination);
        } else gain.connect(c.destination);
        stems[i] = { gain, source: loop(buffer, gain) };
      }),
    );
  }
  function neighbours(waiting: boolean, held: boolean, off: boolean, now: number) {
    const engine = stems[0]?.source.buffer;
    if (waiting && !held && !pack.length && engine)
      pack = seats.map(({ pan, pitch }) => {
        const gain = ctx!.createGain(),
          side = ctx!.createStereoPanner();
        gain.gain.value = 0;
        side.pan.value = pan;
        gain.connect(side).connect(ctx!.destination);
        return { gain, source: loop(engine, gain, pitch) };
      });
    if (waiting)
      pack.forEach(({ gain, source }, i) => {
        const { pitch, beat } = seats[i];
        const rev = Math.max(0, Math.sin(now * 2.6 + beat)) ** 6;
        source.playbackRate.setTargetAtTime(pitch * (1 + 0.55 * rev), now, 0.07);
        gain.gain.setTargetAtTime(held || quiet || document.hidden ? 0 : 0.022 + 0.05 * rev, now, 0.05);
      });
    else if (pack.length) {
      // Off they go, up and away. Somebody who leaves the race only hears them fade.
      for (const { gain, source } of pack) {
        if (off) source.playbackRate.setTargetAtTime(source.playbackRate.value * 1.6, now, 0.35);
        gain.gain.setTargetAtTime(0, now, off ? 0.3 : 0.08);
        source.stop(now + 1.6);
      }
      pack = [];
    }
  }
  function tone(from: number, to: number, seconds: number, level: number) {
    const now = ctx!.currentTime,
      osc = ctx!.createOscillator(),
      gain = ctx!.createGain();
    osc.frequency.setValueAtTime(from, now);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, now + 0.06);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(now);
    osc.stop(now + seconds);
  }
  let growl: { gain: GainNode; pass: BiquadFilterNode } | undefined;
  /** Something heavy and wet that comes closer: brown noise behind a door that
   * opens. Made once, and only when it is needed. */
  function growling() {
    if (growl || !ctx?.createBuffer) return growl;
    const seconds = 3,
      buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate),
      data = buffer.getChannelData(0);
    let v = 0;
    for (let i = 0; i < data.length; i++) {
      v = (v + 0.02 * (2 * Math.random() - 1)) / 1.02;
      // Slow swells, so that it rolls. They fit the loop.
      data[i] = v * 3.2 * (0.7 + 0.3 * Math.sin((i / data.length) * Math.PI * 14));
    }
    const pass = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    pass.type = "lowpass";
    gain.gain.value = 0;
    pass.connect(gain).connect(ctx.destination);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(pass);
    source.start();
    return (growl = { gain, pass });
  }
  return {
    /** How close whatever is behind the player sounds, 0 to 1. */
    rumble(level: number) {
      if (!ctx || (!growl && level <= 0)) return;
      const g = growling();
      if (!g) return;
      const now = ctx.currentTime;
      g.gain.gain.setTargetAtTime(quiet || document.hidden ? 0 : 0.75 * level ** 1.4, now, 0.12);
      g.pass.frequency.setTargetAtTime(90 + 620 * level * level, now, 0.15);
    },
    dispose() {
      void ctx?.close();
      stems.length = pack.length = 0;
    },
    async start() {
      if (typeof AudioContext === "undefined") return;
      ctx ??= new AudioContext();
      await ctx.resume();
      loading ??= init(ctx);
      await loading;
    },
    isRunning: () => ctx?.state === "running",
    music(value: boolean) {
      musicOn = value;
    },
    mute(value: boolean) {
      quiet = value;
    },
    /** The cook's order bell. `go` is the same one an octave up with a drum. */
    strike(go = false) {
      if (ctx?.state !== "running" || quiet) return;
      const up = go ? 2 : 1;
      tone(1175 * up, 1175 * up, go ? 1.1 : 0.6, 0.2);
      tone(2960 * up, 2960 * up, go ? 0.7 : 0.4, 0.085);
      tone(5230, 5230, 0.09, 0.05);
      if (go) tone(130, 55, 0.42, 0.55);
    },
    /** The song from its first bar, at once. */
    startSong(rate = 1) {
      songRate = rate;
      const song = stems[1];
      if (!song || !ctx) return;
      const { buffer } = song.source;
      song.source.stop();
      song.source.disconnect();
      song.source = loop(buffer!, song.gain, rate);
    },
    /** `rev` is the throttle of a kart that stands still, from 0 to 1. While the
     * field waits for GO the song is silent and the neighbours rev along. */
    update(
      speed: number, racing: boolean, paused: boolean, lap: number, surface: "road" | "air" | "water",
      rev = 0, waiting = false,
    ) {
      if (!ctx) return;
      const now = ctx.currentTime;
      const wet = surface === "water";
      if (motorFilter && body && submerged !== wet) {
        submerged = wet;
        motorFilter.frequency.setTargetAtTime(wet ? 485 : 20000, now, wet ? 0.045 : 0.09);
        motorFilter.Q.setTargetAtTime(wet ? 2 : 0, now, 0.06);
        body.gain.setTargetAtTime(wet ? 8 : 0, now, 0.065);
      }
      const work = Math.max(speed, rev * 0.585);
      const volumes = [
        racing && !quiet ? (wet ? 0.13 : surface === "air" ? 0.03 : 0.058) + work * 0.088 : 0,
        musicOn && !waiting ? (paused ? 0.045 : racing ? 0.26 : 0.13) : 0,
        wet || quiet || paused ? 0 : surface === "air" ? 0.39 : 0.14,
      ];
      neighbours(waiting, paused, racing, now);
      stems.forEach(({ source, gain }, i) => {
        const desired = document.hidden ? 0 : volumes[i];
        gain.gain.setTargetAtTime(desired, now, i === 1 && waiting ? 0.12 : 0.057);
        if (i === 0)
          source.playbackRate.setTargetAtTime((0.81 + work * 1.35) * (wet ? 0.73 : 1), now, rev > 0 ? 0.09 : 0.065);
        if (i === 1) source.playbackRate.setTargetAtTime(lap === 2 && racing ? 1.065 : songRate, now, 0.32);
      });
    },
  };
}
