/** Recorded loops are decoded once, with short gain ramps on phase changes. */
export function driveAudio() {
  let ctx: AudioContext | undefined;
  let motorFilter: BiquadFilterNode | undefined, body: BiquadFilterNode | undefined;
  let submerged = false;
  let loading: Promise<void> | undefined;
  let quiet = false,
    musicOn = true;
  const stems: { gain: GainNode; source: AudioBufferSourceNode }[] = [];
  async function init(c: AudioContext) {
    await Promise.all(
      ["engine", "circuit", "breeze"].map(async (track, i) => {
        const resp = await fetch("/assets/" + track + ".mp3");
        const source = c.createBufferSource(),
          gain = c.createGain();
        source.buffer = await c.decodeAudioData(await resp.arrayBuffer());
        source.loop = true;
        gain.gain.value = 0;
        source.connect(gain);
        if (i === 0) {
          motorFilter = c.createBiquadFilter();
          motorFilter.type = "lowpass";
          motorFilter.frequency.value = 20000;
          body = c.createBiquadFilter();
          body.type = "lowshelf";
          body.frequency.value = 175;
          gain.connect(motorFilter).connect(body).connect(c.destination);
        } else gain.connect(c.destination);
        source.start();
        stems[i] = { gain, source };
      }),
    );
  }
  return {
    dispose(){void ctx?.close();stems.length=0;},
    async start() {
      if(typeof AudioContext==="undefined")return;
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
    update(speed: number, racing: boolean, paused: boolean, lap: number, surface: "road" | "air" | "water") {
      if (!ctx) return;
      const now = ctx.currentTime;
      const wet = surface === "water";
      if (motorFilter && body && submerged !== wet) {
        submerged = wet;
        motorFilter.frequency.setTargetAtTime(wet ? 485 : 20000, now, wet ? 0.045 : 0.09);
        motorFilter.Q.setTargetAtTime(wet ? 2 : 0, now, 0.06);
        body.gain.setTargetAtTime(wet ? 8 : 0, now, 0.065);
      }
      const volumes = [
        racing && !quiet ? (wet ? 0.13 : surface === "air" ? 0.03 : 0.058) + speed * 0.088 : 0,
        musicOn ? (paused ? 0.045 : racing ? 0.26 : 0.13) : 0,
        wet || quiet || paused ? 0 : surface === "air" ? 0.39 : 0.14,
      ];
      stems.forEach(({ source, gain }, i) => {
        const desired = document.hidden ? 0 : volumes[i];
        gain.gain.setTargetAtTime(desired, now, 0.057);
        if (i === 0)
          source.playbackRate.setTargetAtTime((0.81 + speed * 1.35) * (wet ? 0.73 : 1), now, 0.065);
        if (i === 1) source.playbackRate.setTargetAtTime(lap === 2 && racing ? 1.065 : 1, now, 0.32);
      });
    },
  };
}
