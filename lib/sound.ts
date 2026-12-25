import type { Run } from "./simulation";

// Original one-shots packed at 1.2 second intervals, decoded once per page.
const clips = {
  jump: 0,
  latch: 1,
  drum: 2,
  alert: 3,
  sparkle: 4,
  bump: 5,
  swish: 6,
  horn: 7,
  crackle: 8,
};
type Cue = keyof typeof clips;
const voices = new Set<AudioBufferSourceNode>();
let ctx: AudioContext | undefined,
  bank: AudioBuffer | undefined,
  loading = false,
  quiet = false;
const preference = "kp:muted";
export function muted() {
  try {
    return localStorage.getItem(preference) === "1";
  } catch {
    return quiet;
  }
}
export function silence() {
  for (const v of voices) {
    v.stop();
    v.disconnect();
  }
  voices.clear();
}
function play(cue: Cue, speed = 1, volume = 0.4, duration = 1.17, delay = 0) {
  if (
    !ctx ||
    !bank ||
    quiet ||
    ctx.state !== "running" ||
    document.hidden ||
    voices.size >= 9
  )
    return;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  source.buffer = bank;
  source.playbackRate.value = speed;
  const when = ctx.currentTime + delay;
  gain.gain.setValueAtTime(volume, when);
  gain.gain.setTargetAtTime(
    0,
    when + Math.max(0.01, duration / speed - 0.032),
    0.008,
  );
  source.connect(gain).connect(ctx.destination);
  voices.add(source);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
    voices.delete(source);
  };
  source.start(when, clips[cue] * 1.2, duration);
}
// Start from the actual button gesture before awaiting the session or renderer.
export function unlockAudio() {
  quiet = muted();
  if (quiet || typeof AudioContext === "undefined") return;
  try {
    ctx ??= new AudioContext({ latencyHint: "interactive" });
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    if (!bank && !loading) {
      loading = true;
      const context = ctx;
      void fetch("/arcade.mp3")
        .then((r) => r.arrayBuffer())
        .then((bytes) => context.decodeAudioData(bytes))
        .then((decoded) => {
          bank = decoded;
        })
        .catch(() => {})
        .finally(() => {
          loading = false;
        });
    }
  } catch {
    /* Browsers without audio can still play. */
  }
}
export function toggleSound() {
  quiet = !quiet;
  try {
    localStorage.setItem(preference, quiet ? "1" : "0");
  } catch {}
  if (quiet) silence();
  else {
    unlockAudio();
    play("sparkle", 1.6, 0.32);
  }
  return quiet;
}
export function gameSounds(run: Run) {
  let hp = run.hp,
    coins = 0,
    jump = 0,
    slide = 0,
    alert = false,
    pass = 0,
    attacks = 0,
    blocks = 0,
    tags = 0,
    calls = 0,
    smoke = 0,
    lastEvent = 0,
    captures = 0,
    falls = 0,
    cleared = 0,
    vy = 0,
    previousTurn = 0;
  return {
    start() {
      play("latch", 1.7, 0.29);
    },
    update(r: Run) {
      const s = r.chase;
      if (s) {
        if (s.running && s.age === 1) play("swish", 0.57, 0.32);
        if (s.captures > captures) {
          play("swish", 0.43, 0.56);
          play("bump", 0.64, 0.48, 0.52, 0.1);
        }
        captures = s.captures;
        if (s.falls > falls) {
          play("bump", 0.7, 0.55);
          play("alert", 0.78, 0.26, 0.45, 0.09);
        }
        if (s.cleared > cleared) {
          play("latch", 1.3, 0.34);
          play("sparkle", 1.28, 0.4, 0.85, 0.07);
        }
        if (s.vy > 0 && vy <= 0) play("jump", s.vy > 0.5 ? 1.34 : 2.12, 0.27);
        if (s.age > 0 && s.grace === 3 && r.vx && s.age % 7 === 0 && !s.reset)
          play("drum", s.age % 2 ? 2.8 : 3.1, 0.086, 0.22);
        if (vy < -0.1 && s.vy === 0 && !s.reset && s.age > 0)
          play("drum", 2.3, 0.22);
        if (s.age === s.trigger || s.age === s.second || s.age === s.third)
          play("crackle", s.age === s.trigger ? 1 : 1.26, 0.56);
        if (s.age === s.switchAt && s.stage !== 1 && s.stage !== 4)
          play("swish", 0.92, 0.49);
        if (s.cleared > cleared && s.stage === 7)
          play("sparkle", 1.1, 0.48, 1, 0.2);
        falls = s.falls;
        cleared = s.cleared;
        vy = s.vy;
      } else if (r.mission) {
        const spotted = r.guards.some((g) => g.alarm > 0);
        if (spotted && !alert) play("alert", 1.68, 0.39, 0.42);
        if (r.brain.calls > calls) play("alert", 1, 0.45);
        if (r.mission.smoke > smoke) play("swish", 0.53, 0.55);
        if (r.tags > tags) play("bump", 1.33, 0.55);
        if (r.eventTicks > lastEvent && /Gate open|Safe cracked/.test(r.event))
          play("latch", 1, 0.55);
        alert = spotted;
        smoke = r.mission.smoke;
        calls = r.brain.calls;
        tags = r.tags;
      } else if (r.auto) {
        if (r.brain.attacks > attacks) play("horn", 1.12, 0.4);
        if (r.brain.blocks > blocks) play("horn", 1.53, 0.38, 0.25);
        if (r.passes > pass) play("swish", 0.61, 0.32);
        if (r.vx && r.vx !== previousTurn) play("swish", 1.46, 0.14);
        previousTurn = r.vx;
        pass = r.passes;
        blocks = r.brain.blocks;
        attacks = r.brain.attacks;
      } else {
        if (r.jump > jump) play("jump", 2.25, 0.25);
        if (r.slide > slide) play("swish", 0.72, 0.4);
        if (r.brain.throw?.release === r.tick) play("swish", 0.76, 0.53);
        if (r.brain.throw?.fake && r.brain.throw.start + 4 === r.tick)
          play("swish", 1.52, 0.26);
        jump = r.jump;
        slide = r.slide;
      }
      if (r.transition === 30) play("sparkle", 1, 0.52);
      if (r.hp < hp) play("bump", 0.8, 0.67);
      if (r.coins > coins)
        play("sparkle", 1.65 + (r.coins % 3) * 0.15, 0.28, 0.38);
      if (r.over) {
        if (r.hp > 0) {
          play("drum", 1, 0.52);
          play("sparkle", 0.98, 0.53, 1, 0.09);
          play("crackle", 0.8, 0.35, 0.53, 0.48);
        } else play("bump", 0.52, 0.59);
      }
      hp = r.hp;
      coins = r.coins;
      lastEvent = r.eventTicks;
    },
  };
}
