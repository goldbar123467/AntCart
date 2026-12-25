/** Recorded loops are decoded once, with short gain ramps on phase changes. */
export function driveAudio() {
  let ctx: AudioContext | undefined;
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
        source.connect(gain).connect(c.destination);
        source.start();
        stems[i] = { gain, source };
      }),
    );
  }
  return {
    async start() {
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
    update(speed: number, racing: boolean, paused: boolean, lap: number, interior: boolean) {
      if (!ctx) return;
      const now = ctx.currentTime;
      const volumes = [
        racing && !quiet ? 0.058 + speed * 0.088 : 0,
        musicOn ? (paused ? 0.045 : racing ? 0.26 : 0.13) : 0,
        interior || quiet || paused ? 0 : 0.14,
      ];
      stems.forEach(({ source, gain }, i) => {
        const desired = document.hidden ? 0 : volumes[i];
        gain.gain.setTargetAtTime(desired, now, 0.057);
        if (i === 0) source.playbackRate.setTargetAtTime(0.81 + speed * 1.35, now, 0.065);
        if (i === 1) source.playbackRate.setTargetAtTime(lap === 2 && racing ? 1.065 : 1, now, 0.32);
      });
    },
  };
}
